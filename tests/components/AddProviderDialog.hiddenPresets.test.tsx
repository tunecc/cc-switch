/**
 * 预设条目按上游原始数组的下标编号，再滤掉 `hidden`：隐藏一条不影响后面预设的编号，
 * 隐藏的那条也不显示。目录里现在没有 hidden 预设，这里把各表单目录里的一条标成 hidden
 * 来验证（每张会滤 hidden 的表单取一个应用）。
 */
import { fireEvent, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { claudeDesktopProviderPresets } from "@/config/claudeDesktopProviderPresets";
import { grokBuildProviderPresets } from "@/config/grokBuildProviderPresets";
import { piProviderPresets } from "@/config/piProviderPresets";
import { mcodeProviderPresets } from "@/config/mcodeProviderPresets";
import { kimiProviderPresets } from "@/config/kimiProviderPresets";
import { copilotProviderPresets } from "@/config/copilotProviderPresets";
import { workbuddyProviderPresets } from "@/config/workbuddyProviderPresets";
import { providerPresets } from "@/config/claudeProviderPresets";
import type { AppId } from "@/lib/api/types";
import { providersApi, type ProviderEditorView } from "@/lib/api/providers";
import { server } from "../msw/server";
import {
  fillRequiredInputs,
  inputValue,
  openDialog,
  pickerSearch,
  submitForm,
  waitForForm,
  waitForPicker,
} from "./addProviderEntryTestUtils";

vi.mock("@/components/JsonEditor", () => ({
  default: ({
    id,
    value,
    onChange,
  }: {
    id: string;
    value: string;
    onChange: (value: string) => void;
  }) => (
    <textarea
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));
vi.mock("@/components/providers/forms/CopilotAuthSection", () => ({
  CopilotAuthSection: () => null,
}));
vi.mock("@/components/providers/forms/CodexOAuthSection", () => ({
  CodexOAuthSection: () => null,
}));
vi.mock("@/components/providers/forms/XaiOAuthSection", () => ({
  XaiOAuthSection: () => null,
}));
vi.mock("@/components/providers/forms/hooks", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/providers/forms/hooks")>();
  return {
    ...actual,
    useCopilotAuth: () => ({
      isAuthenticated: false,
      isStatusSuccess: true,
      isStatusError: false,
      accounts: [],
    }),
    useCodexOauth: () => ({
      isAuthenticated: false,
      isStatusSuccess: true,
      isStatusError: false,
      defaultAccountId: null,
      accounts: [],
    }),
    useXaiOauth: () => ({ isAuthenticated: false, accounts: [] }),
  };
});
vi.mock("@/lib/query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/query")>();
  return {
    ...actual,
    useSettingsQuery: () => ({ data: { commonConfigConfirmed: true } }),
  };
});

/** 把目录里叫这个名字的预设标成 hidden（`vi.mock` 的工厂是提升上去的，工具也得跟着提升） */
const hide = vi.hoisted(() => ({
  one: <T extends { name: string }>(presets: readonly T[], name: string): T[] =>
    presets.map((preset) =>
      preset.name === name ? { ...preset, hidden: true } : preset,
    ),
}));
// Grok Build 的目录没有 DeepSeek，藏 PackyCode
vi.mock("@/config/claudeProviderPresets", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/config/claudeProviderPresets")>();
  return {
    ...actual,
    providerPresets: hide.one(actual.providerPresets, "DeepSeek"),
  };
});
vi.mock("@/config/claudeDesktopProviderPresets", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@/config/claudeDesktopProviderPresets")
    >();
  return {
    ...actual,
    claudeDesktopProviderPresets: hide.one(
      actual.claudeDesktopProviderPresets,
      "DeepSeek",
    ),
  };
});
vi.mock("@/config/grokBuildProviderPresets", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/config/grokBuildProviderPresets")>();
  return {
    ...actual,
    grokBuildProviderPresets: hide.one(
      actual.grokBuildProviderPresets,
      "PackyCode",
    ),
  };
});
vi.mock("@/config/piProviderPresets", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/config/piProviderPresets")>();
  return {
    ...actual,
    piProviderPresets: hide.one(actual.piProviderPresets, "DeepSeek"),
  };
});
vi.mock("@/config/mcodeProviderPresets", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/config/mcodeProviderPresets")>();
  return {
    ...actual,
    mcodeProviderPresets: hide.one(actual.mcodeProviderPresets, "DeepSeek"),
  };
});
vi.mock("@/config/kimiProviderPresets", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/config/kimiProviderPresets")>();
  return {
    ...actual,
    kimiProviderPresets: hide.one(actual.kimiProviderPresets, "DeepSeek"),
  };
});
vi.mock("@/config/copilotProviderPresets", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/config/copilotProviderPresets")>();
  return {
    ...actual,
    copilotProviderPresets: hide.one(actual.copilotProviderPresets, "DeepSeek"),
  };
});
vi.mock("@/config/workbuddyProviderPresets", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/config/workbuddyProviderPresets")>();
  return {
    ...actual,
    workbuddyProviderPresets: hide.one(
      actual.workbuddyProviderPresets,
      "DeepSeek",
    ),
  };
});

