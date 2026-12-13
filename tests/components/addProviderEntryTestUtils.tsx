/**
 * 「添加供应商」进入方式测试的共用工具：真实对话框 + 真实表单，这里只放找元素、取样、
 * 填必填项这类和用例无关的部分。各测试文件自己的 `vi.mock`（JsonEditor、OAuth 分区等
 * 替身）不能挪过来：`vi.mock` 只在写了它的那个文件里生效。
 */
import { QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { expect, vi } from "vitest";
import {
  AddProviderDialog,
  type AddProviderEntry,
} from "@/components/providers/AddProviderDialog";
import type { AppId } from "@/lib/api/types";
import { createTestQueryClient } from "../utils/testQueryClient";

/** 测试里 i18n 的 t() 原样返回键名，所以元素的名字就是文案键 */
export const CUSTOM_BAR = "providerPreset.customBar";
export const SEARCH_LABEL = "providerPreset.searchAriaLabel";

/** 各表单的 API Key 输入框；opencode / OpenClaw / Hermes / ZCode 另外要填供应商标识 */
export const API_KEY_INPUTS = [
  "apiKey",
  "codexApiKey",
  "pi-api-key",
  "kimi-api-key",
  "qoder-api-key",
  "copilot-api-key",
  "workbuddy-api-key",
  "codebuddy-api-key",
];
export const PROVIDER_KEY_INPUTS = [
  "opencode-key",
  "openclaw-key",
  "hermes-key",
  "zcode-key",
];
export const TEST_KEY = "sk-entry-test";
export const TEST_PROVIDER_KEY = "test-provider";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** 等异步状态落定；放在 act 里，免得更新落在 act 之外 */
export const settle = (ms = 60) =>
  act(async () => {
    await sleep(ms);
  });

export function openDialog(appId: AppId, entry?: AddProviderEntry) {
  const onSubmit = vi.fn();
  const onOpenChange = vi.fn();
  const view = render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AddProviderDialog
        open
        appId={appId}
        entry={entry}
        onSubmit={onSubmit}
        onOpenChange={onOpenChange}
      />
    </QueryClientProvider>,
  );
  return { ...view, onSubmit, onOpenChange };
}

const formElement = () => document.getElementById("provider-form");

/** 第 1 步：预设选择页（它的搜索框） */
export const pickerSearch = () => screen.queryByLabelText(SEARCH_LABEL);

/** 第 2 步：表单画出来了（选预设那步表单挂着但藏着） */
export const isFormShown = () => {
  const form = formElement();
  return form !== null && form.closest(".hidden") === null;
};

export async function waitForForm() {
  await screen.findByRole("button", { name: "common.add" });
  await waitFor(() => expect(isFormShown()).toBe(true));
}

export async function waitForPicker() {
  await screen.findByLabelText(SEARCH_LABEL);
  expect(isFormShown()).toBe(false);
}

/** 选择页里的预设行：每行是一个带 aria-label（预设名）和 aria-description 的按钮 */
export function pickerRowLabels(): string[] {
  return screen
    .getAllByRole("button")
    .filter(
      (button) =>
        button.hasAttribute("aria-label") &&
        button.hasAttribute("aria-description"),
    )
    .map((button) => button.getAttribute("aria-label") ?? "");
}

/**
 * 左键直达的过程中，选择页有没有被画出来过（哪怕只有一帧）：盯着 DOM，选择页的
 * 搜索框一出现就记下。
 */
