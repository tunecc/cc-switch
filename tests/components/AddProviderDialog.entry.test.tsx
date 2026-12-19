/**
 * 页头「添加供应商」的两种进入方式（fork）：
 * - 左键（`entry="custom"`）：不经过选择页，直接是自定义表单，等于替用户点了「自定义配置」；
 * - 右键（`entry="presets"`）：完整的上游预设选择页，不再按白名单精简。
 *
 * 用真实的对话框 + 真实表单覆盖全部应用。替身（不改变表单行为）：
 * - JsonEditor → textarea：CodeMirror 在 jsdom 下不可靠，它只回显 value；
 * - OAuth 分区 → 空桩，OAuth hooks → 未登录；
 * - `getEditorView` → 原样回显传入的配置（投影结果等于草稿）。
 */
import type { ComponentProps } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AddProviderDialog,
  type AddProviderEntry,
} from "@/components/providers/AddProviderDialog";
import type {
  AnyPreset,
  PresetEntry,
} from "@/components/providers/forms/ProviderPresetSelector";
import {
  groupPresetRows,
  presetRowName,
} from "@/components/providers/forms/presetGroups";
import { APP_IDS } from "@/config/appSpecs";
import { providerPresets } from "@/config/claudeProviderPresets";
import { claudeDesktopProviderPresets } from "@/config/claudeDesktopProviderPresets";
import { codexProviderPresets } from "@/config/codexProviderPresets";
import { geminiProviderPresets } from "@/config/geminiProviderPresets";
import { grokBuildProviderPresets } from "@/config/grokBuildProviderPresets";
import { opencodeProviderPresets } from "@/config/opencodeProviderPresets";
import { openclawProviderPresets } from "@/config/openclawProviderPresets";
import { hermesProviderPresets } from "@/config/hermesProviderPresets";
import { zcodeProviderPresets } from "@/config/zcodeProviderPresets";
import { piProviderPresets } from "@/config/piProviderPresets";
import { ompProviderPresets } from "@/config/ompProviderPresets";
import { mcodeProviderPresets } from "@/config/mcodeProviderPresets";
import { dshProviderPresets } from "@/config/dshProviderPresets";
import { kimiProviderPresets } from "@/config/kimiProviderPresets";
import { qoderProviderPresets } from "@/config/qoderProviderPresets";
import { copilotProviderPresets } from "@/config/copilotProviderPresets";
import { workbuddyProviderPresets } from "@/config/workbuddyProviderPresets";
import { codebuddyProviderPresets } from "@/config/codebuddyProviderPresets";
import type { AppId } from "@/lib/api/types";
import { providersApi, type ProviderEditorView } from "@/lib/api/providers";
import { server } from "../msw/server";
import { createTestQueryClient } from "../utils/testQueryClient";
import {
  CUSTOM_BAR,
  fillRequiredInputs,
  inputValue,
  isFormShown,
  modelNamesOf,
  openDialog,
  pickerRowLabels,
  pickerSearch,
  requestUrlOf,
  savedTextOf,
  settle,
  settledFormValues,
  submitForm,
  waitForForm,
  waitForPicker,
  watchPicker,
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
vi.mock("@/components/providers/forms/AgyOAuthSection", () => ({
  AgyOAuthSection: () => null,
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

/**
 * 选择器交给表单的 onPresetChange 记一笔（把选择器包一层，行为不变）：左键直达时
 * 「自定义配置」必须只应用一次
 */
const presetChanges = vi.hoisted(() => [] as string[]);
vi.mock(
  "@/components/providers/forms/ProviderPresetSelector",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/components/providers/forms/ProviderPresetSelector")
      >();
    const Selector = actual.ProviderPresetSelector;
    return {
      ...actual,
      ProviderPresetSelector: (props: ComponentProps<typeof Selector>) => (
        <Selector
          {...props}
          onPresetChange={(id) => {
            presetChanges.push(id);
            props.onPresetChange(id);
          }}
        />
      ),
    };
  },
);

beforeAll(() => {
  Element.prototype.scrollIntoView ??= vi.fn();
  window.matchMedia ??= vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }) as unknown as typeof window.matchMedia;
});

type CatalogPreset = AnyPreset & {
  name: string;
  nameKey?: string;
  family?: string;
  hidden?: boolean;
};

/** 各应用的预设目录（agy 复用 Gemini 的目录） */
const CATALOGS: Record<AppId, readonly CatalogPreset[]> = {
  claude: providerPresets,
  "claude-desktop": claudeDesktopProviderPresets,
  codex: codexProviderPresets,
  gemini: geminiProviderPresets,
  agy: geminiProviderPresets,
  grokbuild: grokBuildProviderPresets,
  opencode: opencodeProviderPresets,
  openclaw: openclawProviderPresets,
  hermes: hermesProviderPresets,
  zcode: zcodeProviderPresets,
  pi: piProviderPresets,
  omp: ompProviderPresets,
  mcode: mcodeProviderPresets,
  dsh: dshProviderPresets,
  kimi: kimiProviderPresets,
  qoder: qoderProviderPresets,
  copilot: copilotProviderPresets,
  workbuddy: workbuddyProviderPresets,
  codebuddy: codebuddyProviderPresets,
};

/**
 * 删除前的 fork 预设白名单快照（按应用列出原先允许显示的预设名），只用来指认
 * 「此前被隐藏的预设」：目录里名字不在这张表里的，fork 构建下原先都不显示。
 */
const FORMER_ALLOWLIST: Record<AppId, readonly string[]> = {
  claude: [
    "Claude Official",
    "OpenAI API",
    "Ollama",
    "LM Studio",
    "llama.cpp",
    "vLLM",
  ],
  "claude-desktop": [
    "Claude Desktop Official",
    "OpenAI API",
    "Ollama",
    "LM Studio",
    "llama.cpp",
    "vLLM",
  ],
  codex: [
    "OpenAI Official",
    "OpenAI API",
    "Ollama",
    "LM Studio",
    "llama.cpp",
    "vLLM",
  ],
  gemini: ["Google Official"],
  agy: ["Google Official"],
  grokbuild: ["Grok Official"],
  opencode: ["Ollama", "llama.cpp", "vLLM"],
  openclaw: ["LM Studio", "llama.cpp", "vLLM"],
  hermes: ["Ollama", "LM Studio", "llama.cpp", "vLLM"],
  pi: ["Ollama", "LM Studio", "vLLM"],
  omp: ["Ollama", "LM Studio", "vLLM"],
  dsh: ["Ollama", "LM Studio", "vLLM"],
  mcode: [],
  kimi: ["Kimi", "Kimi Global", "Kimi For Coding", "Kimi For Coding Global"],
  copilot: ["Ollama", "LM Studio", "vLLM"],
  workbuddy: ["Ollama", "LM Studio", "vLLM"],
  codebuddy: [],
  zcode: [],
  qoder: [],
};

/** A4 各应用选中的「此前被隐藏」预设；Kimi 按验收原文选本机推理的 Ollama */
const PICKED: Record<AppId, string> = {
  claude: "DeepSeek",
  "claude-desktop": "DeepSeek",
  codex: "DeepSeek",
  gemini: "PackyCode",
  agy: "PackyCode",
  grokbuild: "PackyCode",
  opencode: "DeepSeek",
  openclaw: "DeepSeek",
  hermes: "DeepSeek",
  zcode: "DeepSeek",
  pi: "DeepSeek",
  omp: "DeepSeek",
  mcode: "DeepSeek",
  dsh: "DeepSeek",
  kimi: "Ollama",
  qoder: "DeepSeek",
  copilot: "DeepSeek",
  workbuddy: "DeepSeek",
  codebuddy: "DeepSeek",
};

/** 保存的供应商名称：CodeBuddy 按预设配置里的名称填；有 `nameKey` 的显示翻译 */
function savedNameOf(appId: AppId, preset: CatalogPreset): string {
  if (appId === "codebuddy") return "DeepSeek Flash";
  return preset.nameKey ?? preset.name;
}

/** 选择页一行的名字：有 `nameKey` 的显示翻译，其余显示 `name`（测试里 t 返回键名） */
const rowNameOf = (preset: CatalogPreset) => preset.nameKey ?? preset.name;

/** 目录里的预设按原数组下标编号、滤掉 hidden 之后，在选择页应有的行名 */
function expectedRowLabels(appId: AppId): string[] {
  const entries: PresetEntry[] = CATALOGS[appId]
    .map((preset, index) => ({ id: String(index), preset }))
    .filter((entry) => !entry.preset.hidden);
  return groupPresetRows(entries).map((row) =>
    String(presetRowName(row, (key) => key)),
  );
}

function pickedPreset(appId: AppId): CatalogPreset {
  const preset = CATALOGS[appId].find((item) => item.name === PICKED[appId]);
  expect(preset, `${appId} 的目录里应有预设「${PICKED[appId]}」`).toBeDefined();
  expect(FORMER_ALLOWLIST[appId]).not.toContain(PICKED[appId]);
  return preset as CatalogPreset;
}

function dialogUi(open: boolean, entry: AddProviderEntry | undefined) {
  return (
    <QueryClientProvider client={createTestQueryClient()}>
      <AddProviderDialog
        open={open}
        appId="codex"
        entry={entry}
        onSubmit={vi.fn()}
        onOpenChange={vi.fn()}
      />
    </QueryClientProvider>
  );
}

describe("添加供应商：左键直达自定义、右键进完整预设选择页", () => {
  beforeEach(() => {
    presetChanges.length = 0;
    vi.spyOn(providersApi, "getEditorView").mockImplementation(
      async (_appId, settingsConfig) =>
        ({ settings: settingsConfig, inactive: [] }) as ProviderEditorView,
    );
    server.use(
      http.post("http://tauri.local/get_claude_desktop_default_routes", () =>
        HttpResponse.json([]),
      ),
      http.post("http://tauri.local/get_hermes_live_provider_ids", () =>
        HttpResponse.json([]),
      ),
      http.post("http://tauri.local/get_zcode_live_provider_ids", () =>
        HttpResponse.json([]),
      ),
    );
  });

  // A1 + A5 + A3
  it.each(APP_IDS)(
    "%s：左键直接是自定义表单，和在选择页点「自定义配置」一样；「更换」「返回选择预设」回到完整的选择页",
    async (appId) => {
      const pickerEverShown = watchPicker();
      openDialog(appId, "custom");
      await waitForForm();

      // A1：没有经过选择页，表单直接可见，预设条是「自定义配置」
      const direct = await settledFormValues();
      expect(pickerEverShown()).toBe(false);
      expect(pickerSearch()).not.toBeInTheDocument();
      expect(isFormShown()).toBe(true);
      expect(
        within(
          document.querySelector("[data-preset-selector]") as HTMLElement,
        ).getByText(CUSTOM_BAR),
      ).toBeInTheDocument();

      // A5 + A3：点「更换」回到选择页
      fireEvent.click(
        screen.getByRole("button", { name: "providerPreset.change" }),
      );
      await waitForPicker();
      const afterChange = new Set(pickerRowLabels());
      expect(afterChange.has("providerPreset.custom")).toBe(true);
      // A3：目录里的预设（含此前被白名单隐藏的）都在
      const missing = expectedRowLabels(appId).filter(
        (label) => !afterChange.has(label) && label !== "ModelGo",
      );
      expect(missing, `${appId} 的选择页缺少预设行`).toEqual([]);
      // 此前被白名单隐藏的预设逐个点名（合成一行的多版本预设由上面的行名覆盖）
      for (const preset of CATALOGS[appId]) {
        if (
          preset.name !== "ModelGo" &&
          !FORMER_ALLOWLIST[appId].includes(preset.name) &&
          !preset.family
        ) {
          expect(
            afterChange.has(rowNameOf(preset)),
            `${appId} 此前被隐藏的预设「${preset.name}」应出现在选择页`,
          ).toBe(true);
        }
      }

      // A1：在选择页点「自定义配置」，表单和左键直达时逐项相同
      fireEvent.click(
        screen.getByRole("button", { name: "providerPreset.custom" }),
      );
      await waitForForm();
      expect(await settledFormValues()).toEqual(direct);

      // A5：从表单再回去一次（「返回选择预设」），还是同一份列表
      fireEvent.click(
        screen.getByRole("button", { name: "providerPreset.change" }),
      );
      await waitForPicker();
      const second = pickerRowLabels().sort();
      fireEvent.click(
        screen.getByRole("button", { name: "providerPreset.custom" }),
      );
      await waitForForm();
      fireEvent.click(
        screen.getByRole("button", { name: "providerPreset.backToPick" }),
      );
      await waitForPicker();
      expect(pickerRowLabels().sort()).toEqual(second);
    },
    30_000,
  );

  // A1：左键打开时「自定义配置」只应用一次。步骤由对话框打开时定成 form，不靠选择器和对话框
  // 两个 effect 谁后执行；第一版实现里对话框的 effect 排在后面把步骤改回 pick，靠 React 把两类
  // 更新分批渲染、选择器再点一次才落到表单（应用了两遍）
  it.each(APP_IDS)("%s：左键打开只应用一次「自定义配置」", async (appId) => {
    openDialog(appId, "custom");
    await waitForForm();
    await settle();
    expect(presetChanges).toEqual(["custom"]);
  });

  // A4
  it.each(APP_IDS.map((appId) => [appId, PICKED[appId]] as const))(
    "%s：选择页里选中此前被隐藏的预设「%s」，表单按预设填充并照此保存",
    async (appId) => {
      const preset = pickedPreset(appId);
      const { onSubmit } = openDialog(appId, "presets");
      await waitForPicker();

      // 搜索得到、选得中
      fireEvent.change(pickerSearch() as HTMLElement, {
        target: { value: PICKED[appId] },
      });
      await settle();
      expect(
        screen.queryByText("providerPreset.noResults"),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: rowNameOf(preset) }));
      await waitForForm();

      // 名称、官网按预设填
      expect(inputValue("name")).toBe(savedNameOf(appId, preset));
      expect(inputValue("websiteUrl")).toBe(preset.websiteUrl ?? "");
      const bar = document.querySelector(
        "[data-preset-selector]",
      ) as HTMLElement;
      expect(bar).toHaveTextContent(rowNameOf(preset));
      expect(bar).not.toHaveTextContent(CUSTOM_BAR);

      // 提交，保存的供应商与所选预设一致
      await fillRequiredInputs();
      const payload = await submitForm(onSubmit);
      expect(payload.name).toBe(savedNameOf(appId, preset));
      expect(payload.websiteUrl).toBe(preset.websiteUrl);
      expect(payload.category).toBe(preset.category);
      expect(payload.icon).toBe(preset.icon);
      const saved = savedTextOf(payload);
      const data = preset as unknown as Record<string, unknown>;
      expect(saved).toContain(requestUrlOf(data));
      const models = modelNamesOf(data);
      if (models.length > 0) {
        expect(
          models.some((model) => saved.includes(model)),
          `${appId} 保存的配置里应有预设的模型（${models.join(" / ")}）`,
        ).toBe(true);
      } else {
        // 预设本身不带模型（CodeBuddy）：默认模型由表单按厂商映射给出
        expect(document.getElementById("codebuddy-model-id")).toHaveValue(
          "deepseek-flash",
        );
      }
    },
    30_000,
  );

  it("同一个对话框先左键后右键打开：第二次停在选择页", async () => {
    const { rerender } = render(dialogUi(true, "custom"));
    await waitForForm();
    expect(pickerSearch()).not.toBeInTheDocument();

    rerender(dialogUi(false, "presets"));
    rerender(dialogUi(true, "presets"));
    await waitForPicker();
  });

  it("关掉后再次左键打开：还是直接进自定义表单", async () => {
    const { rerender } = render(dialogUi(true, "custom"));
    await waitForForm();

    // 关了马上又开：自动点选要跟着每一次打开重新触发，不能只在第一次生效；每次打开各应用一次
    const pickerEverShown = watchPicker();
    rerender(dialogUi(false, "custom"));
    rerender(dialogUi(true, "custom"));
    await waitForForm();
    expect(pickerEverShown()).toBe(false);
    expect(pickerSearch()).not.toBeInTheDocument();
    expect(presetChanges).toEqual(["custom", "custom"]);
    expect(
      within(
        document.querySelector("[data-preset-selector]") as HTMLElement,
      ).getByText(CUSTOM_BAR),
    ).toBeInTheDocument();
  });

  it("不传 entry 时停在选择页（原有调用方不受影响）", async () => {
    render(dialogUi(true, undefined));
    await waitForPicker();
  });
});
