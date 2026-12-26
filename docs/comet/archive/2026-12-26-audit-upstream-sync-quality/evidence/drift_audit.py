#!/usr/bin/env python3
"""上游同步历史漂移审计。

对每一对相邻的 fork 发布 tag (R_prev -> R_cur)，以上游 tag 为基线做逐文件的行级三方比对：
  B = 上游旧 tag   O = 上一轮 fork (R_prev)   T = 上游新 tag   A = 本轮 fork (R_cur)
并把本轮链上的每个 fork 提交 (T..A) 按「补丁内容」与上一轮链对比，分为 same / changed / new / dropped，
用来给每一行差异归因。

输出（--out 目录）：
  rounds.jsonl        每轮一行：输入、链统计、分类计数
  anomalies.jsonl     每条异常一行（round, kind, file, line, commits, classes）
  commits.jsonl       每轮链上 changed / dropped / new / 收尾类提交
用法：drift_audit.py --repo <git-dir-or-worktree> --out <dir> [--only v4.0.62-1]
"""
import argparse
import collections
import hashlib
import json
import os
import re
import subprocess
import sys

CODE_PREFIXES = ("src/", "src-tauri/", "tests/", ".github/")
ROOT_FILES = {
    "package.json", "pnpm-lock.yaml", "knip.json", "vite.config.ts",
    "vitest.config.ts", "vitest.workspace.ts", ".gitignore",
}
LOCALE_PREFIX = "src/i18n/locales/"


def in_scope(path):
    if path.startswith(LOCALE_PREFIX):
        return False
    if path.startswith(CODE_PREFIXES):
        return True
    return path in ROOT_FILES


MATERIAL_RE = re.compile(
    r"^(chore\(sync\)|chore\(release\)|chore\(native\)|docs\(sync\)|docs\(native\)|chore\(changelog\))"
)


class Git:
    def __init__(self, repo):
        self.repo = repo
        self._batch = None
        self._missing = object()

    def run(self, *args, check=True):
        p = subprocess.run(["git", "-C", self.repo, *args], capture_output=True)
        if check and p.returncode != 0:
            raise RuntimeError(f"git {' '.join(args)} rc={p.returncode}: {p.stderr[:300]!r}")
        return p.stdout

    def out(self, *args):
        return self.run(*args).decode("utf-8", "replace")

    def batch(self, requests):
        """requests: list of "ref:path" -> bytes or None."""
        res = {}
        todo = []
        for r in requests:
            if r not in res:
                res[r] = self._missing
                todo.append(r)
        # 分小块读写，避免一次性写入超过管道缓冲、与子进程 stdout 互相等待而死锁
        CHUNK = 32
        for start in range(0, len(todo), CHUNK):
            part = todo[start:start + CHUNK]
            if self._batch is None:
                self._batch = subprocess.Popen(
                    ["git", "-C", self.repo, "cat-file", "--batch"],
                    stdin=subprocess.PIPE, stdout=subprocess.PIPE)
            inp = "".join(t + "\n" for t in part).encode()
            self._batch.stdin.write(inp)
            self._batch.stdin.flush()
            for t in part:
                header = self._batch.stdout.readline().decode("utf-8", "replace").rstrip("\n")
                parts = header.split()
                if len(parts) < 3:
                    res[t] = None
                    continue
                size = int(parts[2])
                data = self._batch.stdout.read(size)
                self._batch.stdout.read(1)
                res[t] = data
        return res


def norm_lines(data):
    if data is None:
        return []
    text = data.decode("utf-8", "replace")
    out = []
    for ln in text.split("\n"):
        s = ln.rstrip()
        if s:
            out.append(s)
    return out


TRIVIAL_RE = re.compile(r"^[\s{}()\[\];,.<>=|&+*/:!?-]*$")


def trivial(line):
    """括号、分号之类的行无法可靠归因，统计时跳过。"""
    return len(line.strip()) <= 3 or bool(TRIVIAL_RE.match(line))


def multiset(lines):
    return collections.Counter(lines)


def sub(a, *others):
    return collections.Counter(
        {k: v - sum(o[k] for o in others) for k, v in a.items() if v - sum(o[k] for o in others) > 0})


