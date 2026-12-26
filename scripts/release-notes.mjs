#!/usr/bin/env node
// Renders the GitHub Release body of a fork release from its section in
// CHANGELOG.md. The Release workflow runs it on a sparse checkout right before
// publishing, so it must stay dependency-free: Node builtins only.
//
// Usage:
//   node scripts/release-notes.mjs <tag> [--changelog <path>]
//   node scripts/release-notes.mjs --template <tag>
//
// <tag> is a fork release tag (vX.Y.Z-N); its section is the `## [X.Y.Z-N]`
// heading in CHANGELOG.md. --template prints the body the workflow published
// before it read CHANGELOG.md, for tags that have no section.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function normalizeVersion(input) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-(\d+))?$/.exec(String(input).trim());
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    // null for an upstream version: X.Y.Z-N sorts above X.Y.Z
    fork: match[4] === undefined ? null : Number(match[4]),
  };
}

// Semver order in which X.Y.Z-N is the release that follows X.Y.Z: higher than
// X.Y.Z, lower than the next upstream version.
export function compareVersions(a, b) {
  for (const key of ['major', 'minor', 'patch']) {
    if (a[key] !== b[key]) return a[key] - b[key];
  }
  if (a.fork === b.fork) return 0;
  if (a.fork === null) return -1;
  if (b.fork === null) return 1;
  return a.fork - b.fork;
}

const HEADING = /^## \[([^\]]+)\]([^\n]*)$/gm;

export function parseChangelog(text) {
  const headings = [];
  let match;
  while ((match = HEADING.exec(text)) !== null) {
    headings.push({
      version: match[1],
      // everything after the version on the heading line, e.g. " - 2026-12-26"
      suffix: match[2],
      start: match.index,
      end: HEADING.lastIndex,
    });
  }
  return headings.map((heading, index) => ({
    version: heading.version,
    suffix: heading.suffix,
    body: text.slice(heading.end, headings[index + 1]?.start ?? text.length).trim(),
  }));
}

export function extractForkSection(text, tag) {
  const version = normalizeVersion(tag);
  if (!version || version.fork === null) return null;
  const name = tag.replace(/^v/, '');
  const matches = parseChangelog(text).filter((section) => section.version === name);
  return matches.length === 1 ? matches[0] : null;
}

const header = (tag) => `## CC Switch ${tag}

🌐 **Only Official Website / 唯一官方网站 / 唯一の公式サイト**: [ccswitch.io](https://ccswitch.io)

Claude Code 供应商切换工具

`;

const downloads = (tag) => `### 下载

- **macOS**: \`CC-Switch-${tag}-macOS.dmg\`（推荐）或 \`CC-Switch-${tag}-macOS.zip\`（解压即用）
- **Windows (x86_64)**: \`CC-Switch-${tag}-Windows.msi\`（安装版）或 \`CC-Switch-${tag}-Windows-Portable.zip\`（绿色版）

---
macOS 版本为未签名构建（需右键打开绕过 Gatekeeper）。
`;

export function renderTemplateBody(tag) {
  return header(tag) + downloads(tag);
}

export function renderReleaseBody(tag, sectionBody) {
  return header(tag) + `${sectionBody.trim()}\n\n` + downloads(tag);
}

function usage() {
  process.stderr.write(
    'Usage: node scripts/release-notes.mjs <tag> [--changelog <path>]\n' +
      '       node scripts/release-notes.mjs --template <tag>\n',
  );
  return 2;
}

function main(argv) {
  if (argv[0] === '--template') {
    const tag = argv[1];
    if (!tag || /\s/.test(tag) || argv.length !== 2) return usage();
    process.stdout.write(renderTemplateBody(tag));
    return 0;
  }

  const [tag, flag, value] = argv;
  let changelogPath = 'CHANGELOG.md';
  if (flag === '--changelog') {
    if (!value || argv.length !== 3) return usage();
    changelogPath = value;
  } else if (flag !== undefined) {
    return usage();
  }

  const version = tag === undefined ? null : normalizeVersion(tag);
  if (!version || version.fork === null) {
    process.stderr.write(`release-notes: not a fork release tag: ${tag}\n`);
    return 2;
  }

  let text;
  try {
    text = readFileSync(changelogPath, 'utf8');
  } catch (error) {
    process.stderr.write(`release-notes: cannot read ${changelogPath}: ${error.message}\n`);
    return 1;
  }

  const count = parseChangelog(text).filter(
    (section) => section.version === tag.replace(/^v/, ''),
  ).length;
  if (count !== 1) {
    process.stderr.write(
      count === 0
        ? `release-notes: ${changelogPath} has no section for ${tag}\n`
        : `release-notes: ${changelogPath} has ${count} sections for ${tag}; expected exactly one\n`,
    );
    return 1;
  }
  process.stdout.write(renderReleaseBody(tag, extractForkSection(text, tag).body));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
