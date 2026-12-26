#!/usr/bin/env python3
"""对 drift_audit.py 标出的异常做二次归因。

drift_audit.py 只回答「哪一行对不上、最后碰它的是哪个提交」；本脚本把每条异常落到
「上一轮同一提交的补丁」与「本轮补丁」的差异上，给出 cause：

  fork 行消失
    moved           本轮某个提交把同一行加到了别的文件（文件拆分/迁移，良性）
    rewrote-ws      同一提交的补丁里还有这一行，只是空白不同（良性）
    rewrote-edited  同一提交的补丁里有一行高度相似（改写，需人工看）
    rewrite-gone    同一提交还在，但补丁里再也找不到这一行（需人工看）
    dropped-commit  加这一行的提交整条被丢弃（需人工看）
    no-old-adder    上一轮链里找不到加它的提交（不应出现）
  行被删除 / 被重新加入
    resolved-del    「changed」提交相对旧补丁新增了删除 —— 冲突解决删掉的（需人工看）
    resolved-add    「changed」提交相对旧补丁新增了这一行 —— 冲突解决加回来的（需人工看）
    kept-removal / kept-add   旧补丁里本来就有（fork 一直如此，预期内）
    new-commit-del / new-commit-add  本轮新 fork 提交干的（fork 同期功能，预期内）
    material-commit-del / material-commit-add  finalize / 归档提交干的（需人工看）
    in-chain-evolution  同一条链里先加后删；finalize-del 表示是 finalize 提交删的
    no-toucher      链里没有提交碰它（finalize 之外的批量改动，需人工看）

用法：drift_explain.py --repo <仓库> --drift <drift_audit 输出目录> --out <输出目录> [--rounds a,b]
输出：explained.jsonl（每条异常一行）、summary.jsonl（按轮次汇总，含 material 提交的规模）
"""
import argparse
import collections
import difflib
import importlib.util
import json
import os
import sys

sys.dont_write_bytecode = True  # 不在 evidence 目录留下 __pycache__

SEC = "\x01"


