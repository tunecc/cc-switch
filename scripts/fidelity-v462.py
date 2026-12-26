#!/usr/bin/env python3
"""四 ref 保真复算：v4.0.60 -> v4.0.62。

方向 A 检查：目标上游新增行是否在候选分支缺失，并扣除同步前已有的 fork 分歧。
方向 B 检查：同步前 fork 新增行是否在候选分支缺失。
同时检查文件差异面、共同文件逐文件增删行多重集、locale 重复键和键序。

本轮两类文件的行多重集不再逐行可比，改用更细的口径：
  * `Cargo.lock` 按包条目核对：候选缺失的条目必须恰为同步前 fork 已裁掉的 updater 依赖树，
    每个保留条目的 fork 增量必须与同步前逐行相同。上游本轮自己删除了图片解码器与重复的
    brotli，`[[package]]`、空行等通用行的次数随之变化，逐行计数只会产生假残差。
  * locale 按叶键核对：上游键取上游值（fork 改写过的保持同步前取值），fork 专属键值与同步前
    完全相同，同步前有而候选没有的键只能是上游自己删除的键。上游删除 683 个键后，排在其前的
    fork 键会变成对象最后一项，尾逗号随之消失，逐行比较同样只剩表象差异。
"""
from __future__ import annotations

import collections
import json
import re
import subprocess
import sys
from pathlib import Path

UP, BASE, PRE, HEAD = "v4.0.62", "v4.0.60", "pre-sync-v462", "HEAD"
EXPECTED_REPLAYED = 281
EXPECTED_UNPUBLISHED = 7
LOCALES = ["de", "en", "ja", "ko", "ru", "tr", "zh-TW", "zh"]
LOCALE_PATHS = [f"src/i18n/locales/{locale}.json" for locale in LOCALES]
LOCK_PATH = "src-tauri/Cargo.lock"
VERSION_PATHS = ("package.json", "src-tauri/tauri.conf.json", "src-tauri/Cargo.toml", LOCK_PATH)


class OrderedObject(list[tuple[str, object]]):
    """JSON object that remains distinguishable from an array."""


def is_object(value: object) -> bool:
    return isinstance(value, OrderedObject)


def git(*args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", *args],
        capture_output=True,
        text=True,
        errors="replace",
        check=check,
    )


