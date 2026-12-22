#!/usr/bin/env python3
"""四 ref 保真复算：v4.0.59 -> v4.0.60。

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

UP, BASE, PRE, HEAD = "v4.0.60", "v4.0.59", "pre-sync-v460", "HEAD"
EXPECTED_REPLAYED = 275
EXPECTED_UNPUBLISHED = 0
LOCALES = ["de", "en", "ja", "ko", "ru", "tr", "zh-TW", "zh"]
LOCALE_PATHS = [f"src/i18n/locales/{locale}.json" for locale in LOCALES]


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
    "docs/comet/changes/sync-upstream-v460/",
    "scripts/fidelity-v460.py",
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
merge_base = git("merge-base", "HEAD", UP).stdout.strip()
tag_commit = git("rev-parse", f"{UP}^{{}}").stdout.strip()
unpublished_count = count_commits(UP, "upstream/main")
expected_tail_subjects = [
    "chore(sync): finalize upstream v4.0.60 overlay",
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

print("== 方向 A：本轮新增丢失（扣除 pre-sync-v460 既有分歧）==")
a_total = 0
a_residuals: dict[str, collections.Counter[str]] = {}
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
        a_residuals[path] = new_loss
        print(f"  {path}: {count}")
        for line, occurrences in new_loss.items():
            print(f"    x{occurrences}: {line[:140]}")
print(f"  TOTAL A: {a_total}")
if a_residuals:
    errors.append("unexpected direction A residual: " + ", ".join(sorted(a_residuals)))
else:
    print("  attribution: no upstream lines lost beyond the pre-sync fork divergence")

print("== 方向 B：fork 侧新增行缺失 ==")
b_total = 0
b_residuals: dict[str, collections.Counter[str]] = {}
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
        b_residuals[path] = missing
        print(f"  {path}: {count}")
        for line, occurrences in missing.items():
            print(f"    x{occurrences}: {line[:140]}")
print(f"  TOTAL B: {b_total}")
expected_b_checks = {
    "package.json": lambda line: line.strip() == '"version": "4.0.59-1",',
    "src-tauri/tauri.conf.json": lambda line: line.strip() == '"version": "4.0.59-1",',
    "src-tauri/Cargo.toml": lambda line: line.strip() == 'version = "4.0.59-1"',
    "src-tauri/Cargo.lock": lambda line: line.strip() == 'version = "4.0.59-1"',
    "src/components/providers/forms/GrokBuildProviderForm.tsx": lambda line: line
    == 'import { useEffect, useMemo, useState, useCallback } from "react";',
    "src/components/providers/forms/McodeProviderForm.tsx": lambda line: line
    == 'import { useEffect, useState, useCallback } from "react";',
    "src/components/providers/forms/ProviderForm.tsx": lambda line: line.strip()
    == 'return entriesFor(geminiProviderPresets, "gemini");',
    "src/config/forkOnlyLocaleKeys.ts": lambda line: line.strip() == '"quota.balanceUsedUp",',
    "src/i18n/locales/en.json": lambda line: '"balanceUsedUp":' in line,
    "src/i18n/locales/ja.json": lambda line: '"balanceUsedUp":' in line,
    "src/i18n/locales/zh-TW.json": lambda line: '"balanceUsedUp":' in line,
    "src/i18n/locales/zh.json": lambda line: '"balanceUsedUp":' in line,
    "tests/components/AddProviderDialog.entry.test.tsx": lambda line: line.strip()
    in {
        "(label) => !afterChange.has(label),",
        "if (!FORMER_ALLOWLIST[appId].includes(preset.name) && !preset.family) {",
    },
    "tests/components/ConnectivityTestDialog.test.tsx": lambda line: line.strip()
    == "vi.mocked(providersApi.update).mockResolvedValue(true);",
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
    print(
        "  attribution: 4 version transitions, 2 import cleanups, 1 entriesFor adaptation, "
        "5 stale quota.balanceUsedUp removals, 2 ModelGo test adaptations, "
        "1 ProviderMutationResult test adaptation"
    )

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
    "docs/comet/specs/upstream-sync/spec.md",
    "src/config/forkOnlyLocaleKeys.ts",
    "package.json",
    "src-tauri/Cargo.lock",
    "src-tauri/Cargo.toml",
    "src-tauri/tauri.conf.json",
    "src/components/providers/forms/GrokBuildProviderForm.tsx",
    "src/components/providers/forms/McodeProviderForm.tsx",
    "src/components/providers/forms/ProviderForm.tsx",
    "src/components/providers/forms/shared/EndpointField.tsx",
    "src-tauri/src/app_update.rs",
    "src/components/settings/AboutSection.tsx",
    "src-tauri/src/commands/settings.rs",
    "tests/components/AddProviderDialog.entry.test.tsx",
    "tests/components/ConnectivityTestDialog.test.tsx",
    "tests/components/EditProviderDialog.test.tsx",
    *LOCALE_PATHS,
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
        required = ("## [4.0.60]", "## [4.0.60-1]", "## [4.0.59-1]")
        if any(heading not in changelog for heading in required):
            errors.append("CHANGELOG residual lacks upstream v4.0.60 or fork release history")
        else:
            print("    attribution: upstream/fork release-history composition")
    elif path == "README.md":
        readme = candidate_text(path) or ""
        if (
            "### 24. 上游 v4.0.59–v4.0.60" not in readme
            or "4.0.60-1" not in readme
            or "## Why CC Switch?" in readme
        ):
            errors.append("README residual is not the fork-only v4.0.60 sync section and version note")
        else:
            print("    attribution: v4.0.60 sync section, version note, fork-only README boundary")
    elif path == "docs/HOW_TO_REBASE_UPSTREAM.md":
        guide = candidate_text(path) or ""
        lost = residuals.get("fork additions absent in candidate", collections.Counter())
        gained = residuals.get("candidate additions beyond pre-sync fork", collections.Counter())
        section_start = guide.find("### 4.30 v4.0.59–v4.0.60 轮")
        if section_start < 0:
            errors.append("sync guide lacks v4.0.60 section")
        else:
            section_prefix_start = section_start
            if guide[max(0, section_start - 2) : section_start] == "\n\n":
                section_prefix_start = section_start - 1
            section_end = guide.find("\n### ", section_start + 1)
            section_text = (
                guide[section_prefix_start:]
                if section_end < 0
                else guide[section_prefix_start:section_end]
            )
            section_lines = collections.Counter(section_text.splitlines())
            unexplained = collections.Counter(gained) - section_lines
            if lost or unexplained:
                errors.append(
                    "sync guide residual is not the v4.0.60 section: "
                    f"lost={list(lost)[:3]}, unexplained={[line[:80] for line in unexplained]}"
                )
            else:
                print("    attribution: v4.0.60 sync section")
    elif path == "docs/comet/specs/upstream-sync/spec.md":
        spec = candidate_text(path) or ""
        if (
            "v4.0.60^{}" not in spec
            or "275" not in spec
            or "4.0.60-1" not in spec
        ):
            errors.append(
                "upstream-sync spec residual is not the v4.0.60 capability state"
            )
        else:
            print("    attribution: v4.0.60 upstream-sync capability spec")
    elif path == "src/config/forkOnlyLocaleKeys.ts":
        source = candidate_text(path) or ""
        if (
            "v4.0.60" not in source
            or "providerForm.requiredFields" not in source
            or '"quota.balanceUsedUp"' in source
        ):
            errors.append("forkOnlyLocaleKeys residual is not the v4.0.60 fork-only recalculation")
        else:
            print("    attribution: v4.0.60 fork-only locale header and key recalculation")
    elif path == "tests/components/AddProviderDialog.entry.test.tsx":
        source = candidate_text(path) or ""
        if 'label !== "ModelGo"' not in source or 'preset.name !== "ModelGo"' not in source:
            errors.append("AddProviderDialog.entry residual is not the upstream ModelGo test adaptation")
        else:
            print("    attribution: upstream ModelGo preset added to catalog snapshot")
    elif path == "tests/components/ConnectivityTestDialog.test.tsx":
        source = candidate_text(path) or ""
        if "mockResolvedValue(true)" in source or "clientConfigChanged: false" not in source:
            errors.append(
                "ConnectivityTestDialog residual is not the ProviderMutationResult test adaptation"
            )
        else:
            print(
                "    attribution: fork connectivity test adapted to ProviderMutationResult "
                "update result"
            )
    elif path == "tests/components/EditProviderDialog.test.tsx":
        source = candidate_text(path) or ""
        if "submitReadyCallbacks" in source or "mockFormReady" in source:
            errors.append("EditProviderDialog residual still contains removed form-ready test scaffolding")
        else:
            print("    attribution: upstream v4.0.56 removed onSubmitReadyChange; stale fork tests dropped")
    elif path in LOCALE_PATHS:
        print("    attribution: locale key-set reconciliation; validated by duplicate/order/fork-only checks")
    elif path == "src/components/settings/AboutSection.tsx":
        source = candidate_text(path) or ""
        if "autoUpdateDownloading" in source or "isDownloading" in source or "startAutoDownload" in source:
            errors.append("AboutSection reintroduces the disabled auto-updater flow")
        else:
            print(
                "    attribution: upstream auto-download inline state dropped together with the "
                "disabled in-app updater"
            )
    elif path == "src-tauri/src/app_update.rs":
        if candidate_text(path) is not None:
            errors.append("app_update.rs was restored; updater must stay removed")
        else:
            print("    attribution: upstream RPM install helper stays deleted with the updater")
    elif path == "src-tauri/src/commands/settings.rs":
        source = candidate_text(path) or ""
        lost = residuals.get("fork deletions absent in candidate", collections.Counter())
        gained = residuals.get("candidate deletions beyond pre-sync fork", collections.Counter())
        extra_added = residuals.get("candidate additions beyond pre-sync fork", collections.Counter())
        missing_added = residuals.get("fork additions absent in candidate", collections.Counter())
        expected_lost = collections.Counter(
            {
                "        update": 1,
                "            .install(bytes)": 1,
            }
        )
        expected_gained = collections.Counter(
            {
                "        crate::app_update::install_update(&update, &bytes)": 1,
            }
        )
        if (
            extra_added
            or missing_added
            or lost != expected_lost
            or gained != expected_gained
            or "crate::app_update::" in source
            or "fn install_update_and_restart" in source
            or 'Ok(Some(env!("CARGO_PKG_VERSION").to_string()))' not in source
        ):
            errors.append("settings.rs residual reintroduces the in-app updater")
        else:
            print(
                "    attribution: upstream rewrote the deleted non-Windows install call; "
                "updater commands stay removed"
            )
    elif path == "src/components/providers/forms/GrokBuildProviderForm.tsx":
        source = candidate_text(path) or ""
        if "useCallback" not in source or "useRef" not in source or "<BasicFormFields form={form} />" in source:
            errors.append("GrokBuildProviderForm residual is not the upstream import merge and duplicate-field cleanup")
        else:
            print("    attribution: React import order aligned with upstream useRef and fork useCallback")
    elif path == "src/components/providers/forms/McodeProviderForm.tsx":
        source = candidate_text(path) or ""
        if "useCallback" not in source or "useEffect" in source:
            errors.append("McodeProviderForm residual is not the unused useEffect cleanup")
        else:
            print("    attribution: unused useEffect removed after upstream conflict merge")
    elif path == "src/components/providers/forms/ProviderForm.tsx":
        source = candidate_text(path) or ""
        if (
            "entriesFor(appId" in source
            or "filterForkPresets" in source
            or "geminiProviderPresets" not in source
        ):
            errors.append("ProviderForm residual is not the upstream entriesFor signature adaptation")
        else:
            print("    attribution: upstream entriesFor signature plus fork hidden-preset filtering")
    elif path == "src/components/providers/forms/shared/EndpointField.tsx":
        source = candidate_text(path) or ""
        if "rightSlot?: ReactNode" not in source or "fieldErrorProps(id, error)" not in source:
            errors.append("EndpointField residual is not the rightSlot/error-hint indentation merge")
        else:
            print("    attribution: JSX indentation aligned with upstream rightSlot wrapper")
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
    upstream_set = set(upstream_leaves)
    if path.endswith("/en.json"):
        fork_only = current_fork_only

    old_upstream_leaves = leaf_paths(locale_pairs(BASE, path))
    pre_leaves = leaf_paths(locale_pairs(PRE, path))
    current_upstream_order = [key for key in current_leaves if key in upstream_set]
    current_fork_order = [key for key in current_leaves if key not in upstream_set]
    pre_fork_order = [
        key for key in pre_leaves if key not in upstream_set and key in set(current_leaves)
    ]
    upstream_order_ok = current_upstream_order == upstream_leaves
    fork_order_ok = current_fork_order == pre_fork_order
    order_ok = upstream_order_ok and fork_order_ok
    print(
        f"  {path}: leaves={len(current_leaves)} duplicates={len(duplicate)} "
        f"fork-only={len(current_fork_only)} key-order={'ok' if order_ok else 'DIFF'}"
    )
    if not order_ok:
        errors.append(
            f"locale key order differs in {path}: "
            f"upstream_order_ok={upstream_order_ok}, fork_order_ok={fork_order_ok}"
        )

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
version_paths = ("package.json", "src-tauri/tauri.conf.json", "src-tauri/Cargo.toml", "src-tauri/Cargo.lock")
for path in version_paths:
    missing = added(BASE, PRE, path) - (lines(HEAD, path) or collections.Counter())
    for line, occurrences in missing.items():
        if "4.0.59-1" in line:
            expected_version_missing += occurrences
            print(f"  {path}: x{occurrences} {line.strip()} -> 4.0.60-1 (expected)")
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
