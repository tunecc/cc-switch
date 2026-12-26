#!/usr/bin/env python3
"""Rewrite the body of every fork GitHub Release from CHANGELOG.md.

Usage: backfill-releases.py <repo-root> [--out <dir>] [--expect 54] [--apply]

Without --apply this is a dry-run: it renders the body of every release with
scripts/release-notes.mjs, checks the structure of each body and reports which
releases would change. Nothing is written to GitHub.

With --apply it runs `gh release edit <tag> --notes-file <file>` for each
release whose body differs. That is the only gh call that writes, and no other
field is passed, so names, tags, assets and the prerelease flag are left alone.
Afterwards every release is read back and compared byte for byte with the
rendered body, and names, prerelease flags and asset lists are compared with
the snapshot taken before the rewrite.
"""

import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = "tunecc/cc-switch"
FORK_TAG = re.compile(r"^v\d+\.\d+\.\d+-\d+$")
GATEKEEPER = "macOS 版本为未签名构建（需右键打开绕过 Gatekeeper）。\n"


def gh_api(path):
    out = subprocess.run(
        ["gh", "api", path, "--paginate"],
        check=True,
        capture_output=True,
        text=True,
    ).stdout
    # --paginate concatenates JSON arrays; split them back apart.
    return [item for chunk in re.split(r"(?<=\])\s*(?=\[)", out) if chunk.strip()
            for item in json.loads(chunk)]


def snapshot():
    releases = gh_api(f"repos/{REPO}/releases")
    return {
        r["tag_name"]: {
            "name": r["name"],
            "body": r["body"],
            "draft": r["draft"],
            "prerelease": r["prerelease"],
            "assets": sorted(a["name"] for a in r["assets"]),
        }
        for r in releases
    }


def check_body(tag, body):
    """Return the list of failed structure checks for a rendered body."""
    version = tag[1:]
    sections = [body.count(f"### {name}\n") for name in ("上游更新", "Fork 改动", "下载")]
    checks = {
        "starts with title": body.startswith(f"## CC Switch {tag}\n\n"),
        "one 上游更新, one Fork 改动, one 下载": sections == [1, 1, 1],
        "subsection order": body.find("### 上游更新") < body.find("### Fork 改动") < body.find("### 下载"),
        "one level-2 heading": len(re.findall(r"(?m)^## ", body)) == 1,
        "download names": all(f"`CC-Switch-{tag}-{suffix}`" in body for suffix in
                              ("macOS.dmg", "macOS.zip", "Windows.msi", "Windows-Portable.zip")),
        "ends with unsigned note": body.endswith("\n---\n" + GATEKEEPER),
    }
    return [name for name, ok in checks.items() if not ok]


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("root", type=Path, help="checkout that has CHANGELOG.md and scripts/release-notes.mjs")
    parser.add_argument("--out", type=Path, default=Path(tempfile.gettempdir()) / "cc-switch-release-backfill")
    parser.add_argument("--expect", type=int, default=54, help="abort when the release count differs")
    parser.add_argument("--apply", action="store_true", help="rewrite the bodies on GitHub")
    args = parser.parse_args()

    before = snapshot()
    tags = sorted((t for t in before if FORK_TAG.match(t)), key=version_key)
    skipped = [t for t in before if not FORK_TAG.match(t)]
    problems = [t for t in tags if before[t]["draft"] or before[t]["prerelease"]]
    if len(tags) != args.expect or skipped or problems:
        sys.exit(f"unexpected release set: {len(tags)} fork releases (expected {args.expect}), "
                 f"other tags {skipped}, draft/prerelease {problems}")

    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "before.json").write_text(json.dumps(before, ensure_ascii=False, indent=1), encoding="utf-8")
    failed, changes = {}, []
    for tag in tags:
        rendered = subprocess.run(
            ["node", "scripts/release-notes.mjs", tag],
            cwd=args.root,
            check=True,
            capture_output=True,
            text=True,
        ).stdout
        problems = check_body(tag, rendered)
        if problems:
            failed[tag] = problems
            continue
        (args.out / f"{tag}.md").write_text(rendered, encoding="utf-8")
        if before[tag]["body"].rstrip("\n") != rendered.rstrip("\n"):
            changes.append(tag)

    mode = "apply" if args.apply else "dry-run"
    print(f"{mode}: {len(tags)} releases, {len(changes)} to rewrite, "
          f"{len(tags) - len(changes)} already up to date, bodies in {args.out}")
    if failed:
        for tag, names in failed.items():
            print(f"  STRUCTURE {tag}: {names}")
        sys.exit(f"{len(failed)} rendered bodies failed the structure check; nothing was written")
    if not args.apply:
        print("dry-run only: GitHub was not modified")
        return

    for tag in changes:
        subprocess.run(
            ["gh", "release", "edit", tag, "-R", REPO, "--notes-file", str(args.out / f"{tag}.md")],
            check=True,
        )
        print(f"  rewritten {tag}")

    after = snapshot()
    (args.out / "after.json").write_text(json.dumps(after, ensure_ascii=False, indent=1), encoding="utf-8")
    mismatches = []
    for tag in tags:
        expected = (args.out / f"{tag}.md").read_text(encoding="utf-8")
        old, new = before[tag], after[tag]
        if new["body"].rstrip("\n") != expected.rstrip("\n"):
            mismatches.append(f"{tag}: body read back differs from the rendered body")
        elif new["body"] != expected:
            mismatches.append(f"{tag}: body differs only in trailing newline(s)")
        for field in ("name", "draft", "prerelease", "assets"):
            if old[field] != new[field]:
                mismatches.append(f"{tag}: {field} changed: {old[field]!r} -> {new[field]!r}")
    if mismatches:
        sys.exit("verification failed:\n  " + "\n  ".join(mismatches))
    print(f"verified: {len(tags)} bodies match CHANGELOG.md; names, prerelease flags and assets unchanged")


def version_key(tag):
    return [int(n) for n in re.findall(r"\d+", tag)]


if __name__ == "__main__":
    main()
