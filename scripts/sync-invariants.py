#!/usr/bin/env python3
"""常驻跨轮上游同步不变量检查（M-06/M-09/M-11/M-12）。

与每轮复制改常量的 fidelity-*.py 不同，本脚本逻辑固定，跨轮基线放在
scripts/sync-invariants.json。同步轮验证时先 `git fetch upstream --tags`，再运行：

    python3 scripts/sync-invariants.py
    python3 scripts/sync-invariants.py --upstream-tag v4.0.62 --previous-upstream-tag v4.0.61

默认从 package.json 当前版本（如 4.0.62-1）去掉 -N 推导上游 tag，并从本地 semver tag
中自动取前一个上游版本。任何检查失败都会打印原因并以非零退出码结束。
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "scripts" / "sync-invariants.json"
CODE_MARKER_PATHS = ["src", "src-tauri", "tests", ".github", "package.json"]
CONFLICT_MARKER_RE = r"^(<<<<<<< |=======$|>>>>>>> )"
TEST_PATH_PREDICATE = lambda path: path.startswith(("src/", "tests/")) and (
    path.startswith("tests/") or ".test." in path or ".spec." in path
)


def git(*args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
    result = subprocess.run(
        ["git", *args],
        cwd=ROOT,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if check and result.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} 失败: {result.stderr.strip()}")
    return result


def git_out(*args: str, check: bool = True) -> str:
    return git(*args, check=check).stdout.strip()


def exists_at(rev: str, path: str) -> bool:
    return git("cat-file", "-e", f"{rev}:{path}", check=False).returncode == 0


def flatten_leaves(value: Any, prefix: str = "") -> set[str]:
    out: set[str] = set()
    if not isinstance(value, dict):
        return out
    for key, child in value.items():
        full = f"{prefix}.{key}" if prefix else str(key)
        if isinstance(child, dict):
            out.update(flatten_leaves(child, full))
        elif isinstance(child, str):
            out.add(full)
    return out


def semver_key(tag: str) -> tuple[int, int, int] | None:
    match = re.fullmatch(r"v(\d+)\.(\d+)\.(\d+)", tag)
    if not match:
        return None
    return tuple(int(part) for part in match.groups())  # type: ignore[return-value]


def previous_upstream_tag(target_tag: str) -> str:
    target_key = semver_key(target_tag)
    if target_key is None:
        raise RuntimeError(
            f"上游 tag {target_tag} 不是 vX.Y.Z 形式，请用 --previous-upstream-tag 显式指定上一版"
        )
    candidates: list[tuple[tuple[int, int, int], str]] = []
    for tag in git_out("tag", "--list", "v*").splitlines():
        key = semver_key(tag)
        if key is not None and key < target_key:
            candidates.append((key, tag))
    if not candidates:
        raise RuntimeError(
            f"无法从本地 tags 找到 {target_tag} 的上一版；请先 git fetch upstream --tags 或传 --previous-upstream-tag"
        )
    return max(candidates)[1]


def check_config_invariants(manifest: dict[str, Any], upstream_tag: str, failures: list[str]) -> None:
    print("== 配置差异与 CI/发布护栏 ==")
    expected = manifest["config_diff_expected"]
    for path, want in expected.items():
        out = git_out("diff", "--numstat", upstream_tag, "--", path, check=False)
        if not out:
            added = deleted = 0
        else:
            first = out.splitlines()[0].split("\t")
            added, deleted = int(first[0]), int(first[1])
        ok = added == want["added"] and deleted == want["deleted"]
        print(
            f"  {'OK' if ok else 'FAIL'} {path} 相对 {upstream_tag}: "
            f"+{added}/-{deleted}（基线 +{want['added']}/-{want['deleted']}）"
        )
        if not ok:
            failures.append(
                f"{path} 相对上游差异行数变化：实际 +{added}/-{deleted}，基线 +{want['added']}/-{want['deleted']}；"
                "审阅变化后更新 scripts/sync-invariants.json"
            )

    cargo = (ROOT / "src-tauri/Cargo.toml").read_text()
    for needle in manifest["cargo_required"]:
        if needle not in cargo:
            failures.append(f"src-tauri/Cargo.toml 缺少必备项: {needle}")
    for needle in manifest["cargo_forbidden"]:
        if needle in cargo:
            failures.append(f"src-tauri/Cargo.toml 出现禁用项: {needle}")
    missing_cargo = [n for n in manifest["cargo_required"] if n not in cargo]
    forbidden_cargo = [n for n in manifest["cargo_forbidden"] if n in cargo]
    if not missing_cargo and not forbidden_cargo:
        print("  OK Cargo.toml 必备/禁用项（codegen-units = 1、tunecc repository、无 updater）")

    ci = (ROOT / ".github/workflows/ci.yml").read_text()
    missing_ci = [n for n in manifest["ci_required"] if n not in ci]
    for needle in missing_ci:
        failures.append(f".github/workflows/ci.yml 缺少必备项: {needle}")
    continue_count = len(re.findall(r"continue-on-error:\s*true", ci))
    want_continue = manifest["ci_continue_on_error_expected"]
    if continue_count != want_continue:
        failures.append(
            f".github/workflows/ci.yml 的 continue-on-error: true 数量为 {continue_count}，基线为 {want_continue}"
        )
    if not missing_ci and continue_count == want_continue:
        print(
            f"  OK ci.yml 护栏（macos-15-intel、保留上游 schedule/workflow_dispatch、"
            f"{continue_count} 处 continue-on-error）"
        )

    release = (ROOT / ".github/workflows/release.yml").read_text()
    missing_release = [n for n in manifest["release_required"] if n not in release]
    for needle in missing_release:
        failures.append(f".github/workflows/release.yml 缺少必备项: {needle}")
    if not missing_release:
        print("  OK release.yml 护栏（fork 仓库守卫、-N tag 守卫）")

    merges = git_out("rev-list", "--merges", f"{upstream_tag}..HEAD").splitlines()
    if merges:
        failures.append(
            f"{upstream_tag}..HEAD 存在 {len(merges)} 个 merge 提交；禁止用 merge/cherry-pick 同步上游"
        )
    print(f"  {'OK' if not merges else 'FAIL'} {upstream_tag}..HEAD merge 提交数: {len(merges)}")


def check_upstream_deleted_files(
    manifest: dict[str, Any], target_tag: str, prev_tag: str, failures: list[str]
) -> None:
    print(f"== 上游删除/重命名文件去向（{prev_tag}..{target_tag}） ==")
    allowlist: dict[str, str] = manifest["upstream_deleted_kept"]
    removed = followed = kept = 0
    raw = git_out("diff", "--name-status", f"{prev_tag}..{target_tag}", "--diff-filter=DR", check=False)
    for line in raw.splitlines():
        if not line.strip():
            continue
        parts = line.split("\t")
        status = parts[0]
        if status.startswith("D") and len(parts) >= 2:
            old = parts[1]
            if exists_at("HEAD", old):
                if old in allowlist:
                    kept += 1
                    print(f"  OK 上游删除、fork 自用并已登记: {old}")
                else:
                    failures.append(f"上游删除文件 {old} 仍存在于 fork HEAD，但未登记 disposition")
            else:
                removed += 1
        elif status.startswith("R") and len(parts) >= 3:
            old, new = parts[1], parts[2]
            if exists_at("HEAD", old):
                if old in allowlist:
                    kept += 1
                    print(f"  OK 上游重命名旧路径由 fork 自用并已登记: {old}（上游新路径 {new}）")
                else:
                    failures.append(f"上游重命名文件旧路径 {old} 仍存在于 fork HEAD，但未登记 disposition")
            elif exists_at("HEAD", new):
                followed += 1
            else:
                failures.append(f"上游重命名文件 {old} → {new} 在 fork 中既无旧路径也无新路径")
    for path, reason in allowlist.items():
        if not isinstance(reason, str) or not reason.strip():
            failures.append(f"upstream_deleted_kept 条目缺少处置说明: {path}")
        if not exists_at("HEAD", path):
            failures.append(f"upstream_deleted_kept 条目已不在 HEAD，需删除或复核: {path}")
        elif exists_at(target_tag, path):
            failures.append(f"upstream_deleted_kept 条目在上游 {target_tag} 仍存在，登记已过期: {path}")
    print(
        f"  OK/汇总 上游删除跟删 {removed}、重命名跟迁 {followed}、fork 自用登记 {kept}；"
        f"清单条目 {len(allowlist)} 个（含上游删除保留）"
    )


def check_fork_only_locale(
    manifest: dict[str, Any], upstream_tag: str, failures: list[str]
) -> None:
    print("== fork-only locale 键来历 ==")
    current = flatten_leaves(json.loads((ROOT / "src/i18n/locales/en.json").read_text()))
    upstream = flatten_leaves(
        json.loads(git_out("show", f"{upstream_tag}:src/i18n/locales/en.json"))
    )
    candidate = current - upstream

    manifest_text = (ROOT / "src/config/forkOnlyLocaleKeys.ts").read_text()
    block_match = re.search(r"new Set\(\[(.*?)\]\)", manifest_text, re.S)
    if not block_match:
        failures.append("src/config/forkOnlyLocaleKeys.ts 中找不到 FORK_ONLY_LOCALE_KEYS new Set([...])")
        return
    listed = set(re.findall(r'"([^"\\]+)"', block_match.group(1)))

    if candidate != listed:
        missing_from_list = sorted(candidate - listed)
        extra_in_list = sorted(listed - candidate)
        failures.append(
            f"fork-only 候选集与 FORK_ONLY_LOCALE_KEYS 不一致：未登记 {missing_from_list[:8]}，"
            f"过期条目 {extra_in_list[:8]}"
        )
    print(f"  {'OK' if candidate == listed else 'FAIL'} en 叶键 − 上游 {upstream_tag} = {len(candidate)}；清单 {len(listed)}")

    dynamic_keys = set(manifest["fork_only_locale_dynamic_keys"])
    literals: set[str] = set()
    dynamic_sources: list[str] = []
    for path in (ROOT / "src").rglob("*"):
        if not path.is_file() or path.suffix not in {".ts", ".tsx", ".js", ".jsx"}:
            continue
        rel = path.relative_to(ROOT).as_posix()
        if rel.startswith("src/i18n/locales/") or rel == "src/config/forkOnlyLocaleKeys.ts":
            continue
        text = path.read_text(errors="ignore")
        if "connectivityTest.${" in text:
            dynamic_sources.append(rel)
        literals.update(re.findall(r'"((?:[^"\\]|\\.)*)"', text))
        literals.update(re.findall(r"'((?:[^'\\]|\\.)*)'", text))
        literals.update(re.findall(r"`([^`$]*)`", text))

    unreferenced = sorted(
        key for key in listed if key not in dynamic_keys and key not in literals
    )
    stale_dynamic = sorted(key for key in dynamic_keys if key not in listed)
    if unreferenced:
        failures.append(f"FORK_ONLY_LOCALE_KEYS 有未在 src 精确引用的键: {unreferenced[:8]}")
    if stale_dynamic:
        failures.append(f"动态 fork-only 键已不在清单中: {stale_dynamic}")
    if dynamic_keys and not dynamic_sources:
        failures.append("找不到 connectivityTest.${...} 动态拼接来源")

    for locale in ["de", "ko", "ru", "tr"]:
        path = ROOT / f"src/i18n/locales/{locale}.json"
        if not path.is_file():
            failures.append(f"缺少 locale 文件: src/i18n/locales/{locale}.json")
            continue
        leaves = flatten_leaves(json.loads(path.read_text()))
        leaked = sorted(candidate & leaves)
        if leaked:
            failures.append(f"{locale}.json 不应包含 fork-only 键: {leaked[:8]}")
    print(
        f"  OK/汇总 源码精确引用 {len(listed) - len(dynamic_keys)} + 动态 {len(dynamic_keys)}"
        f"（动态来源: {', '.join(dynamic_sources) or '无'}）；de/ko/ru/tr 无 fork-only 键"
    )


def check_fork_tests(manifest: dict[str, Any], upstream_tag: str, failures: list[str]) -> None:
    print("== fork 测试文件与关键测试段 ==")
    declared = set(manifest["fork_test_files"])
    head_files = set(git_out("ls-tree", "-r", "--name-only", "HEAD").splitlines())
    upstream_files = set(git_out("ls-tree", "-r", "--name-only", upstream_tag).splitlines())
    actual = {
        path for path in head_files - upstream_files if TEST_PATH_PREDICATE(path)
    }
    for path in sorted(declared - actual):
        if path not in head_files:
            failures.append(f"fork 测试文件缺失: {path}")
        elif path in upstream_files:
            failures.append(f"fork 测试清单条目已存在于上游 {upstream_tag}: {path}")
        else:
            failures.append(f"fork 测试文件已不再符合 fork-only 判定: {path}")
    unregistered = sorted(actual - declared)
    if unregistered:
        failures.append(f"发现未登记的 fork-only 测试文件: {unregistered[:8]}")
    print(f"  {'OK' if not unregistered and not (declared - actual) else 'FAIL'} fork-only 测试文件: {len(actual)} 个（清单 {len(declared)}）")

    segments: dict[str, list[str]] = manifest["fork_test_segments"]
    segment_count = 0
    for path, needles in segments.items():
        file_path = ROOT / path
        if not file_path.is_file():
            failures.append(f"关键 fork 测试段所在文件缺失: {path}")
            continue
        text = file_path.read_text(errors="ignore")
        for needle in needles:
            segment_count += 1
            if needle not in text:
                failures.append(f"关键 fork 测试段缺失: {path} :: {needle}")
    print(f"  OK/汇总 关键 fork 测试段: {segment_count} 个符号（{len(segments)} 个文件）")


def check_conflict_markers(upstream_tag: str, failures: list[str]) -> None:
    print("== 历史冲突标记与 HEAD 树 ==")
    head_markers = git(
        "grep", "-l", "-E", CONFLICT_MARKER_RE, "HEAD", "--", *CODE_MARKER_PATHS, check=False
    )
    if head_markers.returncode == 0 and head_markers.stdout.strip():
        failures.append(
            "HEAD 代码路径仍含冲突标记:\n  " + "\n  ".join(head_markers.stdout.splitlines()[:10])
        )
        print("  FAIL HEAD 树发现冲突标记")
    else:
        print("  OK HEAD 树冲突标记: 0")

    commits = git_out("rev-list", "--no-merges", f"{upstream_tag}..HEAD").splitlines()
    marked: set[str] = set()
    batch_size = 50
    for start in range(0, len(commits), batch_size):
        batch = commits[start : start + batch_size]
        result = git(
            "grep", "-l", "-E", CONFLICT_MARKER_RE, *batch, "--", *CODE_MARKER_PATHS, check=False
        )
        for line in result.stdout.splitlines():
            if ":" in line:
                marked.add(line.split(":", 1)[0])
    print(
        f"  历史冲突标记提交: {len(marked)} / {len(commits)}（已知欠账，不重写历史；"
        "以本行为每轮准确计数）"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="检查跨轮上游同步不变量")
    parser.add_argument("--upstream-tag", help="目标上游 tag；默认由 package.json 版本去 -N 推导")
    parser.add_argument("--previous-upstream-tag", help="上一上游 tag；默认从本地 semver tag 取前一个")
    args = parser.parse_args()

    manifest = json.loads(MANIFEST_PATH.read_text())
    package_version = json.loads((ROOT / "package.json").read_text())["version"]
    base_version = re.sub(r"-\d+$", "", package_version)
    upstream_tag = args.upstream_tag or f"v{base_version}"
    prev_tag = args.previous_upstream_tag or previous_upstream_tag(upstream_tag)

    git("rev-parse", "--verify", f"{upstream_tag}^{{commit}}")
    git("rev-parse", "--verify", f"{prev_tag}^{{commit}}")
    print(
        f"同步不变量检查：target={upstream_tag}（package {package_version}），previous={prev_tag}，HEAD={git_out('rev-parse', '--short', 'HEAD')}"
    )

    failures: list[str] = []
    check_config_invariants(manifest, upstream_tag, failures)
    check_upstream_deleted_files(manifest, upstream_tag, prev_tag, failures)
    check_fork_only_locale(manifest, upstream_tag, failures)
    check_fork_tests(manifest, upstream_tag, failures)
    check_conflict_markers(upstream_tag, failures)

    if failures:
        print(f"\nFAIL: {len(failures)} 项不变量失败")
        for item in failures:
            print(f"  - {item}")
        return 1
    print("\nPASS: 所有跨轮同步不变量通过")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # noqa: BLE001 - CLI 需以非零退出并给出清晰原因
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(2)
