import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  compareVersions,
  extractForkSection,
  normalizeVersion,
  parseChangelog,
  renderReleaseBody,
  renderTemplateBody,
} from "../../scripts/release-notes.mjs";

interface Step {
  id?: string;
  name: string;
  uses?: string;
  run?: string;
  env?: Record<string, string>;
  with: Record<string, string | boolean>;
}

const root = path.resolve(__dirname, "../..");
const script = path.join(root, "scripts/release-notes.mjs");
const changelogPath = path.join(root, "CHANGELOG.md");
const changelog = readFileSync(changelogPath, "utf8");
const currentVersion: string = JSON.parse(
  readFileSync(path.join(root, "package.json"), "utf8"),
).version;

// The body the Release workflow published before it read CHANGELOG.md;
// `--template` must keep producing it byte for byte.
const LEGACY_BODY = `## CC Switch v4.0.62-1

🌐 **Only Official Website / 唯一官方网站 / 唯一の公式サイト**: [ccswitch.io](https://ccswitch.io)

Claude Code 供应商切换工具

### 下载

- **macOS**: \`CC-Switch-v4.0.62-1-macOS.dmg\`（推荐）或 \`CC-Switch-v4.0.62-1-macOS.zip\`（解压即用）
- **Windows (x86_64)**: \`CC-Switch-v4.0.62-1-Windows.msi\`（安装版）或 \`CC-Switch-v4.0.62-1-Windows-Portable.zip\`（绿色版）

---
macOS 版本为未签名构建（需右键打开绕过 Gatekeeper）。
`;

// 3.9.0-1/2/3 predate the fork's GitHub release history. They sit below
// upstream 3.9.0, which is the one place the "newest first" order is broken,
// and are kept exactly where they are.
const LEGACY_FORK_SECTIONS = ["3.9.0-1", "3.9.0-2", "3.9.0-3"];

// Every fork release published on GitHub so far, oldest first. When cutting a
// release, add the version that stops being current.
const PUBLISHED_RELEASES = [
  "3.20.0-1",
  "3.20.1-1",
  "3.20.2-1",
  "3.20.3-1",
  "3.20.3-2",
  "3.20.4-1",
  "3.20.4-2",
  "4.0.1-1",
  "4.0.2-1",
  "4.0.3-1",
  "4.0.3-2",
  "4.0.4-1",
  "4.0.5-1",
  "4.0.5-2",
  "4.0.6-1",
  "4.0.7-1",
  "4.0.8-1",
  "4.0.9-1",
  "4.0.10-1",
  "4.0.12-1",
  "4.0.15-1",
  "4.0.16-1",
  "4.0.17-1",
  "4.0.18-1",
  "4.0.19-1",
  "4.0.20-1",
  "4.0.21-1",
  "4.0.22-1",
  "4.0.24-2",
  "4.0.25-1",
  "4.0.28-1",
  "4.0.28-2",
  "4.0.31-1",
  "4.0.32-1",
  "4.0.35-1",
  "4.0.38-1",
  "4.0.40-1",
  "4.0.43-1",
  "4.0.45-1",
  "4.0.45-3",
  "4.0.47-1",
  "4.0.49-2",
  "4.0.50-1",
  "4.0.50-2",
  "4.0.51-1",
  "4.0.52-1",
  "4.0.53-1",
  "4.0.53-2",
  "4.0.54-1",
  "4.0.58-1",
  "4.0.58-2",
  "4.0.59-1",
  "4.0.60-1",
  "4.0.62-1",
];

function isForkVersion(version: string) {
  const parsed = normalizeVersion(version);
  return parsed !== null && parsed.fork !== null;
}

function versions() {
  return parseChangelog(changelog).map((section) => section.version);
}

function runScript(args: string[], env: Record<string, string> = {}) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    env: { ...process.env, ...env },
    encoding: "utf8",
  });
  expect(result.error).toBeUndefined();
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