export function watchPicker(): () => boolean {
  let seen = false;
  const observer = new MutationObserver(() => {
    if (pickerSearch()) seen = true;
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    return seen;
  };
}

/** 表单里全部输入控件的值（按出现顺序），用来比对两条路进来的表单 */
export function formValues(): string[] {
  const controls = formElement()?.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >("input, textarea, select");
  return Array.from(controls ?? [], (element) => {
    const type =
      element instanceof HTMLInputElement
        ? element.type
        : element.tagName.toLowerCase();
    const value =
      element instanceof HTMLInputElement &&
      (type === "checkbox" || type === "radio")
        ? String(element.checked)
        : element.value;
    return `${type}|${value}`;
  });
}

/** 等表单的值连续两次取样一致 */
export async function settledFormValues(): Promise<string[]> {
  let previous = formValues();
  for (let round = 0; round < 40; round += 1) {
    await settle();
    const current = formValues();
    if (current.join("\u0000") === previous.join("\u0000")) return current;
    previous = current;
  }
  return previous;
}

export function inputValue(name: string): string {
  const input = formElement()?.querySelector<HTMLInputElement>(
    `input[name="${name}"]`,
  );
  expect(input, `表单里应有 ${name} 输入框`).not.toBeNull();
  return input?.value ?? "";
}

/** 填上还空着的必填项（API Key、供应商标识）；本机推理等已有默认值的不动 */
export async function fillRequiredInputs() {
  for (const id of [...API_KEY_INPUTS, ...PROVIDER_KEY_INPUTS]) {
    const input = document.getElementById(id) as HTMLInputElement | null;
    if (input && input.type !== "hidden" && input.value === "") {
      fireEvent.change(input, {
        target: {
          value: API_KEY_INPUTS.includes(id) ? TEST_KEY : TEST_PROVIDER_KEY,
        },
      });
    }
  }
  await settle();
}

/** 点面板底上的「添加」，返回提交上来的供应商 */
export async function submitForm(
  onSubmit: ReturnType<typeof vi.fn>,
): Promise<Record<string, unknown>> {
  fireEvent.click(screen.getByRole("button", { name: "common.add" }));
  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  return onSubmit.mock.calls[0][0] as Record<string, unknown>;
}

/** 把提交上来的供应商摊平成一段文本，方便查里面有没有某个值 */
export function savedTextOf(payload: Record<string, unknown>): string {
  return JSON.stringify(payload).replace(/\\n/g, "\n");
}

/** 预设数据里的请求地址：顶层 baseUrl / baseURL、配置里第一个 http(s) 地址、TOML 的 base_url */
export function requestUrlOf(preset: Record<string, unknown>): string {
  const found = [
    preset.baseUrl,
    preset.baseURL,
    ...stringLeaves(preset.settingsConfig),
    ...(typeof preset.config === "string"
      ? Array.from(
          preset.config.matchAll(/base_url\s*=\s*"([^"]+)"/g),
          (m) => m[1],
        )
      : []),
  ].find((value) => /^https?:\/\//.test(String(value)));
  expect(found, `预设「${String(preset.name)}」应带请求地址`).toBeDefined();
  return String(found);
}

function stringLeaves(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(stringLeaves);
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(stringLeaves);
  }
  return [];
}

/**
 * 预设里出现过的模型名，取法跟着预设的字段走（各家配置形状不同）：
 * - 键名带 model 的字符串值（`model`、`ANTHROPIC_MODEL`、`upstreamModel` …）；
 * - `models` 下每一项的 id / model / name，`models` 是对象时它的键就是模型 id；
 * - Codex / Grok Build 的 TOML 里 `model = "…"`。
 */
export function modelNamesOf(preset: Record<string, unknown>): string[] {
  const names = new Set<string>();
  const add = (value: unknown) => {
    if (typeof value === "string" && value && !/^https?:\/\//.test(value)) {
      names.add(value);
    }
  };
  const walk = (value: unknown, path: string[] = []) => {
    const key = path[path.length - 1] ?? "";
    const parent = path[path.length - 2] ?? "";
    if (typeof value === "string") {
      if (/model/i.test(key) || /^models?$/i.test(parent)) add(value);
      return;
    }
    if (Array.isArray(value)) {
      // 数组的每一项沿用同一个路径：models[0].id 的上一级仍是 models
      value.forEach((item) => walk(item, path));
      return;
    }
    if (value && typeof value === "object") {
      if (/^models?$/i.test(key)) Object.keys(value).forEach(add);
      Object.entries(value).forEach(([name, item]) =>
        walk(item, [...path, name]),
      );
    }
  };
  walk(preset);
  if (typeof preset.config === "string") {
    add(preset.config.match(/^\s*model\s*=\s*"([^"]+)"/m)?.[1]);
  }
  return [...names];
}