WORKTREE_ARTIFACT_PREFIXES = (
    "docs/comet/changes/sync-upstream-v462/",
    # 验收后 Runtime 把 change 目录归档到这里；归档件是本轮流程产物，不属于与上游的保真面
    "docs/comet/archive/2026-12-26-sync-upstream-v462/",
    "scripts/fidelity-v462.py",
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
    if ref == HEAD:
        content = candidate_text(path)
        if content is None:
            raise RuntimeError(f"missing locale: candidate:{path}")
    else:
        result = git("show", f"{ref}:{path}", check=False)
        if result.returncode != 0:
            raise RuntimeError(f"missing locale: {ref}:{path}")
        content = result.stdout
    parsed = json.loads(content, object_pairs_hook=OrderedObject)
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


def leaf_values(value: object, prefix: str = "") -> dict[str, object]:
    if is_object(value):
        result: dict[str, object] = {}
        for key, child in value:
            path = f"{prefix}.{key}" if prefix else str(key)
            result.update(leaf_values(child, path))
        return result
    return {prefix: value}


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


def lock_entries(ref: str) -> tuple[dict[tuple[str, str], list[str]], list[tuple[str, str]]]:
    """Split Cargo.lock into {name, version} -> entry lines, keeping the file's entry order."""
    content = candidate_text(LOCK_PATH) if ref == HEAD else git("show", f"{ref}:{LOCK_PATH}").stdout
    entries: dict[tuple[str, str], list[str]] = {}
    order: list[tuple[str, str]] = []
    for block in content.split("[[package]]")[1:]:
        name = re.search(r'^name = "([^"]+)"$', block, re.MULTILINE)
        version = re.search(r'^version = "([^"]+)"$', block, re.MULTILINE)
        if not name or not version:
            raise RuntimeError(f"unparsable lock entry in {ref}")
        key = (name.group(1), version.group(1))
        entries[key] = block.splitlines()[1:]
        order.append(key)
    return entries, order


def cargo_lock_attribution() -> tuple[bool, str]:
    """Package-entry level fork delta; replaces line counting for Cargo.lock."""
    up, up_order = lock_entries(UP)
    base, _ = lock_entries(BASE)
    pre, _ = lock_entries(PRE)
    cand, cand_order = lock_entries(HEAD)
    pruned = {key for key in base if key not in pre and key[0] != "cc-switch"}
    missing = {key for key in up if key not in cand and key[0] != "cc-switch"}
    extra = {key for key in cand if key not in up and key[0] != "cc-switch"}
    problems: list[str] = []
    if missing != pruned:
        problems.append(f"pruned set changed: missing={sorted(missing ^ pruned)}")
    if extra:
        problems.append(f"entries absent upstream: {sorted(extra)}")
    for key in sorted(set(cand) & set(up)):
        if key[0] == "cc-switch":
            continue
        if key not in base or key not in pre:
            if cand[key] != up[key]:
                problems.append(f"new upstream entry modified: {key[0]}")
            continue
        before = (
            collections.Counter(pre[key]) - collections.Counter(base[key]),
            collections.Counter(base[key]) - collections.Counter(pre[key]),
        )
        after = (
            collections.Counter(cand[key]) - collections.Counter(up[key]),
            collections.Counter(up[key]) - collections.Counter(cand[key]),
        )
        if before != after:
            problems.append(f"per-entry fork delta changed: {key[0]} {key[1]}")
    if [key[0] for key in cand_order] != [key[0] for key in up_order if key not in pruned]:
        problems.append("entry order differs from upstream")
    fork_versions = [key[1] for key in cand if key[0] == "cc-switch"]
    if fork_versions != ["4.0.62-1"]:
        problems.append(f"cc-switch entries: {fork_versions}")
    if problems:
        return False, "; ".join(problems)
    upstream_removed = [key for key in base if key not in up and key[0] != "cc-switch"]
    return True, (
        f"{len(pruned)} updater-tree entries pruned exactly as before the sync, every kept entry keeps its "
        f"pre-sync fork delta, entry order follows upstream; {len(upstream_removed)} entries were removed by "
        "upstream itself, so the generic-line counts are not comparable line by line"
    )


def count_commits(lo: str, hi: str) -> int:
    result = git("rev-list", "--count", f"{lo}..{hi}")
    return int(result.stdout.strip())


errors: list[str] = []
print("== rebase 边界 ==")
merge_base = git("merge-base", "HEAD", UP).stdout.strip()
tag_commit = git("rev-parse", f"{UP}^{{}}").stdout.strip()
unpublished_count = count_commits(UP, "upstream/main")
expected_tail_subjects = [
    "chore(sync): finalize upstream v4.0.62 overlay",
    "chore(native): archive sync-upstream-v462",
]
commits_after_tag = git("rev-list", "--reverse", f"{UP}..HEAD").stdout.split()
tail_count = len(commits_after_tag) - EXPECTED_REPLAYED
print(f"merge-base={merge_base}")
print(f"{UP}^{{}}={tag_commit}")
print(f"replayed fork commits={EXPECTED_REPLAYED}")
print(f"commits after upstream tag={len(commits_after_tag)}")
print(f"sync finalize/archive commits={max(tail_count, 0)}")
print(f"unpublished upstream commits after tag={unpublished_count}")
if merge_base != tag_commit:
    errors.append(f"merge-base is not {UP} peeled commit")
if tail_count < 0 or tail_count > len(expected_tail_subjects):
    errors.append(
        f"unexpected commits after the {EXPECTED_REPLAYED} replayed fork commits: {tail_count}"
    )
elif tail_count:
    tail_subjects = [
        git("show", "-s", "--format=%s", sha).stdout.strip()
        for sha in commits_after_tag[EXPECTED_REPLAYED:]
    ]
    if tail_subjects != expected_tail_subjects[:tail_count]:
        errors.append(
            "commits after the replayed fork commits are not the expected finalize/archive tail: "
            f"{tail_subjects}"
        )
if unpublished_count != EXPECTED_UNPUBLISHED:
    errors.append(f"expected {EXPECTED_UNPUBLISHED} unpublished upstream commit after tag, observed {unpublished_count}")

print("== 方向 A：本轮新增丢失（扣除 pre-sync-v462 既有分歧）==")
a_total = 0
a_residuals: dict[str, collections.Counter[str]] = {}
for path in names(BASE, UP):
    upstream = lines(UP, path)
    if upstream is None:
        continue
    head = lines(HEAD, path) or collections.Counter()
    pre = lines(PRE, path) or collections.Counter()
    new_loss = (upstream - head) - (upstream - pre)
    if not new_loss:
        continue
    count = sum(new_loss.values())
    if path == LOCK_PATH:
        ok, note = cargo_lock_attribution()
        if ok:
            print(f"  {path}: {count} -> attribution: {note}")
        else:
            errors.append(f"Cargo.lock package-entry check failed: {note}")
        continue
    if path == "src-tauri/src/lib.rs" and new_loss == collections.Counter({"": 1}) and file_delta(
        BASE, PRE, path
    ) == file_delta(UP, HEAD, path):
        print(
            f"  {path}: {count} -> attribution: one blank line upstream removed in v4.0.62; the fork delta of "
            "the file (updater module and plugin removal) is identical before and after the sync"
        )
        continue
    a_total += count
    a_residuals[path] = new_loss
    print(f"  {path}: {count}")
    for line, occurrences in new_loss.items():
        print(f"    x{occurrences}: {line[:140]}")
print(f"  TOTAL A (unattributed): {a_total}")
if a_residuals:
    errors.append("unexpected direction A residual: " + ", ".join(sorted(a_residuals)))
else:
    print("  attribution: no upstream lines lost beyond the pre-sync fork divergence")

print("== 方向 B：fork 侧新增行缺失 ==")
b_total = 0
b_residuals: dict[str, collections.Counter[str]] = {}
for path in names(BASE, PRE):
    if path in LOCALE_PATHS:
        continue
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
        b_residuals[path] = missing
        print(f"  {path}: {count}")
        for line, occurrences in missing.items():
            print(f"    x{occurrences}: {line[:140]}")
print(f"  TOTAL B: {b_total}")
expected_b_checks = {
    "package.json": lambda line: line.strip() == '"version": "4.0.60-1",',
    "src-tauri/tauri.conf.json": lambda line: line.strip() == '"version": "4.0.60-1",',
    "src-tauri/Cargo.toml": lambda line: line.strip() == 'version = "4.0.60-1"',
    LOCK_PATH: lambda line: line.strip() == 'version = "4.0.60-1"',
}
unexpected_b = []
for path, missing in b_residuals.items():
    predicate = expected_b_checks.get(path)
    if predicate is None:
        unexpected_b.append((path, list(missing)))
        continue
    for line in missing:
        if not predicate(line):
            unexpected_b.append((path, line))
if unexpected_b:
    errors.append(f"unexpected direction B residual: {unexpected_b}")
else:
    print("  attribution: 4 version transitions (4.0.60-1 -> 4.0.62-1); locale files are checked per leaf key below")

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
if new_files:
    errors.append(f"files outside the pre-sync fork surface differ from upstream: {new_files}")

changed_common = 0
material_paths = {
    "CHANGELOG.md",
    "README.md",
    "docs/HOW_TO_REBASE_UPSTREAM.md",
    "docs/comet/specs/upstream-sync/spec.md",
    "src/config/forkOnlyLocaleKeys.ts",
    "package.json",
    "src-tauri/Cargo.lock",
    "src-tauri/Cargo.toml",
    "src-tauri/tauri.conf.json",
    "tests/components/AppsPage.upgrades.test.tsx",
    *LOCALE_PATHS,
}
README_OLD_VERSION_LINES = (
    "- 版本号采用 `4.0.60-1` 形式，与上游版本区分；详见文末「版本号」。",
    "采用 `4.0.60-1` 形式（合法 semver，且 Windows MSI 的第 4 位版本号为 1），与上游版本号明确区分。",
)
README_NEW_VERSION_LINES = (
    "- 版本号采用 `4.0.62-1` 形式，与上游版本区分；详见文末「版本号」。",
    "采用 `4.0.62-1` 形式（合法 semver，且 Windows MSI 的第 4 位版本号为 1），与上游版本号明确区分。",
)
README_UPSTREAM_REWORDED = (
    "- **Custom pricing** — Set per-model prices, or import them from models.dev",
    "No. When you switch providers for Claude Code, Codex, Gemini CLI, Grok Build, or Antigravity, "
    "CC Switch replaces only the **key fields**",
)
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
        continue
    lost = residuals.get("fork additions absent in candidate", collections.Counter())
    gained = residuals.get("candidate additions beyond pre-sync fork", collections.Counter())
    lost_deleted = residuals.get("fork deletions absent in candidate", collections.Counter())
    gained_deleted = residuals.get("candidate deletions beyond pre-sync fork", collections.Counter())
    if path == "CHANGELOG.md":
        changelog = candidate_text(path) or ""
        required = ("## [4.0.62-1]", "## [4.0.62]", "## [4.0.61]", "## [4.0.60-1]", "## [4.0.60]")
        start = changelog.find("## [4.0.62-1]")
        end = changelog.find("## [4.0.62]")
        section_lines = collections.Counter(changelog[start:end].splitlines()) if 0 <= start < end else None
        unexplained = gained - section_lines if section_lines is not None else gained
        if any(heading not in changelog for heading in required) or set(residuals) != {
            "candidate additions beyond pre-sync fork"
        } or unexplained:
            errors.append("CHANGELOG residual is not the fork 4.0.62-1 release section over the upstream history")
        else:
            print("    attribution: fork 4.0.62-1 section; upstream 4.0.61/4.0.62 sections and earlier fork history kept")
    elif path == "README.md":
        readme = candidate_text(path) or ""
        if (
            set(lost) != set(README_OLD_VERSION_LINES)
            or sum(lost.values()) != 2
            or set(gained) != set(README_NEW_VERSION_LINES)
            or sum(gained.values()) != 2
            or sum(lost_deleted.values()) != 2
            or sum(gained_deleted.values()) != 2
            or any(not line.startswith(README_UPSTREAM_REWORDED) for line in list(lost_deleted) + list(gained_deleted))
            or "## Why CC Switch?" in readme
            or "## 与上游的差异" not in readme
            or "### 5. 其他小调整" not in readme
        ):
            errors.append("README residual is not the version note and the fork-only README boundary")
        else:
            print("    attribution: version note 4.0.60-1 -> 4.0.62-1; upstream-reworded upstream README lines stay outside the fork README")
    elif path == "docs/HOW_TO_REBASE_UPSTREAM.md":
        guide = candidate_text(path) or ""
        section_start = guide.find("### 4.31 ")
        if section_start < 0 or lost or lost_deleted or gained_deleted:
            errors.append("sync guide residual is not the v4.0.62 section")
        else:
            section_text = guide[section_start:]
            unexplained = gained - collections.Counter(section_text.splitlines())
            if unexplained:
                errors.append(
                    "sync guide residual is not the v4.0.62 section: "
                    f"unexplained={[line[:80] for line in unexplained]}"
                )
            else:
                print("    attribution: v4.0.62 sync section (§4.31)")
    elif path == "docs/comet/specs/upstream-sync/spec.md":
        spec = candidate_text(path) or ""
        if (
            lost_deleted
            or gained_deleted
            or "v4.0.62^{}" not in spec
            or "281" not in spec
            or "4.0.62-1" not in spec
            or "v4.0.60^{}" in spec
            or "fidelity-v460.py" in spec
        ):
            errors.append("upstream-sync spec residual is not the v4.0.62 capability state")
        else:
            print("    attribution: v4.0.62 upstream-sync capability spec")
    elif path == "src/config/forkOnlyLocaleKeys.ts":
        source = candidate_text(path) or ""
        if (
            lost
            or lost_deleted
            or gained_deleted
            or any(not line.startswith(" * ") for line in gained)
            or "v4.0.62 轮按上游 en.json 重算" not in source
            or '"quota.balanceUsedUp"' in source
        ):
            errors.append("forkOnlyLocaleKeys residual is not the v4.0.62 fork-only recalculation note")
        else:
            print("    attribution: v4.0.62 fork-only locale header note; the key list itself is unchanged")
    elif path == "tests/components/AppsPage.upgrades.test.tsx":
        source = candidate_text(path) or ""
        if (
            lost
            or gained
            or lost_deleted != collections.Counter({'    expect(updateButton("Claude Code")).toBeDisabled();': 1})
            or gained_deleted
            != collections.Counter({'    await waitFor(() => expect(updateButton("Claude Code")).toBeDisabled());': 1})
            or '      expect(updateButton("Claude Code")).toBeDisabled();' not in source
        ):
            errors.append("AppsPage.upgrades residual is not the upstream waitFor fix absorbed by the fork wrapper")
        else:
            print("    attribution: upstream's inline waitFor superseded by the fork's existing waitFor wrapper")
    elif path in LOCALE_PATHS:
        print("    attribution: upstream removed 683 keys, so trailing commas and diff alignment changed; key-level checks below")
    elif path == LOCK_PATH:
        ok, note = cargo_lock_attribution()
        if ok:
            print(f"    attribution: release version field transition; {note}")
        else:
            errors.append(f"Cargo.lock package-entry check failed: {note}")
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

print("== locale 重复键、叶键序、fork-only 与键级保真 ==")
fork_only: set[str] | None = None
for path in LOCALE_PATHS:
    current_pairs = locale_pairs(HEAD, path)
    duplicate = duplicate_paths(current_pairs)
    if duplicate:
        errors.append(f"duplicate locale keys in {path}: {duplicate}")
    current_leaves = leaf_paths(current_pairs)
    upstream_pairs = locale_pairs(UP, path)
    upstream_leaves = leaf_paths(upstream_pairs)
    upstream_set = set(upstream_leaves)
    current_fork_only = set(current_leaves) - upstream_set
    if path.endswith("/en.json"):
        fork_only = current_fork_only

    pre_leaves = leaf_paths(locale_pairs(PRE, path))
    current_upstream_order = [key for key in current_leaves if key in upstream_set]
    current_fork_order = [key for key in current_leaves if key not in upstream_set]
    pre_fork_order = [
        key for key in pre_leaves if key not in upstream_set and key in set(current_leaves)
    ]
    upstream_order_ok = current_upstream_order == upstream_leaves
    fork_order_ok = current_fork_order == pre_fork_order
    order_ok = upstream_order_ok and fork_order_ok

    current_values = leaf_values(current_pairs)
    upstream_values = leaf_values(upstream_pairs)
    base_values = leaf_values(locale_pairs(BASE, path))
    pre_values = leaf_values(locale_pairs(PRE, path))
    rewritten = {key for key, value in pre_values.items() if key in base_values and base_values[key] != value}
    value_problems = []
    for key in sorted(upstream_set):
        expected = pre_values[key] if key in rewritten else upstream_values[key]
        if current_values.get(key) != expected:
            value_problems.append(f"upstream key not carried verually: {key}")
        if key in rewritten and upstream_values[key] != base_values[key]:
            value_problems.append(f"upstream changed a fork-rewritten key: {key}")
    pre_fork_only = {key: value for key, value in pre_values.items() if key not in base_values}
    current_fork_values = {key: value for key, value in current_values.items() if key not in upstream_set}
    if pre_fork_only != current_fork_values:
        value_problems.append(
            f"fork-only leaves changed: missing={sorted(set(pre_fork_only) - set(current_fork_values))[:5]}, "
            f"new={sorted(set(current_fork_values) - set(pre_fork_only))[:5]}"
        )
    upstream_removed_now = [key for key in pre_values if key not in current_values]
    unexpected_removed = [key for key in upstream_removed_now if key in pre_fork_only or key in upstream_set]
    if unexpected_removed:
        value_problems.append(f"leaves missing that are not upstream removals: {unexpected_removed[:5]}")
    upstream_removed_count = len([key for key in base_values if key not in upstream_set])
    if upstream_removed_count != 683 or len(upstream_removed_now) != 683:
        value_problems.append(
            f"expected 683 upstream leaves removed since {BASE}, observed {upstream_removed_count} removed "
            f"and {len(upstream_removed_now)} absent from the candidate"
        )
    print(
        f"  {path}: leaves={len(current_leaves)} duplicates={len(duplicate)} "
        f"fork-only={len(current_fork_only)} rewritten={len(rewritten)} "
        f"upstream-removed={len(upstream_removed_now)} key-order={'ok' if order_ok else 'DIFF'} "
        f"key-level={'ok' if not value_problems else 'FAIL'}"
    )
    if not order_ok:
        errors.append(
            f"locale key order differs in {path}: "
            f"upstream_order_ok={upstream_order_ok}, fork_order_ok={fork_order_ok}"
        )
    errors.extend(f"{path}: {problem}" for problem in value_problems)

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
    if len(expected) != 397:
        errors.append(f"expected 397 fork-only locale keys, observed {len(expected)}")

print("== 预期版本流转 ==")
expected_version_missing = 0
for path in VERSION_PATHS:
    missing = added(BASE, PRE, path) - (lines(HEAD, path) or collections.Counter())
    for line, occurrences in missing.items():
        if "4.0.60-1" in line:
            expected_version_missing += occurrences
            print(f"  {path}: x{occurrences} {line.strip()} -> 4.0.62-1 (expected)")
        else:
            errors.append(f"unattributed fork line missing in {path}: x{occurrences} {line}")
if expected_version_missing != 4:
    errors.append(f"expected 4 version transitions, observed {expected_version_missing}")

if errors:
    print("FAIL")
    for error in errors:
        print(f"  - {error}")
    sys.exit(1)
print("PASS")