def parse_patch(text):
    """-> (dict path -> (Counter plus, Counter minus), set of deleted paths)"""
    files = {}
    deleted = set()
    path = None
    for ln in text.split("\n"):
        if ln.startswith("diff --git "):
            m = re.match(r"diff --git a/(.*) b/(.*)$", ln)
            path = m.group(2) if m else None
            if path is not None and path not in files:
                files[path] = (collections.Counter(), collections.Counter())
            continue
        if path is None:
            continue
        if ln.startswith("deleted file mode "):
            deleted.add(path)
            continue
        if ln.startswith("+++ ") or ln.startswith("--- ") or ln.startswith("@@"):
            if ln.startswith("--- /dev/null") or ln.startswith("+++ /dev/null"):
                continue
            continue
        if ln.startswith("rename from "):
            continue
        if ln.startswith("rename to "):
            path = ln[len("rename to "):]
            if path not in files:
                files[path] = (collections.Counter(), collections.Counter())
            continue
        if ln.startswith("+"):
            files[path][0][ln[1:].rstrip()] += 1
        elif ln.startswith("-"):
            files[path][1][ln[1:].rstrip()] += 1
    return ({p: v for p, v in files.items() if not p.startswith(LOCALE_PREFIX)},
            {p for p in deleted if not p.startswith(LOCALE_PREFIX)})


def content_id(files):
    h = hashlib.sha1()
    for p in sorted(files):
        plus, minus = files[p]
        h.update(p.encode())
        for ln in sorted(plus):
            h.update(b"+" + ln.encode())
        for ln in sorted(minus):
            h.update(b"-" + ln.encode())
    return h.hexdigest()


def load_chain(git, base, tip, cache):
    merges = int(git.out("rev-list", "--count", "--merges", f"{base}..{tip}"))
    ids = git.out("rev-list", "--reverse", "--no-merges", f"{base}..{tip}").split()
    commits = []
    for c in ids:
        if c in cache:
            commits.append(cache[c])
            continue
        meta = git.out("show", "-s", "--format=%at%x00%an%x00%s", c).rstrip("\n").split("\x00", 2)
        files, deleted = parse_patch(git.out("diff-tree", "-p", "-U0", "--no-commit-id", "--no-merges", c))
        rec = {
            "hash": c,
            "at": meta[0], "author": meta[1] if len(meta) > 1 else "",
            "subject": meta[2] if len(meta) > 2 else "",
            "files": files,
            "deleted": deleted,
            "cid": content_id(files),
        }
        cache[c] = rec
        commits.append(rec)
    return commits, merges


def classify_chain(new_chain, old_chain):
    old_keys = collections.defaultdict(list)
    for rec in old_chain:
        old_keys[(rec["subject"], rec["at"])].append(rec)
    used = set()
    out = []
    for rec in new_chain:
        key = (rec["subject"], rec["at"])
        if key in old_keys:
            same = [o for o in old_keys[key] if o["cid"] == rec["cid"] and o["hash"] not in used]
            if same:
                used.add(same[0]["hash"])
                rec["cls"] = "same"
                rec["old"] = same[0]["hash"]
            else:
                rec["cls"] = "changed"
                cand = [o for o in old_keys[key] if o["hash"] not in used]
                if cand:
                    used.add(cand[0]["hash"])
                    rec["old"] = cand[0]["hash"]
        else:
            rec["cls"] = "new"
        rec["material"] = bool(MATERIAL_RE.match(rec["subject"]))
        out.append(rec)
    dropped = [o for o in old_chain if o["hash"] not in used]
    return out, dropped