describe("CHANGELOG fork sections", () => {
  it("are dated once each and split into the two Chinese subsections", () => {
    const seen = new Set<string>();
    for (const section of parseChangelog(changelog)) {
      if (
        !isForkVersion(section.version) ||
        LEGACY_FORK_SECTIONS.includes(section.version)
      ) {
        continue;
      }
      expect(seen.has(section.version), section.version).toBe(false);
      seen.add(section.version);
      expect(section.suffix, section.version).toMatch(/^ - \d{4}-\d{2}-\d{2}$/);
      const headings = section.body
        .split("\n")
        .filter((line) => line.startsWith("#"));
      expect(headings, section.version).toEqual([
        "### 上游更新",
        "### Fork 改动",
      ]);
      expect(section.body, section.version).toMatch(/[\u4e00-\u9fff]/);
      expect(section.body, section.version).not.toMatch(
        /\*\*(Upstream [Ss]ync|Fork preservation)\*\*/,
      );
    }
  });

  it("list versions newest first", () => {
    const ordered = versions().filter(
      (version) => !LEGACY_FORK_SECTIONS.includes(version),
    );
    for (const version of ordered) {
      expect(normalizeVersion(version), version).not.toBeNull();
    }
    for (let index = 1; index < ordered.length; index += 1) {
      const [previous, current] = [
        normalizeVersion(ordered[index - 1])!,
        normalizeVersion(ordered[index])!,
      ];
      expect(
        compareVersions(previous, current),
        `${ordered[index - 1]} -> ${ordered[index]}`,
      ).toBeGreaterThan(0);
    }

    const all = versions();
    const legacyStart = all.indexOf("3.9.0-3");
    expect(legacyStart).toBeGreaterThan(0);
    expect(all.slice(legacyStart - 1, legacyStart + 4)).toEqual([
      "3.9.0",
      "3.9.0-3",
      "3.9.0-2",
      "3.9.0-1",
      "3.8.0",
    ]);
  });

  it("sit directly above the upstream version they are based on", () => {
    const all = versions();
    for (const [index, version] of all.entries()) {
      const parsed = normalizeVersion(version)!;
      if (parsed.fork === null || LEGACY_FORK_SECTIONS.includes(version)) {
        continue;
      }
      const base = `${parsed.major}.${parsed.minor}.${parsed.patch}`;
      // Below it: the same base's lower fork numbers (gaps are allowed, a
      // number without a GitHub release is folded into the next one), then
      // the upstream section.
      let next = index + 1;
      let below = normalizeVersion(all[next]);
      while (
        below !== null &&
        below.fork !== null &&
        below.fork < parsed.fork &&
        `${below.major}.${below.minor}.${below.patch}` === base
      ) {
        below = normalizeVersion(all[++next]);
      }
      expect(all[next], `${version} should sit above ${base}`).toBe(base);
    }
  });

  it("cover every published fork release exactly once, and nothing else", () => {
    expect(new Set(PUBLISHED_RELEASES).size).toBe(PUBLISHED_RELEASES.length);
    const sections = versions().filter(
      (version) =>
        isForkVersion(version) && !LEGACY_FORK_SECTIONS.includes(version),
    );
    expect(
      PUBLISHED_RELEASES.filter((version) => !sections.includes(version)),
      "published releases without a section",
    ).toEqual([]);
    expect(
      sections.filter(
        (version) =>
          !PUBLISHED_RELEASES.includes(version) && version !== currentVersion,
      ),
      "sections for versions that were never published",
    ).toEqual([]);
  });

  it("cover the current package.json version", () => {
    expect(isForkVersion(currentVersion), currentVersion).toBe(true);
    expect(
      extractForkSection(changelog, currentVersion),
      `CHANGELOG.md has no section for the current version ${currentVersion}`,
    ).not.toBeNull();
  });
});