beforeAll(() => {
  Element.prototype.scrollIntoView ??= vi.fn();
  window.matchMedia ??= vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }) as unknown as typeof window.matchMedia;
});

type CatalogPreset = {
  name: string;
  nameKey?: string;
  category?: string;
  icon?: string;
  hidden?: boolean;
  family?: string;
  requiresOAuth?: boolean;
  providerType?: string;
  endpointCandidates?: string[];
};

type HiddenCase = readonly [
  appId: AppId,
  hiddenName: string,
  catalog: readonly CatalogPreset[],
  /** 选中的那条要带候选地址（Claude 按下标回查目录取地址，要拿它对账） */
  withEndpoints: boolean,
];

/** 每张会滤 hidden 的表单取一个应用，以及藏掉的那条预设 */
const CASES: readonly HiddenCase[] = [
  ["claude", "DeepSeek", providerPresets, true],
  ["claude-desktop", "DeepSeek", claudeDesktopProviderPresets, false],
  // Grok Build 的目录没有 DeepSeek
  ["grokbuild", "PackyCode", grokBuildProviderPresets, false],
  ["pi", "DeepSeek", piProviderPresets, false],
  ["mcode", "DeepSeek", mcodeProviderPresets, false],
  ["kimi", "DeepSeek", kimiProviderPresets, false],
  ["copilot", "DeepSeek", copilotProviderPresets, false],
  ["workbuddy", "DeepSeek", workbuddyProviderPresets, false],
];

/**
 * 被藏的那条，和它后面第一条普通预设（不是多版本的一家、不是登录类、没被隐藏；
 * 需要时还得带候选地址）
 */
function hiddenAndNext(
  catalog: readonly CatalogPreset[],
  hiddenName: string,
  withEndpoints: boolean,
) {
  const index = catalog.findIndex((preset) => preset.name === hiddenName);
  expect(index, `目录里应有「${hiddenName}」`).toBeGreaterThan(-1);
  expect(catalog[index].hidden).toBe(true);
  const next = catalog
    .slice(index + 1)
    .find(
      (preset) =>
        !preset.hidden &&
        !preset.family &&
        !preset.requiresOAuth &&
        !preset.providerType &&
        preset.category !== "official" &&
        (!withEndpoints || (preset.endpointCandidates?.length ?? 0) > 0),
    );
  expect(next, `「${hiddenName}」之后应有一条普通预设`).toBeDefined();
  return { hidden: catalog[index], next: next as CatalogPreset };
}

describe("hidden 预设不显示，编号仍是上游原始数组的下标", () => {
  beforeEach(() => {
    vi.spyOn(providersApi, "getEditorView").mockImplementation(
      async (_appId, settingsConfig) =>
        ({ settings: settingsConfig, inactive: [] }) as ProviderEditorView,
    );
    server.use(
      http.post("http://tauri.local/get_claude_desktop_default_routes", () =>
        HttpResponse.json([]),
      ),
    );
  });

  it.each(CASES)(
    "%s：藏掉「%s」",
    async (appId, hiddenName, catalog, withEndpoints) => {
      const { hidden, next } = hiddenAndNext(
        catalog,
        hiddenName,
        withEndpoints,
      );
      const { onSubmit } = openDialog(appId, "presets");
      await waitForPicker();

      // 隐藏的那条不在选择页里
      expect(pickerSearch()).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: hidden.nameKey ?? hidden.name }),
      ).not.toBeInTheDocument();

      // 它后面那条照常选得中，编号没有因为它被滤掉而错位：名称、分类、图标都是它自己的
      fireEvent.click(
        screen.getByRole("button", { name: next.nameKey ?? next.name }),
      );
      await waitForForm();
      expect(inputValue("name")).toBe(next.nameKey ?? next.name);
      await fillRequiredInputs();
      const payload = await submitForm(onSubmit);
      expect(payload.category).toBe(next.category);
      expect(payload.icon).toBe(next.icon);

      if (withEndpoints) {
        // 添加面板按 presetId 里的下标回查原始目录取候选地址：取到的必须是选中那条的
        const endpoints = Object.keys(
          (payload.meta as { custom_endpoints?: Record<string, unknown> })
            .custom_endpoints ?? {},
        );
        const candidates = next.endpointCandidates ?? [];
        expect(candidates.length).toBeGreaterThan(0);
        expect(endpoints).toEqual(expect.arrayContaining(candidates));
        for (const url of hidden.endpointCandidates ?? []) {
          expect(endpoints).not.toContain(url);
        }
      }
    },
  );
});
