#!/usr/bin/env python3
"""locale 专项核对：八个 locale 的 fork 专属键覆盖、重复键、孤儿键、FORK_REMOVED_LOCALE_KEYS 实际情况。

用法：locale_check.py --repo <worktree> --upstream 'v4.0.62^{}' --head <commit>
"""
import argparse
import collections
import json
import os
import re
import subprocess
import sys

LOCALES = ["en", "zh", "ja", "zh-TW", "de", "ko", "ru", "tr"]


def git(repo, *args):
    p = subprocess.run(["git", "-C", repo, *args], capture_output=True)
    if p.returncode != 0:
        raise RuntimeError(p.stderr[:300])
    return p.stdout.decode("utf-8", "replace")


def load_pairs(pairs):
    """返回 dict，同时把重复键记到 DUP。"""
    d = {}
    for k, v in pairs:
        if k in d:
            DUP.append(k)
        d[k] = v
    return d


DUP = []


def flatten(obj, prefix=""):
    out = {}
    for k, v in obj.items():
        key = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict):
            if not v:
                out[key] = ""
            else:
                out.update(flatten(v, key))
        else:
            out[key] = v
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True)
    ap.add_argument("--upstream", required=True)
    ap.add_argument("--head", required=True)
    args = ap.parse_args()
    repo, up, head = args.repo, args.upstream, args.head

    fork, ups, dups = {}, {}, {}
    for loc in LOCALES:
        path = f"src/i18n/locales/{loc}.json"
        DUP.clear()
        fork[loc] = flatten(json.loads(git(repo, "show", f"{head}:{path}"), object_pairs_hook=load_pairs))
        dups[loc] = list(DUP)
        try:
            ups[loc] = flatten(json.loads(git(repo, "show", f"{up}:{path}"), object_pairs_hook=load_pairs))
        except RuntimeError:
            ups[loc] = {}
    en_up = set(ups["en"])

    print("== 1. 键数与 fork 专属键覆盖")
    rows = []
    for loc in LOCALES:
        fkeys = set(fork[loc])
        ukeys = set(ups[loc])
        fork_only = fkeys - ukeys
        missing_upstream = ukeys - fkeys          # 上游键在本轮 fork 的该 locale 里缺失
        extra_vs_up_en = fkeys - en_up            # 相对上游 en.json 多出的键
        rows.append((loc, len(fkeys), len(ukeys), len(fork_only), len(missing_upstream)))
        print(f"{loc:6s} fork={len(fkeys):5d} upstream={len(ukeys):5d} fork-only={len(fork_only):4d} "
              f"missing-upstream-keys={len(missing_upstream):3d} dup={len(dups[loc])}")
    en_fork_only = set(fork["en"]) - set(ups["en"])
    print("\n== 2. en.json 的 fork 专属键在其他 locale 的覆盖")
    for loc in LOCALES[1:]:
        have = en_fork_only & set(fork[loc])
        miss = sorted(en_fork_only - set(fork[loc]))
        print(f"{loc:6s} has {len(have):3d}/{len(en_fork_only)} ; missing e.g. {miss[:6]}")
    # ja / zh-TW 缺的 2 个
    for loc in ("ja", "zh-TW"):
        miss = sorted(en_fork_only - set(fork[loc]))
        print(f"-- {loc} missing fork-only keys: {miss}")
        for k in miss:
            print(f"     en: {k} = {fork['en'].get(k)!r}")

    # 上游自身是否八语齐全：以 en 为基准
    print("\n== 3. 上游各 locale 相对上游 en 的缺口（基线对照）")
    for loc in LOCALES[1:]:
        print(f"{loc:6s} upstream missing vs upstream en: {len(en_up - set(ups[loc]))}")

    print("\n== 4. 重复键")
    for loc in LOCALES:
        if dups[loc]:
            print(loc, "dup leaf paths (raw keys at some level):", dups[loc][:10])

    print("\n== 5. fork 改写的上游键（值与上游不同）")
    changed = {}
    for loc in LOCALES:
        ch = sorted(k for k in set(ups[loc]) & set(fork[loc]) if ups[loc][k] != fork[loc][k])
        changed[loc] = ch
        print(f"{loc:6s} changed upstream keys: {len(ch)} {ch[:8]}")

    # 代码引用
    print("\n== 6. fork 专属键的引用情况（en.json）")
    files = git(repo, "ls-tree", "-r", "--name-only", head, "--", "src", "tests", "src-tauri").split("\n")
    code_blob = {}
    for f in files:
        if not f or f.startswith("src/i18n/locales/") or f == "src/config/forkOnlyLocaleKeys.ts":
            continue
        if f.endswith((".ts", ".tsx", ".rs")):
            code_blob[f] = git(repo, "show", f"{head}:{f}")
    all_code = "\n".join(code_blob.values())
    unused = []
    dynamic = []
    for k in sorted(en_fork_only):
        if k in all_code:
            continue
        parent = k.rsplit(".", 1)[0]
        if parent + "." in all_code or parent + "${" in all_code or parent + "`" in all_code or parent + '"' in all_code or parent + "'" in all_code:
            dynamic.append(k)
        else:
            unused.append((k, fork["en"][k]))
    print(f"fork-only keys in en.json: {len(en_fork_only)}; literal refs found: {len(en_fork_only) - len(unused) - len(dynamic)}; "
          f"dynamic-parent only: {len(dynamic)}; no ref found: {len(unused)}")
    for k, v in unused[:80]:
        print(f"   NO-REF {k} = {str(v)[:70]!r}")
    if len(unused) > 80:
        print(f"   ... {len(unused) - 80} more")

    print("\n== 7. FORK_REMOVED_LOCALE_KEYS 与 streamCheck.*")
    src = git(repo, "show", f"{head}:src/config/forkOnlyLocaleKeys.ts")
    m = re.search(r"export const FORK_REMOVED_LOCALE_KEYS[^\[]*\[(.*?)\]\)", src, re.S)
    removed = re.findall(r'"([^"]+)"', m.group(1)) if m else []
    print("FORK_REMOVED_LOCALE_KEYS:", removed)
    for k in removed:
        insrc = [f for f, c in code_blob.items() if k in c]
        print(f"   {k}: in en.json={k in fork['en']} ; referenced by code files={insrc[:6]} ; in upstream en.json={k in ups['en']}")
    m2 = re.search(r"export const FORK_ONLY_LOCALE_KEYS[^\[]*\[(.*?)\]\)", src, re.S)
    listed = set(re.findall(r'"([^"]+)"', m2.group(1))) if m2 else set()
    print(f"forkOnlyLocaleKeys.ts 清单: {len(listed)} ; 实测 en fork-only: {len(en_fork_only)} ; "
          f"清单多出: {sorted(listed - en_fork_only)[:8]} ; 清单缺少: {sorted(en_fork_only - listed)[:8]}")

    print("\n== 8. i18n fallback 配置")
    for f, c in code_blob.items():
        if "fallbackLng" in c and f.startswith("src/i18n"):
            for line in c.split("\n"):
                if "fallbackLng" in line:
                    print("  ", f, line.strip())


if __name__ == "__main__":
    main()