describe("release-notes script", () => {
  const sample = [
    "# Changelog",
    "",
    "## [4.0.63] - 2027-01-15",
    "",
    "### Added",
    "",
    "- upstream",
    "",
    "## [4.0.62-1] - 2026-12-26",
    "",
    "### 上游更新",
    "",
    "- a",
    "",
    "### Fork 改动",
    "",
    "- b",
    "",
    "## [4.0.62] - 2026-12-25",
    "",
    "### Fixed",
    "",
    "- c",
    "",
  ].join("\n");

  it("renders the Release body of every fork section", () => {
    for (const version of versions()) {
      if (!isForkVersion(version)) continue;
      const section = extractForkSection(changelog, `v${version}`)!;
      const body = renderReleaseBody(`v${version}`, section.body);
      expect(body.startsWith(`## CC Switch v${version}\n\n`), version).toBe(
        true,
      );
      expect(body, version).toContain(`\n${section.body}\n`);
      expect(body, version).toContain(
        `\`CC-Switch-v${version}-macOS.dmg\`（推荐）或 \`CC-Switch-v${version}-macOS.zip\`（解压即用）`,
      );
      expect(
        body.endsWith(
          "\n---\nmacOS 版本为未签名构建（需右键打开绕过 Gatekeeper）。\n",
        ),
      ).toBe(true);
    }
  });

  it("extracts only the requested section", () => {
    expect(parseChangelog(sample).map((section) => section.suffix)).toEqual([
      " - 2027-01-15",
      " - 2026-12-26",
      " - 2026-12-25",
    ]);
    expect(extractForkSection(sample, "v4.0.62-1")?.body).toBe(
      "### 上游更新\n\n- a\n\n### Fork 改动\n\n- b",
    );
  });

  it("fails when the section is missing or the tag is not a fork release", () => {
    expect(extractForkSection(sample, "v9.9.9-1")).toBeNull();
    expect(extractForkSection(sample, "4.0.62")).toBeNull();
    expect(
      extractForkSection(
        `${sample}## [4.0.62-1] - 2027-01-01\n\n- duplicate\n`,
        "v4.0.62-1",
      ),
    ).toBeNull();

    const missing = runScript(["v9.9.9-1"]);
    expect(missing.status).toBe(1);
    expect(missing.stdout).toBe("");
    expect(missing.stderr).toContain("v9.9.9-1");
    const upstream = runScript(["v4.0.62"]);
    expect(upstream.status).toBe(2);
    expect(upstream.stdout).toBe("");

    const dir = mkdtempSync(path.join(tmpdir(), "cc-switch-release-notes-"));
    try {
      const file = path.join(dir, "CHANGELOG.md");
      writeFileSync(file, sample);
      const hit = runScript(["v4.0.62-1", "--changelog", file]);
      expect(hit.status).toBe(0);
      expect(hit.stdout).toBe(
        renderReleaseBody(
          "v4.0.62-1",
          "### 上游更新\n\n- a\n\n### Fork 改动\n\n- b",
        ),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("keeps the template byte-identical to the previous workflow body", () => {
    expect(renderTemplateBody("v4.0.62-1")).toBe(LEGACY_BODY);
    expect(runScript(["--template", "v4.0.62-1"]).stdout).toBe(LEGACY_BODY);
  });

  it("orders X.Y.Z-N above X.Y.Z and below the next upstream version", () => {
    expect(normalizeVersion("v4.0.62-1")).toEqual({
      major: 4,
      minor: 0,
      patch: 62,
      fork: 1,
    });
    expect(normalizeVersion("4.0.62")).toEqual({
      major: 4,
      minor: 0,
      patch: 62,
      fork: null,
    });
    expect(normalizeVersion("v4.0.62-beta")).toBeNull();

    const ladder = ["4.0.62", "4.0.62-1", "4.0.62-9", "4.0.63", "4.1.0-2"];
    for (let index = 1; index < ladder.length; index += 1) {
      expect(
        compareVersions(
          normalizeVersion(ladder[index - 1])!,
          normalizeVersion(ladder[index])!,
        ),
        `${ladder[index - 1]} < ${ladder[index]}`,
      ).toBeLessThan(0);
    }
    expect(
      compareVersions(
        normalizeVersion("4.0.62-1")!,
        normalizeVersion("4.0.62-1")!,
      ),
    ).toBe(0);
  });
});

describe("Release workflow", () => {
  const workflow = parse(
    readFileSync(path.join(root, ".github/workflows/release.yml"), "utf8"),
  ) as {
    jobs: {
      "publish-release": { needs: string; steps: Step[] };
    };
  };
  const job = workflow.jobs["publish-release"];
  const notesStep = job.steps.find((step) => step.id === "release-notes")!;
  const notesIndex = job.steps.indexOf(notesStep);
  const uploadStep = job.steps.find((step) =>
    step.uses?.startsWith("softprops/action-gh-release@"),
  )!;

  function runStep(env: Record<string, string>) {
    const result = spawnSync("bash", ["-e", "-c", notesStep.run!], {
      cwd: root,
      env: { ...process.env, ...env },
      encoding: "utf8",
    });
    expect(result.error).toBeUndefined();
    return {
      status: result.status,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  it("publishes the body rendered from CHANGELOG.md", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "cc-switch-release-body-"));
    try {
      const out = path.join(dir, "release-body.md");
      const hit = runStep({
        RELEASE_TAG: `v${currentVersion}`,
        RELEASE_BODY_PATH: out,
      });
      expect(hit.status).toBe(0);
      expect(hit.stderr).not.toContain("::warning::");
      expect(readFileSync(out, "utf8")).toBe(
        renderReleaseBody(
          `v${currentVersion}`,
          extractForkSection(changelog, currentVersion)!.body,
        ),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("falls back to the template, with a warning, when the section is missing", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "cc-switch-release-body-"));
    try {
      const out = path.join(dir, "release-body.md");
      const miss = runStep({ RELEASE_TAG: "v9.9.9-1", RELEASE_BODY_PATH: out });
      expect(miss.status).toBe(0);
      // Workflow commands are read from stdout.
      expect(miss.stdout).toContain("::warning::");
      expect(miss.stdout).toContain("v9.9.9-1");
      expect(readFileSync(out, "utf8")).toBe(renderTemplateBody("v9.9.9-1"));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("checks out the changelog and the script before rendering", () => {
    const setupNode = job.steps.findIndex((step) =>
      step.uses?.startsWith("actions/setup-node@"),
    );
    const checkout = job.steps.findIndex((step) =>
      step.uses?.startsWith("actions/checkout@"),
    );
    expect(setupNode).toBeGreaterThanOrEqual(0);
    expect(checkout).toBeGreaterThanOrEqual(0);
    expect(Math.max(setupNode, checkout)).toBeLessThan(notesIndex);

    const sparse = String(job.steps[checkout].with["sparse-checkout"])
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    expect(sparse).toEqual(["CHANGELOG.md", "scripts/release-notes.mjs"]);
    expect(job.steps[checkout].with["sparse-checkout-cone-mode"]).toBe(false);
  });

  it("keeps the release name, assets and stable flag", () => {
    expect(job.needs).toBe("release");
    expect(uploadStep.with).toMatchObject({
      tag_name: "${{ github.ref_name }}",
      name: "CC Switch ${{ github.ref_name }}",
      prerelease: false,
      files: "release-assets/*",
      body_path: "release-body.md",
    });
    expect(uploadStep.with).not.toHaveProperty("body");
    expect(notesIndex).toBeLessThan(job.steps.indexOf(uploadStep));
  });
});
