export interface ChangelogSection {
  /** Version inside the `## [version]` heading, e.g. `4.0.62-1`. */
  version: string;
  /** Text after the version on the heading line, e.g. ` - 2026-12-26`. */
  suffix: string;
  /** Section text below the heading, without surrounding blank lines. */
  body: string;
}

export interface NormalizedVersion {
  major: number;
  minor: number;
  patch: number;
  /** Fork release number, or null for an upstream version. */
  fork: number | null;
}

export function normalizeVersion(input: string): NormalizedVersion | null;

/** Positive when `a` is newer than `b`, negative when older, 0 when equal. */
export function compareVersions(a: NormalizedVersion, b: NormalizedVersion): number;

export function parseChangelog(text: string): ChangelogSection[];

/** The single `## [X.Y.Z-N]` section for a fork release tag, or null. */
export function extractForkSection(text: string, tag: string): ChangelogSection | null;

/** The Release body: the section text below its heading, with a trailing newline. */
export function renderReleaseBody(sectionBody: string): string;

/** The one-line body published when a tag has no section in CHANGELOG.md. */
export function renderFallbackBody(): string;
