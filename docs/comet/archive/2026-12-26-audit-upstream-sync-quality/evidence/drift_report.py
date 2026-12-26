#!/usr/bin/env python3
"""把 drift_audit.py + drift_explain.py 的结果汇总成逐轮偏差表（Markdown）。

每条异常按成因归入一类：
  F  fork 同期提交：本轮新增的 fork 功能提交自己加/删的行（预期内）
  I  有记录的 fork 裁剪：关闭更新器、只发两个平台、移除 stream_check、版本号提交、
     API 格式选择器挪位、prettier 重排 —— 提交主题可直接对上 README 差异清单
  V  版本行：package.json / Cargo.toml / Cargo.lock / tauri.conf.json 的 version
  M  overlay 批量提交：`chore(sync): finalize …` / `chore(sync): rebase onto …` /
     `chore(release)` 这类提交在重放链之外做的整批增删
  X  等价变化：文件间迁移、仅空白不同、fork 一直保留的增删
  R  冲突解决改写：重放时提交补丁被改写、上游旧代码被加回、fork 行无替代消失、整条提交被丢弃

用法：drift_report.py --drift <drift_audit 输出目录> --explain <drift_explain 输出目录> --out <输出 md>
"""
import argparse
import collections
import json
import re

INTENTIONAL = re.compile(
    r"disable in-app updater|ci: build only Windows x64 and macOS arm64|移除旧 stream_check"
    r"|bump version to 3.19.2-fork.1|sync v4\.0\.\d+-\d* with schema|move api format select"
    r"|apply prettier to files|remove dead AppVisibilitySettings"
)
VERSION_LINE = re.compile(r'^\s*"?version"?\s*[:=]\s*"[0-9]+\.[0-9]+\.[0-9]+(-[0-9]+)?"')
F_KINDS = {"fork-line-added-by-new", "fork-line-added-by-same", "fork-line-lost-after-add|in-chain-evolution",
           "fork-line-removed-by-new|new-commit-del", "upstream-line-removed-by-new|new-commit-del",
           "upstream-line-resurrected-by-new|new-commit-add"}
X_CAUSES = {"moved", "rewrote-ws", "kept-removal", "kept-add", "same-commit-del", "same-commit-add"}
M_CAUSES = {"material-commit-del", "material-commit-add", "finalize-del"}
R_CAUSES = {"resolved-del", "resolved-add", "rewrite-gone", "rewrote-edited", "dropped-commit",
            "no-toucher", "no-old-adder"}


def category(kind, cause, subject, line):
    key = f"{kind}|{cause}"
    if key in F_KINDS:
        return "F"
    if VERSION_LINE.match(line):
        return "V"
    if cause in X_CAUSES:
        return "X"
    if cause in M_CAUSES:
        return "M"
    if INTENTIONAL.search(subject or ""):
        return "I"
    return "R"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--drift", required=True)
    ap.add_argument("--explain", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()
    rounds = [json.loads(l) for l in open(f"{args.drift}/rounds.jsonl")]
    per_round = collections.defaultdict(collections.Counter)
    detail = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
    for l in open(f"{args.explain}/explained.jsonl"):
        e = json.loads(l)
        c = e["new_commit"] or e["old_commit"] or {}
        cat = category(e["kind"], e["cause"], c.get("subject"), e["line"])
        per_round[e["round"]][cat] += 1
        if cat in "RM":
            detail[e["round"]][cat][f"{e['file']}｜{(c.get('subject') or '<无提交触碰>')[:60]}"] += 1
    totals = collections.Counter()
    out = open(args.out, "w")
    out.write("| 轮次（fork tag） | 上游区间 | 基线 B | 上一轮 O | 上游 T | 实际 A | 链：同/改/新/丢 | F fork 同期 | I 有记录裁剪 | V 版本行 | M overlay | X 等价 | R 改写待复核 |\n")
    out.write("| --- | --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |\n")
    for r in rounds:
        rnd = r["round"]
        if r.get("skipped"):
            out.write(f"| {rnd} | — | {r['base']} | — | {r['theirs']} | {r['actual']} | 跳过：{r['skipped']} | — | — | — | — | — | — |\n")
            continue
        c = per_round[rnd]
        c["F"] += r["counts"].get("fork-line-added-by-new", 0) + r["counts"].get("fork-line-added-by-same", 0)
        for k in "FIVMXR":
            totals[k] += c[k]
        span = "同 tag 重发" if r["prev_up_tag"] == r["up_tag"] else f"{r['prev_up_tag']} → {r['up_tag']}"
        out.write(f"| {rnd} | {span} | {r['base']} | {r['ours']} | {r['theirs']} | {r['actual']} | "
                  f"{r['same']}/{r['changed']}/{r['new']}/{r['dropped']} | {c['F']} | {c['I']} | {c['V']} | {c['M']} | {c['X']} | {c['R']} |\n")
    out.write(f"| **合计** | | | | | | | {totals['F']} | {totals['I']} | {totals['V']} | {totals['M']} | {totals['X']} | {totals['R']} |\n")
    out.write("\n## R / M 类按轮次、文件、触发提交的分布\n\n")
    for rnd in sorted(detail, key=lambda x: [rounds_i for rounds_i, rr in enumerate(rounds) if rr["round"] == x][0]):
        for cat in "RM":
            if detail[rnd][cat]:
                out.write(f"- **{rnd}**（{cat}，{sum(detail[rnd][cat].values())} 行）：" + "；".join(
                    f"{k} ×{v}" for k, v in detail[rnd][cat].most_common()) + "\n")
    out.close()
    print(dict(totals))


if __name__ == "__main__":
    main()
