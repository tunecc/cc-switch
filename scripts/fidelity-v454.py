#!/usr/bin/env python3
"""四 ref 保真复算：v4.0.53 -> v4.0.54。

方向 A 检查：目标上游新增行是否在候选分支缺失，并扣除同步前已有的 fork 分歧。
方向 B 检查：同步前 fork 新增行是否在候选分支缺失。
同时检查文件差异面、共同文件逐文件增删行多重集、locale 重复键和键序。
"""
from __future__ import annotations

import collections
import json
import re
import subprocess
import sys
from pathlib import Path

UP, BASE, PRE, HEAD = "v4.0.54", "v4.0.53", "pre-sync-v454", "HEAD"
LOCALES = ["de", "en", "ja", "ko", "ru", "tr", "zh-TW", "zh"]
LOCALE_PATHS = [f"src/i18n/locales/{locale}.json" for locale in LOCALES]


class OrderedObject(list[tuple[str, object]]):
    """JSON object that remains distinguishable from an array."""


def is_object(value: object) -> bool:
    return isinstance(value, OrderedObject)


def git(*args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(["git", *args], capture_output=True, text=True, check=check)


WORKTREE_ARTIFACT_PREFIXES = (
    "docs/comet/changes/sync-upstream-v454/",
    "scripts/fidelity-v454.py",
    "scripts/__pycache__/",
)


def is_worktree_artifact(path: str) -> bool:
    return path.startswith(WORKTREE_ARTIFACT_PREFIXES)


def worktree_modified(path: str) -> bool:
    result = git("diff", "--quiet", "HEAD", "--", path, check=False)
    if result.returncode != 0:
        return True
    tracked = git("ls-files", "--error-unmatch", "--", path, check=False)
    return tracked.returncode != 0


def candidate_text(path: str) -> str | None:
    if worktree_modified(path):
        try:
            return Path(path).read_text(encoding="utf-8")
        except FileNotFoundError:
            return None
    result = git("show", f"HEAD:{path}", check=False)
    return result.stdout if result.returncode == 0 else None


def lines(ref: str, path: str) -> collections.Counter[str] | None:
    if ref == HEAD:
        content = candidate_text(path)
        if content is None or "\x00" in content[:8192]:
            return None
        return collections.Counter(content.splitlines())
    result = git("show", f"{ref}:{path}", check=False)
    if result.returncode != 0 or "\x00" in result.stdout[:8192]:
        return None
    return collections.Counter(result.stdout.splitlines())


def git_diff(lo: str, hi: str, *options: str, path: str | None = None) -> subprocess.CompletedProcess[str]:
    args = ["diff", *options, lo]
    if hi != HEAD:
        args.append(hi)
    if path is not None:
        args.extend(("--", path))
    return git(*args)


def names(lo: str, hi: str) -> list[str]:
    tracked = git_diff(lo, hi, "--name-only").stdout.splitlines()
    if hi == HEAD:
        untracked = git("ls-files", "--others", "--exclude-standard").stdout.splitlines()
        return sorted(
            path
            for path in set(tracked + untracked)
            if path.strip() and not is_worktree_artifact(path)
        )
    return [line for line in tracked if line.strip()]


def added(lo: str, hi: str, path: str) -> collections.Counter[str]:
    result = git_diff(lo, hi, path=path)
    if "\x00" in result.stdout[:8192]:
        return collections.Counter()
    result_lines: list[str] = []
    in_hunk = False
    for line in result.stdout.splitlines():
        if line.startswith("@@"):
            in_hunk = True
        elif in_hunk and line.startswith("+") and not line.startswith("+++"):
            result_lines.append(line[1:])
    return collections.Counter(result_lines)


def file_delta(lo: str, hi: str, path: str) -> tuple[collections.Counter[str], collections.Counter[str]]:
    if hi == HEAD and not worktree_modified(path):
        result = git("diff", "--no-ext-diff", "--unified=0", lo, "HEAD", "--", path)
    else:
        result = git_diff(lo, hi, "--no-ext-diff", "--unified=0", path=path)
    if "\x00" in result.stdout[:8192]:
        return collections.Counter(), collections.Counter()
    additions: list[str] = []
    deletions: list[str] = []
    in_hunk = False
    for line in result.stdout.splitlines():
        if line.startswith("@@"):
            in_hunk = True
        elif in_hunk and line.startswith("+") and not line.startswith("+++"):
            additions.append(line[1:])
        elif in_hunk and line.startswith("-") and not line.startswith("---"):
            deletions.append(line[1:])
    return collections.Counter(additions), collections.Counter(deletions)


def numstat(lo: str, hi: str, path: str) -> tuple[int, int]:
    if hi == HEAD:
        added_lines, deleted_lines = file_delta(lo, hi, path)
        return sum(added_lines.values()), sum(deleted_lines.values())
    result = git("diff", "--numstat", lo, hi, "--", path)
    additions = deletions = 0
    for line in result.stdout.splitlines():
        fields = line.split("\t")
        if len(fields) >= 2 and fields[0].isdigit() and fields[1].isdigit():
            additions += int(fields[0])
            deletions += int(fields[1])
    return additions, deletions


def locale_pairs(ref: str, path: str) -> OrderedObject:
    result = git("show", f"{ref}:{path}", check=False)
    if result.returncode != 0:
        raise RuntimeError(f"missing locale: {ref}:{path}")
    parsed = json.loads(result.stdout, object_pairs_hook=OrderedObject)
    if not is_object(parsed):
        raise RuntimeError(f"locale root is not an object: {ref}:{path}")
    return parsed


def leaf_paths(value: object, prefix: str = "") -> list[str]:
    if is_object(value):
        result: list[str] = []
        for key, child in value:
            path = f"{prefix}.{key}" if prefix else str(key)
            result.extend(leaf_paths(child, path))
        return result
    return [prefix]


def duplicate_paths(value: object, prefix: str = "") -> list[str]:
    if not is_object(value):
        return []
    result: list[str] = []
    seen: collections.Counter[str] = collections.Counter()
    for key, child in value:
        key = str(key)
        path = f"{prefix}.{key}" if prefix else key
        seen[key] += 1
        result.extend(duplicate_paths(child, path))
    result.extend(f"{prefix}.{key}" if prefix else key for key, count in seen.items() if count > 1)
    return result


def expected_fork_locale_keys(path: Path) -> set[str]:
    source = path.read_text(encoding="utf-8").split("export const FORK_REMOVED_LOCALE_KEYS", 1)[0]
    return {match.group(1) for match in re.finditer(r'^\s*"([^"]+)",$', source, re.MULTILINE)}


def count_commits(lo: str, hi: str) -> int:
    result = git("rev-list", "--count", f"{lo}..{hi}")
    return int(result.stdout.strip())


errors: list[str] = []
print("== rebase 边界 ==")
merge_base = git("merge-base", "HEAD", "v4.0.54").stdout.strip()
tag_commit = git("rev-parse", "v4.0.54^{}").stdout.strip()
print(f"merge-base={merge_base}")
print(f"v4.0.54^{{}}={tag_commit}")
print(f"replayed fork commits={count_commits('v4.0.54', 'HEAD')}")
print(f"unpublished upstream commits after tag={count_commits('v4.0.54', 'upstream/main')}")
if merge_base != tag_commit:
    errors.append("merge-base is not v4.0.54 peeled commit")
# tag 之后的提交 = 265 个重放的 fork 提交 + 本轮收尾提交（comet-state 由归档步骤另行提交）。
expected_subjects = ["chore(sync): finalize upstream v4.0.54 overlay"]
replayed = git("rev-list", "--reverse", "v4.0.54..HEAD").stdout.split()
if len(replayed) - 265 > len(expected_subjects):
    errors.append(f"unexpected commits after the 265 replayed fork commits: {len(replayed) - 265}")
elif len(replayed) > 265:
    tail_subjects = [git("show", "-s", "--format=%s", sha).stdout.strip() for sha in replayed[265:]]
    if tail_subjects != expected_subjects:
        errors.append(f"commits after the 265 replayed fork commits are not the expected sync-finalize commit: {tail_subjects}")
if count_commits("v4.0.54", "upstream/main") != 2:
    errors.append("upstream tag boundary no longer has exactly 2 unpublished commits")

print("== 方向 A：本轮新增丢失（扣除 pre-sync-v454 既有分歧）==")
a_total = 0
for path in names(BASE, UP):
    upstream = lines(UP, path)
    if upstream is None:
        continue
    head = lines(HEAD, path) or collections.Counter()
    pre = lines(PRE, path) or collections.Counter()
    new_loss = (upstream - head) - (upstream - pre)
    if new_loss:
        count = sum(new_loss.values())
        a_total += count
        print(f"  {path}: {count}")
        for line, occurrences in new_loss.items():
            print(f"    x{occurrences}: {line[:140]}")
print(f"  TOTAL A: {a_total}")

print("== 方向 B：fork 侧新增行缺失 ==")
b_total = 0
for path in names(BASE, PRE):
    if not path.startswith(("src/", "src-tauri/", "tests/", ".github/", "package.json", "pnpm-lock.yaml")):
        continue
    wanted = added(BASE, PRE, path)
    if not wanted:
        continue
    head = lines(HEAD, path) or collections.Counter()
    missing = wanted - head
    if missing:
        count = sum(missing.values())
        b_total += count
        print(f"  {path}: {count}")
        for line, occurrences in missing.items():
            print(f"    x{occurrences}: {line[:140]}")
print(f"  TOTAL B: {b_total}")

print("== 文件差异面与共同文件增删行 ==")
pre_files = set(names(BASE, PRE))
head_files = set(names(UP, HEAD))
common = sorted(pre_files & head_files)
missing_files = sorted(pre_files - head_files)
new_files = sorted(head_files - pre_files)
print(f"pre-sync fork diff files={len(pre_files)}")
print(f"candidate fork diff files={len(head_files)}")
print(f"common files={len(common)}")
print(f"fork files missing from candidate={len(missing_files)}")
print(f"candidate-only files={len(new_files)}")
for path in missing_files:
    print(f"  MISSING: {path}")
for path in new_files:
    print(f"  NEW: {path}")
if missing_files:
    errors.append(f"{len(missing_files)} pre-sync fork diff files missing")

changed_common = 0
material_paths = {
    "CHANGELOG.md",
    "README.md",
    "docs/HOW_TO_REBASE_UPSTREAM.md",
    "src/config/forkOnlyLocaleKeys.ts",
    "package.json",
    "src-tauri/Cargo.lock",
    "src-tauri/Cargo.toml",
    "src-tauri/tauri.conf.json",
}
for path in common:
    before_added, before_deleted = file_delta(BASE, PRE, path)
    after_added, after_deleted = file_delta(UP, HEAD, path)
    residuals = {
        "fork additions absent in candidate": before_added - after_added,
        "candidate additions beyond pre-sync fork": after_added - before_added,
        "fork deletions absent in candidate": before_deleted - after_deleted,
        "candidate deletions beyond pre-sync fork": after_deleted - before_deleted,
    }
    residuals = {label: delta for label, delta in residuals.items() if delta}
    if not residuals:
        continue

    changed_common += 1
    before = numstat(BASE, PRE, path)
    after = numstat(UP, HEAD, path)
    print(f"  COMMON-DELTA: {path}: pre-numstat={before[0]}/{before[1]} candidate-numstat={after[0]}/{after[1]}")
    for label, delta in residuals.items():
        print(f"    {label}: {sum(delta.values())}")
        for line, occurrences in delta.items():
            print(f"      x{occurrences}: {line[:180]!r}")

    if path not in material_paths:
        errors.append(f"unattributed shared-file line-multiset residual in {path}")
    elif path == "CHANGELOG.md":
        changelog = candidate_text(path) or ""
        if "## [4.0.54]" not in changelog or "## [4.0.53-2]" not in changelog or "## [4.0.54-1]" not in changelog:
            errors.append("CHANGELOG residual lacks upstream v4.0.54 or fork release history")
        else:
            print("    attribution: upstream/fork release-history composition")
    elif path == "README.md":
        additions = residuals.get("candidate additions beyond pre-sync fork", collections.Counter())
        if not any("### 21. 上游 v4.0.53–v4.0.54" in line for line in additions) or not any(
            "4.0.54-1" in line for line in additions
        ):
            errors.append("README residual is not the v4.0.54 sync section and version note")
        else:
            print("    attribution: v4.0.54 sync section and version note")
    elif path == "docs/HOW_TO_REBASE_UPSTREAM.md":
        lost = list(residuals.get("fork additions absent in candidate", {}))
        gained = list(residuals.get("candidate additions beyond pre-sync fork", {}))
        renamed = []
        for old in lost:
            for new in gained:
                renamed_forms = [old.replace("§4.26", "§4.27"), old.replace("### 4.26 ", "### 4.27 ")]
                if new in renamed_forms and new not in [pair[1] for pair in renamed]:
                    renamed.append((old, new))
                    break

        # 新增行必须全部落在候选文件里「4.26 v4.0.54 轮」到「4.27 非同步轮」之间的连续区块内，
        # 或者是上面已配对的改号行；同步前 fork 的行除改号外不得丢失。
        guide_lines = (candidate_text(path) or "").splitlines()
        start = next(i for i, line in enumerate(guide_lines) if line.startswith("### 4.26 v4.0.53–v4.0.54 轮"))
        end = next(i for i, line in enumerate(guide_lines) if line.startswith("### 4.27 非同步轮"))
        section_lines = collections.Counter(guide_lines[start:end])
        renamed_new = collections.Counter(pair[1] for pair in renamed)
        unexplained = (collections.Counter(gained) - renamed_new) - section_lines
        if (
            "fork deletions absent in candidate" in residuals
            or "candidate deletions beyond pre-sync fork" in residuals
            or len(renamed) != len(lost)
            or unexplained
        ):
            errors.append(
                "sync guide residual is not the v4.0.54 section plus §4.26→§4.27 renumbering: "
                f"{[line[:80] for line in unexplained]}"
            )
        else:
            print(
                "    attribution: v4.0.54 sync section and "
                f"{len(renamed)} §4.26→§4.27 renumbered line(s)"
            )
    elif path == "src/config/forkOnlyLocaleKeys.ts":
        gained = list(residuals.get("candidate additions beyond pre-sync fork", {}))
        if len(residuals) != 1 or len(gained) != 2 or any("v4.0.54" not in line and "仍为 401 个" not in line for line in gained):
            errors.append("forkOnlyLocaleKeys residual is not the v4.0.54 header note")
        else:
            print("    attribution: v4.0.54 fork-only locale header note")
    else:
        if any(
            not (line.strip().startswith('"version":') or line.strip().startswith("version ="))
            for delta in residuals.values()
            for line in delta
        ):
            errors.append(f"non-version line residual in release metadata file {path}")
        else:
            print("    attribution: release version field transition")
print(f"common files with changed line multisets={changed_common}")

print("== locale 重复键、叶键序与 fork-only ==")
fork_only: set[str] | None = None
for path in LOCALE_PATHS:
    current_pairs = locale_pairs(HEAD, path)
    duplicate = duplicate_paths(current_pairs)
    if duplicate:
        errors.append(f"duplicate locale keys in {path}: {duplicate}")
    current_leaves = leaf_paths(current_pairs)
    upstream_pairs = locale_pairs(UP, path)
    upstream_leaves = leaf_paths(upstream_pairs)
    current_fork_only = set(current_leaves) - set(upstream_leaves)
    if path.endswith("/en.json"):
        fork_only = current_fork_only

    old_upstream_leaves = leaf_paths(locale_pairs(BASE, path))
    pre_leaves = leaf_paths(locale_pairs(PRE, path))
    upstream_added = set(upstream_leaves) - set(old_upstream_leaves)
    upstream_deleted = set(old_upstream_leaves) - set(upstream_leaves)
    expected_order = [key for key in pre_leaves if key not in upstream_deleted]
    actual_order = [key for key in current_leaves if key not in upstream_added]
    order_ok = expected_order == actual_order
    print(
        f"  {path}: leaves={len(current_leaves)} duplicates={len(duplicate)} "
        f"fork-only={len(current_fork_only)} key-order={'ok' if order_ok else 'DIFF'}"
    )
    if not order_ok:
        errors.append(f"locale key order differs from pre-sync order in {path}")

if fork_only is None:
    errors.append("en locale not checked")
else:
    expected = expected_fork_locale_keys(Path("src/config/forkOnlyLocaleKeys.ts"))
    print(f"  en fork-only list entries={len(expected)}")
    if fork_only != expected:
        errors.append(
            "fork-only locale set differs from src/config/forkOnlyLocaleKeys.ts: "
            f"missing={sorted(fork_only - expected)}, stale={sorted(expected - fork_only)}"
        )

print("== 预期版本流转 ==")
expected_version_missing = 0
for path in ("package.json", "src-tauri/tauri.conf.json"):
    missing = added(BASE, PRE, path) - (lines(HEAD, path) or collections.Counter())
    for line, occurrences in missing.items():
        if '"version": "4.0.53-2"' in line:
            expected_version_missing += occurrences
            print(f"  {path}: x{occurrences} {line.strip()} -> 4.0.54-1 (expected)")
        else:
            errors.append(f"unattributed fork line missing in {path}: x{occurrences} {line}")
if expected_version_missing != 2:
    errors.append(f"expected 2 version transitions, observed {expected_version_missing}")

if errors:
    print("FAIL")
    for error in errors:
        print(f"  - {error}")
    sys.exit(1)
print("PASS")