def load_module(path):
    spec = importlib.util.spec_from_file_location("drift_audit", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def ws(s):
    return " ".join(s.split())


def closest(line, lines):
    """在 lines 里找与 line 最相似的一行；没有足够相似的返回 None。"""
    n = len(line)
    cands = [c for c in lines if abs(len(c) - n) <= max(10, n // 3)
             and (c[:6] == line[:6] or c[-6:] == line[-6:])]
    best, score = None, 0.0
    for c in cands[:400]:
        r = difflib.SequenceMatcher(None, line, c).ratio()
        if r > score:
            best, score = c, r
    return (best, score) if score >= 0.8 else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True)
    ap.add_argument("--drift", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--rounds", default=None, help="逗号分隔，只解释这些轮次")
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    da = load_module(os.path.join(os.path.dirname(os.path.abspath(__file__)), "drift_audit.py"))
    git = da.Git(args.repo)

    def load_chain_batch(base, tip):
        """与 drift_audit.load_chain 等价，但用一次 git log 取回整条链的补丁。"""
        text = git.out("log", "--reverse", "--no-merges",
                       f"--format={SEC}%H%x00%at%x00%an%x00%s", "-p", "-U0",
                       f"{base}..{tip}")
        commits = []
        for chunk in text.split(SEC):
            if not chunk.strip():
                continue
            header, _, patch = chunk.lstrip("\n").partition("\n")
            h, at, author, subject = header.split("\x00", 3)
            files, deleted = da.parse_patch(patch)
            commits.append({"hash": h, "at": at, "author": author, "subject": subject,
                            "files": files, "deleted": deleted, "cid": da.content_id(files)})
        return commits

    rounds = [json.loads(l) for l in open(os.path.join(args.drift, "rounds.jsonl"))]
    anoms_by_round = collections.defaultdict(list)
    for l in open(os.path.join(args.drift, "anomalies.jsonl")):
        a = json.loads(l)
        anoms_by_round[a["round"]].append(a)

    want = set(args.rounds.split(",")) if args.rounds else None
    f_out = open(os.path.join(args.out, "explained.jsonl"), "w")
    f_sum = open(os.path.join(args.out, "summary.jsonl"), "w")
    cache = {}
    for r in rounds:
        rnd = r["round"]
        if r.get("skipped") or not anoms_by_round[rnd]:
            continue
        if want and rnd not in want:
            continue
        B, O, T, A = r["base"], r["ours"], r["theirs"], r["actual"]

        def chain_of(base, tip):
            if (base, tip) not in cache:
                cache[(base, tip)] = load_chain_batch(base, tip)
            return cache[(base, tip)]

        old_chain = chain_of(B, O)
        chain = chain_of(T, A)
        chain, dropped = da.classify_chain(chain, old_chain)
        cls_count = collections.Counter(c["cls"] for c in chain)
        if len(chain) != r["chain"]:
            print(f"!! {rnd}: chain {len(chain)} != drift 记录 {r['chain']}", flush=True)

        idx = {c["hash"][:10]: i for i, c in enumerate(chain)}
        adders = collections.defaultdict(list)          # line -> [(i, path)]
        old_adders = collections.defaultdict(list)      # (path, line) -> [old j]
        new_by_old = {c.get("old"): i for i, c in enumerate(chain) if c["cls"] == "changed"}
        dropped_hashes = {d["hash"] for d in dropped}
        dropped_plus = collections.defaultdict(set)     # changed i -> 旧补丁加过、新补丁没加的行
        added_minus = collections.defaultdict(set)      # changed i -> 新补丁比旧补丁多删的行
        added_plus = collections.defaultdict(set)       # changed i -> 新补丁比旧补丁多加的行
        plus_list = collections.defaultdict(list)       # i -> 新补丁加的行（找相似用）
        plus_ws = collections.defaultdict(collections.Counter)
        material = {}                                   # i -> (加行数, 删行数, 文件数)
        for i, rec in enumerate(chain):
            for p, (plus, minus) in rec["files"].items():
                for ln in plus:
                    adders[ln].append((i, p))
            if rec["material"]:
                # 只统计代码/配置范围内的文件，归档提交只动 docs/，不算
                scoped = {p: v for p, v in rec["files"].items() if da.in_scope(p)}
                if scoped:
                    material[i] = (sum(len(v[0]) for v in scoped.values()),
                                   sum(len(v[1]) for v in scoped.values()), len(scoped))
            if rec["cls"] != "changed":
                continue
            old = old_chain[next(j for j, o in enumerate(old_chain) if o["hash"] == rec["old"])]
            for p in set(rec["files"]) | set(old["files"]):
                np_, nm = rec["files"].get(p, (collections.Counter(), collections.Counter()))
                op, om = old["files"].get(p, (collections.Counter(), collections.Counter()))
                for ln in da.sub(op, np_):
                    dropped_plus[i].add(ln)
                for ln in da.sub(nm, om):
                    added_minus[i].add(ln)
                for ln in da.sub(np_, op):
                    added_plus[i].add(ln)
                for ln in np_:
                    if ln not in om:
                        plus_list[i].append(ln)
                        plus_ws[i][ws(ln)] += 1
        for j, rec in enumerate(old_chain):
            for p, (plus, _) in rec["files"].items():
                for ln in plus:
                    old_adders[(p, ln)].append(j)

        def info(rec):
            return {"hash": rec["hash"][:10], "cls": rec.get("cls", "prev-round"),
                    "subject": rec["subject"][:120]} if rec else None

        tally = collections.Counter()
        detail = collections.defaultdict(collections.Counter)
        for a in anoms_by_round[rnd]:
            kind, f, ln = a["kind"], a["file"], a["line"]
            cs = a["commits"]
            last = idx.get(cs[-1]["hash"]) if cs else None
            lastrec = chain[last] if last is not None else None
            cause, old_c, new_c, note = None, None, lastrec, None
            if kind == "fork-line-lost-no-touch":
                moved_to = sorted({p for _, p in adders.get(ln, []) if p != f})
                if moved_to:
                    cause, note = "moved", ",".join(moved_to)
                    new_c = chain[adders[ln][-1][0]]
                else:
                    olds = old_adders.get((f, ln), [])
                    if not olds:
                        cause = "no-old-adder"
                    else:
                        old_c = old_chain[olds[-1]]
                        ni = new_by_old.get(old_c["hash"])
                        if ni is None:
                            cause = "dropped-commit"
                        else:
                            new_c = chain[ni]
                            w = ws(ln)
                            if w and plus_ws[ni][w] > 0:
                                cause = "rewrote-ws"
                            else:
                                hit = closest(ln, plus_list[ni])
                                if hit:
                                    cause, note = "rewrote-edited", hit[0][:160]
                                else:
                                    cause = "rewrite-gone"
            elif kind == "fork-line-lost-after-add":
                if lastrec is None:
                    cause = "no-toucher"
                else:
                    cause = "finalize-del" if lastrec["material"] else "in-chain-evolution"
            elif kind.startswith("fork-line-removed-by-") or kind.startswith("upstream-line-removed-by-") \
                    or kind.startswith("upstream-line-gone-file-deleted-by-"):
                if lastrec is None:
                    cause = "no-toucher"
                elif lastrec["cls"] == "changed":
                    cause = "resolved-del" if ln in added_minus.get(last, ()) else "kept-removal"
                elif lastrec["material"]:
                    cause = "material-commit-del"
                else:
                    cause = "new-commit-del" if lastrec["cls"] == "new" else "same-commit-del"
            elif kind.startswith("upstream-line-resurrected-by-") or kind.startswith("fork-line-added-by-changed") \
                    or kind.startswith("fork-line-new-no-toucher"):
                if lastrec is None:
                    cause = "no-toucher"
                elif lastrec["cls"] == "changed":
                    cause = "resolved-add" if ln in added_plus.get(last, ()) else "kept-add"
                elif lastrec["material"]:
                    cause = "material-commit-add"
                else:
                    cause = "new-commit-add" if lastrec["cls"] == "new" else "same-commit-add"
            elif kind == "upstream-line-missing-no-toucher":
                cause = "no-toucher"
            else:
                continue
            tally[f"{kind}|{cause}"] += 1
            subj = (lastrec["subject"][:80] if lastrec else
                    (new_c["subject"][:80] if new_c else (old_c["subject"][:80] if old_c else "<none>")))
            detail[f"{kind}|{cause}"][f"{f} | {subj}"] += 1
            f_out.write(json.dumps({"round": rnd, "kind": kind, "cause": cause, "file": f, "line": ln,
                                    "note": note, "old_commit": info(old_c),
                                    "new_commit": info(new_c)}, ensure_ascii=False) + "\n")
        mat = {chain[i]["hash"][:10] + " " + chain[i]["subject"][:80]: v for i, v in material.items()}
        f_sum.write(json.dumps({"round": rnd, "chain": len(chain), "same": cls_count["same"],
                                "changed": cls_count["changed"], "new": cls_count["new"], "dropped": len(dropped),
                                "tally": dict(sorted(tally.items())),
                                "detail": {k: dict(v.most_common()) for k, v in detail.items()},
                                "material_commits": mat}, ensure_ascii=False) + "\n")
        print(f"{rnd:11s} chain={len(chain):3d} same={cls_count['same']:3d} changed={cls_count['changed']:3d} "
              f"new={cls_count['new']:3d} dropped={len(dropped):2d} explained={sum(tally.values())}", flush=True)
    f_out.close()
    f_sum.close()


if __name__ == "__main__":
    main()