def interdiff(rec, old_rec):
    """Lines the conflict resolution added/removed relative to the original patch."""
    res = {"added_plus": [], "dropped_plus": [], "added_minus": [], "dropped_minus": []}
    if old_rec is None:
        return None
    old_files = old_rec["files"]
    new_files = rec["files"]
    for p in set(old_files) | set(new_files):
        op, om = old_files.get(p, (collections.Counter(), collections.Counter()))
        np_, nm = new_files.get(p, (collections.Counter(), collections.Counter()))
        for ln in sub(np_, op):
            res["added_plus"].append(f"{p}: {ln[:160]}")
        for ln in sub(op, np_):
            res["dropped_plus"].append(f"{p}: {ln[:160]}")
        for ln in sub(nm, om):
            res["added_minus"].append(f"{p}: {ln[:160]}")
        for ln in sub(om, nm):
            res["dropped_minus"].append(f"{p}: {ln[:160]}")
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--only", default=None, help="只跑以该 fork tag 结尾的那一轮")
    ap.add_argument("--from", dest="from_tag", default=None)
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    git = Git(args.repo)

    tags = git.out("tag", "-l", "v*-1", "v*-2", "v*-3", "--sort=version:refname").split()
    tags = [t for t in tags if re.match(r"^v\d+\.\d+\.\d+-\d+$", t)]
    pts = []
    for t in tags:
        up = t.rsplit("-", 1)[0]
        r = git.out("rev-parse", "-q", "--verify", f"refs/tags/{t}^{{}}").strip()
        u = git.out("rev-parse", "-q", "--verify", f"refs/tags/{up}^{{}}").strip()
        # 真实基线 = fork tag 与 upstream/main 的最近公共祖先（早期轮次同步的是 tag 之后的 main）
        mb = git.out("merge-base", r, "upstream/main").strip() if r else ""
        pts.append({"tag": t, "commit": r, "up_tag": up, "up_commit": u, "base_commit": mb or u})
    order = {p["tag"]: i for i, p in enumerate(pts)}

    f_rounds = open(os.path.join(args.out, "rounds.jsonl"), "w")
    f_anom = open(os.path.join(args.out, "anomalies.jsonl"), "w")
    f_commits = open(os.path.join(args.out, "commits.jsonl"), "w")

    cache = {}
    old_chain = []
    old_round = None
    pairs = list(zip(pts, pts[1:]))
    if args.only:
        pairs = [(a, b) for a, b in pairs if b["tag"] == args.only]
    elif args.from_tag:
        pairs = [(a, b) for a, b in pairs if order[b["tag"]] >= order[args.from_tag]]
        # 需要上一轮的链做对比：把起点往前挪一轮，结果里丢弃多余的那轮
        start = pairs[0]
        idx = order[start[1]["tag"]] - 1
        if idx >= 1:
            pairs = [(pts[idx - 1], pts[idx])] + pairs
            skip_first = True
        else:
            skip_first = False
    else:
        skip_first = False
    if args.only:
        # 只跑一轮时仍要上一轮链：单独加载
        a, b = pairs[0]
        base_prev, tip_prev = a["up_commit"], a["commit"]
        old_chain, _ = load_chain(git, base_prev, tip_prev, cache)

    for n, (prev, cur) in enumerate(pairs):
        if args.from_tag and skip_first and n == 0:
            base_prev, tip_prev = prev["up_commit"], prev["commit"]
            old_chain, _ = load_chain(git, base_prev, tip_prev, cache)
            continue
        B, O, T, A = prev["base_commit"], prev["commit"], cur["base_commit"], cur["commit"]
        chain, merges = load_chain(git, T, A, cache)
        chain, dropped = classify_chain(chain, old_chain)
        cls_count = collections.Counter(r["cls"] for r in chain)

        if A == T:
            f_rounds.write(json.dumps({"round": cur["tag"], "prev_tag": prev["tag"], "skipped": "fork tag 指向上游提交本身",
                                       "base": B[:10], "theirs": T[:10], "actual": A[:10]}, ensure_ascii=False) + "\n")
            old_chain = []
            print(f"{cur['tag']:11s} skipped: fork tag is an upstream commit", flush=True)
            continue
        changed_files = set()
        for name in git.out("diff", "--name-only", B, O).splitlines():
            if in_scope(name):
                changed_files.add(name)
        if T != B:
            for name in git.out("diff", "--name-only", B, T).splitlines():
                if in_scope(name):
                    changed_files.add(name)
        for name in git.out("diff", "--name-only", T, A).splitlines():
            if in_scope(name):
                changed_files.add(name)

        reqs = []
        for f in sorted(changed_files):
            reqs += [f"{B}:{f}", f"{O}:{f}", f"{T}:{f}", f"{A}:{f}"]
        blobs = git.batch(reqs)
        for k in list(blobs):
            blobs[k] = norm_lines(blobs[k])

        adders = collections.defaultdict(lambda: collections.defaultdict(list))
        removers = collections.defaultdict(lambda: collections.defaultdict(list))
        deleters = collections.defaultdict(list)
        for i, rec in enumerate(chain):
            for p in rec["deleted"]:
                deleters[p].append(i)
            for p, (plus, minus) in rec["files"].items():
                for ln in plus:
                    adders[p][ln].append(i)
                for ln in minus:
                    removers[p][ln].append(i)

        counts = collections.Counter()
        anoms = []
        round_upstream_changed = T != B

        def note(kind, f, ln, idxs):
            commits = []
            for i in idxs:
                rec = chain[i]
                commits.append({"i": i, "hash": rec["hash"][:10], "cls": rec["cls"],
                                "subject": rec["subject"][:120], "material": rec["material"]})
            counts[kind] += 1
            anoms.append({"kind": kind, "file": f, "line": ln[:200], "commits": commits})

        for f in sorted(changed_files):
            b, o, t, a = (multiset(blobs[f"{B}:{f}"]), multiset(blobs[f"{O}:{f}"]),
                          multiset(blobs[f"{T}:{f}"]), multiset(blobs[f"{A}:{f}"]))
            fork_prev, fork_now = sub(o, b), sub(a, t)
            removed_prev, removed_now = sub(b, o), sub(t, a)

            # 1) fork 上一轮独有的行，本轮既不在 fork 也不在上游
            for ln in sub(fork_prev, a, t):
                if trivial(ln):
                    continue
                idxs = sorted(set(adders[f].get(ln, []) + removers[f].get(ln, [])))
                if not idxs:
                    note("fork-line-lost-no-touch", f, ln, [])
                    continue
                last = idxs[-1]
                cls = chain[last]["cls"]
                if last in removers[f].get(ln, []):
                    note(f"fork-line-removed-by-{cls}", f, ln, idxs)
                else:
                    note("fork-line-lost-after-add", f, ln, idxs)

            # 2) 本轮新出现的 fork 独有行
            for ln in sub(fork_now, fork_prev):
                if trivial(ln):
                    continue
                idxs = adders[f].get(ln, [])
                in_b = b[ln] > 0
                if not idxs:
                    note("fork-line-new-no-toucher" + ("-was-upstream" if in_b else ""), f, ln, [])
                    continue
                cls = chain[idxs[-1]]["cls"]
                if in_b and t[ln] == 0:
                    note(f"upstream-line-resurrected-by-{cls}", f, ln, idxs)
                else:
                    note(f"fork-line-added-by-{cls}", f, ln, idxs)

            # 3) 上游本轮新增、fork 没有的行
            if round_upstream_changed:
                for ln in sub(t, b):
                    if a[ln] >= t[ln] or trivial(ln):
                        continue  # fork 持有的份数不少于上游
                    idxs = removers[f].get(ln, [])
                    if not idxs:
                        didx = deleters.get(f, [])
                        if didx:
                            note(f"upstream-line-gone-file-deleted-by-{chain[didx[-1]]['cls']}", f, ln, didx)
                        else:
                            note("upstream-line-missing-no-toucher", f, ln, [])
                        continue
                    cls = chain[idxs[-1]]["cls"]
                    note(f"upstream-line-removed-by-{cls}", f, ln, idxs)

        # 提交层面
        for rec in chain:
            entry = {"round": cur["tag"], "hash": rec["hash"], "cls": rec["cls"],
                     "subject": rec["subject"], "material": rec["material"]}
            if rec["cls"] == "changed":
                old_rec = cache.get(rec.get("old"))
                entry["interdiff"] = interdiff(rec, old_rec)
            if rec["cls"] in ("changed", "new") or rec["material"]:
                f_commits.write(json.dumps(entry, ensure_ascii=False) + "\n")
        for rec in dropped:
            f_commits.write(json.dumps({"round": cur["tag"], "hash": rec["hash"], "cls": "dropped",
                                        "subject": rec["subject"]}, ensure_ascii=False) + "\n")

        summary = {
            "round": cur["tag"], "prev_tag": prev["tag"],
            "base": B[:10], "ours": O[:10], "theirs": T[:10], "actual": A[:10],
            "prev_up_tag": prev["up_tag"], "up_tag": cur["up_tag"],
            "base_ahead_of_tag": int(git.out("rev-list", "--count", f"{prev['up_commit']}..{B}").strip() or 0),
            "upstream_changed": round_upstream_changed,
            "files_compared": len(changed_files),
            "chain": len(chain), "merges_in_chain": merges,
            "same": cls_count["same"], "changed": cls_count["changed"], "new": cls_count["new"],
            "dropped": len(dropped),
            "counts": dict(counts),
        }
        f_rounds.write(json.dumps(summary, ensure_ascii=False) + "\n")
        for a in anoms:
            a["round"] = cur["tag"]
            f_anom.write(json.dumps(a, ensure_ascii=False) + "\n")
        print(f"{cur['tag']:11s} files={len(changed_files):4d} chain={len(chain):3d} "
              f"same={cls_count['same']:3d} changed={cls_count['changed']:3d} new={cls_count['new']:3d} "
              f"dropped={len(dropped):3d} anoms={len(anoms)}", flush=True)
        old_chain = chain
    for h in (f_rounds, f_anom, f_commits):
        h.close()


if __name__ == "__main__":
    main()
