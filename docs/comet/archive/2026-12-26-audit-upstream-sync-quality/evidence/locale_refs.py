#!/usr/bin/env python3
"""locale 专项核对（二）：fork 专属键的引用状况与来历，以及逐个 fork tag 的时间线。

1. 把 HEAD en.json 里「上游 v4.0.62 没有」的键分成：
     literal           src/ + tests/ 的代码里有完整键名的字面量引用
     unreferenced      没有字面量引用（动态拼接的键无法静态判断，一律算未引用）
   再按来历分：
     never-upstream    任何上游 tag 的 en.json 都没出现过 —— 真正的 fork 键
     upstream-deleted  上游某个 tag 之后删掉了 —— fork 把上游的旧键一直带着
2. 对每个 fork tag 统计 fork-only 键数、其中今天已无引用的数、上游已删除的数、
   streamCheck.* 的数，给出时间线。

用法：locale_refs.py --repo <worktree> --head <commit> --upstream 'v4.0.62^{}'
"""
import argparse
import collections
import json
import re
import subprocess

LOCALE = "src/i18n/locales/en.json"


def git(repo, *args):
    p = subprocess.run(["git", "-C", repo, *args], capture_output=True)
    if p.returncode != 0:
        raise RuntimeError(p.stderr[:300])
    return p.stdout.decode("utf-8", "replace")


def leaves(obj, prefix=""):
    out = {}
    for k, v in obj.items():
        key = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict):
            out.update(leaves(v, key))
        else:
            out[key] = v
    return out


def leaves_at(repo, ref):
    try:
        return leaves(json.loads(git(repo, "show", f"{ref}:{LOCALE}")))
    except (RuntimeError, json.JSONDecodeError):
        return {}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True)
    ap.add_argument("--head", required=True)
    ap.add_argument("--upstream", required=True)
    args = ap.parse_args()
    repo = args.repo

    fork = leaves_at(repo, args.head)
    up_now = leaves_at(repo, args.upstream)
    fork_only = set(fork) - set(up_now)

    # 代码引用：src/ + tests/ 下的 ts/tsx/rs，不含 locale 与清单本身
    files = [f for f in git(repo, "ls-tree", "-r", "--name-only", args.head, "--", "src", "tests").split("\n")
             if f and not f.startswith("src/i18n/locales/") and f != "src/config/forkOnlyLocaleKeys.ts"
             and f.endswith((".ts", ".tsx", ".rs"))]
    code = "\n".join(git(repo, "show", f"{args.head}:{f}") for f in files)
    literal = {k for k in fork_only if k in code}

    # 来历：上游各 tag 的 en.json 最后一次出现
    up_tags = sorted((t for t in git(repo, "tag", "-l", "v[0-9]*.[0-9]*.[0-9]*").split()
                      if re.match(r"^v\d+\.\d+\.\d+$", t)),
                     key=lambda t: [int(x) for x in t[1:].split(".")])
    last_seen = collections.defaultdict(lambda: None)
    seen_any = set()
    for t in up_tags:
        for k in leaves_at(repo, f"{t}^{{}}"):
            seen_any.add(k)
            last_seen[k] = t

    tally = collections.Counter()
    by_last = collections.Counter()
    for k in fork_only:
        ref = "literal" if k in literal else "unreferenced"
        origin = "upstream-deleted" if k in seen_any else "never-upstream"
        tally[(ref, origin)] += 1
        if ref == "unreferenced" and origin == "upstream-deleted":
            by_last[last_seen[k]] += 1
    print("== fork-only 键（HEAD en.json − 上游 en.json）按引用与来历")
    for (ref, origin), n in sorted(tally.items()):
        print(f"  {ref:12s} {origin:17s} {n}")
    print("== 未引用且上游已删除的键：按上游最后一次出现的 tag")
    for t, n in by_last.most_common():
        print(f"  {t}: {n}")
    print("== 未引用且从未出现在上游的键")
    for k in sorted(k for k in fork_only if k not in literal and k not in seen_any):
        print(f"  {k} = {str(fork[k])[:60]}")

    # 时间线
    fork_tags = [t for t in git(repo, "tag", "-l", "v*-1", "v*-2", "v*-3", "--sort=version:refname").split()
                 if re.match(r"^v\d+\.\d+\.\d+-\d+$", t)]
    dead_now = {k for k in fork_only if k not in literal}
    print("\n== 时间线：fork tag | 上游基线 | fork 键数 | 上游键数 | fork-only | 其中今日无引用 | 其中上游已删除 | streamCheck.* | 较上一 tag")
    prev = None
    for t in fork_tags:
        try:
            fk = leaves_at(repo, f"{t}^{{}}")
        except RuntimeError:
            continue
        commit = git(repo, "rev-parse", f"{t}^{{}}").strip()
        base = git(repo, "merge-base", commit, "upstream/main").strip()[:10] if commit else ""
        if base:
            uk = leaves_at(repo, base)
        else:
            uk = {}
        if fk == uk:
            print(f"{t:11s} | 指向上游提交本身，跳过")
            continue
        fo = set(fk) - set(uk)
        delta = "" if prev is None else f"{len(fo) - prev:+d}"
        print(f"{t:11s} | {base} | {len(fk):5d} | {len(uk):5d} | {len(fo):4d} | {len(fo & dead_now):4d} | "
              f"{len(fo & dead_now & seen_any):4d} | {len([k for k in fo if k.startswith('streamCheck.')]):2d} | {delta}")
        prev = len(fo)


if __name__ == "__main__":
    main()
