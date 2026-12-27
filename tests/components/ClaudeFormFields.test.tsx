import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ComponentProps, PropsWithChildren } from "react";
import { useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClaudeFormFields } from "@/components/providers/forms/ClaudeFormFields";
import { Form } from "@/components/ui/form";

const copilotApiMock = vi.hoisted(() => ({
  copilotGetModels: vi.fn(),
  copilotGetModelsForAccount: vi.fn(),
}));

const modelFetchApiMock = vi.hoisted(() => ({
  fetchCodexOauthModels: vi.fn(),
  fetchModelsForConfig: vi.fn(),
  modelFetchRequestHeaders: vi.fn(),
  showFetchModelsError: vi.fn(),
}));

const toastMock = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
}));

vi.mock("@/lib/toast", () => ({ toast: toastMock }));

vi.mock("@/lib/api/copilot", () => ({
  copilotGetModels: copilotApiMock.copilotGetModels,
  copilotGetModelsForAccount: copilotApiMock.copilotGetModelsForAccount,
}));

vi.mock("@/lib/api/model-fetch", async (importOriginal) => ({
  claudeModelFetchApiFormat: (
    await importOriginal<typeof import("@/lib/api/model-fetch")>()
  ).claudeModelFetchApiFormat,
  fetchCodexOauthModels: modelFetchApiMock.fetchCodexOauthModels,
  fetchModelsForConfig: modelFetchApiMock.fetchModelsForConfig,
  modelFetchRequestHeaders: modelFetchApiMock.modelFetchRequestHeaders,
  showFetchModelsError: modelFetchApiMock.showFetchModelsError,
}));

vi.mock("@/components/providers/forms/CopilotAuthSection", () => ({
  CopilotAuthSection: () => <div data-testid="copilot-auth-section" />,
}));

vi.mock("@/components/providers/forms/CodexOAuthSection", () => ({
  CodexOAuthSection: () => <div data-testid="codex-oauth-section" />,
}));

type ClaudeFormFieldsProps = ComponentProps<typeof ClaudeFormFields>;

const FormShell = ({ children }: PropsWithChildren) => {
  const form = useForm();

  return <Form {...form}>{children}</Form>;
};

const renderCopilotForm = (overrides: Partial<ClaudeFormFieldsProps> = {}) => {
  const props: ClaudeFormFieldsProps = {
    shouldShowApiKey: false,
    apiKey: "",
    onApiKeyChange: vi.fn(),
    category: "official",
    shouldShowApiKeyLink: false,
    websiteUrl: "",
    isCopilotPreset: true,
    usesOAuth: true,
    isCopilotAuthenticated: true,
    selectedGitHubAccountId: "gh-1",
    onGitHubAccountSelect: vi.fn(),
    isCodexOauthPreset: false,
    isCodexOauthAuthenticated: false,
    selectedCodexAccountId: null,
    onCodexAccountSelect: vi.fn(),
    codexFastMode: false,
    onCodexFastModeChange: vi.fn(),
    templateValueEntries: [],
    templateValues: {},
    templatePresetName: "",
    onTemplateValueChange: vi.fn(),
    shouldShowSpeedTest: false,
    baseUrl: "",
    onBaseUrlChange: vi.fn(),
    isEndpointModalOpen: false,
    onEndpointModalToggle: vi.fn(),
    onCustomEndpointsChange: vi.fn(),
    autoSelect: false,
    onAutoSelectChange: vi.fn(),
    showEndpointTools: true,
    shouldShowModelSelector: true,
    claudeModel: "",
    defaultHaikuModel: "",
    defaultHaikuModelName: "",
    defaultSonnetModel: "claude-sonnet",
    defaultSonnetModelName: "Claude Sonnet",
    defaultOpusModel: "",
    defaultOpusModelName: "",
    defaultFableModel: "",
    defaultFableModelName: "",
    subagentModel: "",
    onModelChange: vi.fn(),
    onQuickSetModels: vi.fn(),
    speedTestEndpoints: [],
    apiFormat: "anthropic",
    onApiFormatChange: vi.fn(),
    reasoningEffort: "auto",
    onReasoningEffortChange: vi.fn(),
    apiKeyField: "ANTHROPIC_AUTH_TOKEN",
    onApiKeyFieldChange: vi.fn(),
    isFullUrl: false,
    onFullUrlChange: vi.fn(),
    customUserAgent: "",
    onCustomUserAgentChange: vi.fn(),
    localProxyHeadersOverride: "",
    onLocalProxyHeadersOverrideChange: vi.fn(),
    localProxyBodyOverride: "",
    onLocalProxyBodyOverrideChange: vi.fn(),
    ...overrides,
  };

  const view = render(
    <FormShell>
      <ClaudeFormFields {...props} />
    </FormShell>,
  );

  return { ...view, props };
};

const renderCodexOauthForm = (overrides: Partial<ClaudeFormFieldsProps> = {}) =>
  renderCopilotForm({
    isCopilotPreset: false,
    isCopilotAuthenticated: false,
    selectedGitHubAccountId: null,
    isCodexOauthPreset: true,
    isCodexOauthAuthenticated: true,
    selectedCodexAccountId: "chatgpt-1",
    ...overrides,
  });

describe("ClaudeFormFields", () => {
  beforeEach(() => {
    copilotApiMock.copilotGetModels.mockResolvedValue({
      models: [],
      autoRoutingSupported: false,
    });
    copilotApiMock.copilotGetModelsForAccount.mockResolvedValue({
      models: [],
      autoRoutingSupported: false,
    });
    modelFetchApiMock.fetchCodexOauthModels.mockResolvedValue([]);
    modelFetchApiMock.fetchModelsForConfig.mockResolvedValue([]);
    toastMock.success.mockClear();
    toastMock.error.mockClear();
  });

  it("不会在 Copilot 表单打开时自动获取模型列表", () => {
    renderCopilotForm();

    expect(copilotApiMock.copilotGetModels).not.toHaveBeenCalled();
    expect(copilotApiMock.copilotGetModelsForAccount).not.toHaveBeenCalled();
  });

  it.each(["classic", "stack"] as const)(
    "Copilot %s 布局显示自动协议并禁用无效的手选格式",
    (variant) => {
      renderCopilotForm({ variant, apiFormat: "openai_responses" });
      const control = screen.getByRole("combobox", { name: "上游格式" });
      expect(control).toBeDisabled();
      expect(control).toHaveTextContent("copilot.automaticFormat");
      expect(screen.getByText(/copilot.automaticFormatHint/)).toBeVisible();
    },
  );

  it.each(["classic", "stack"] as const)(
    "%s 布局只在转成 OpenAI 格式时显示思考档位",
    (variant) => {
      const { unmount } = renderCopilotForm({
        variant,
        isCopilotPreset: false,
        apiFormat: "openai_chat",
      });
      expect(screen.getByRole("combobox", { name: "思考档位" })).toBeVisible();
      unmount();

      renderCopilotForm({
        variant,
        isCopilotPreset: false,
        apiFormat: "anthropic",
      });
      expect(screen.queryByRole("combobox", { name: "思考档位" })).toBeNull();
    },
  );

  it("Copilot 卡不显示思考档位", () => {
    renderCopilotForm({ apiFormat: "openai_chat" });
    expect(screen.queryByRole("combobox", { name: "思考档位" })).toBeNull();
  });

  it("点击获取模型列表后才请求当前 Copilot 账号的模型", async () => {
    renderCopilotForm();

    fireEvent.click(
      screen.getByRole("button", {
        name: "providerForm.fetchModels",
      }),
    );

    await waitFor(() => {
      expect(copilotApiMock.copilotGetModelsForAccount).toHaveBeenCalledWith(
        "gh-1",
      );
    });
    expect(copilotApiMock.copilotGetModels).not.toHaveBeenCalled();
  });

  it("不会在 Codex OAuth 表单打开时自动获取模型列表", () => {
    renderCodexOauthForm();

    expect(modelFetchApiMock.fetchCodexOauthModels).not.toHaveBeenCalled();
  });

  it("点击获取模型列表后才请求当前 Codex OAuth 账号的模型", async () => {
    renderCodexOauthForm();

    fireEvent.click(
      screen.getByRole("button", {
        name: "providerForm.fetchModels",
      }),
    );

    await waitFor(() => {
      expect(modelFetchApiMock.fetchCodexOauthModels).toHaveBeenCalledWith(
        "chatgpt-1",
      );
    });
  });

  it("Genesis 使用当前 Key 拉取可用对话模型", async () => {
    Element.prototype.scrollIntoView ??= vi.fn();
    const onModelChange = vi.fn();
    modelFetchApiMock.fetchModelsForConfig.mockResolvedValueOnce([
      { id: "chat-model-a" },
      { id: "chat-model-b" },
    ]);
    renderCopilotForm({
      isCopilotPreset: false,
      usesOAuth: false,
      category: "aggregator",
      shouldShowApiKey: true,
      apiKey: "test-key",
      baseUrl: "https://token.moi.matrixorigin.cn",
      defaultSonnetModel: "",
      defaultSonnetModelName: "",
      onModelChange,
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "providerForm.advancedOptionsToggle",
      }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "providerForm.fetchModels" }),
    );

    await waitFor(() => {
      expect(modelFetchApiMock.fetchModelsForConfig).toHaveBeenCalledWith(
        "https://token.moi.matrixorigin.cn",
        "test-key",
        false,
        "https://token.moi.matrixorigin.cn/v1/models?type=chat",
        "",
        { requestHeaders: undefined },
      );
    });

    // fork：模型选择器在兜底直达区按行渲染，主模型（ANTHROPIC_MODEL）行在前，
    // 上游用例的意图是往 Sonnet 档选模型；按行定位（同文件既有用例的 within 模式）。
    const sonnetRow = screen.getByText("Sonnet").parentElement!;
    fireEvent.click(
      within(sonnetRow).getByRole("button", { name: "Select model" }),
    );
    fireEvent.click(screen.getByText("chat-model-b"));
    expect(onModelChange).toHaveBeenCalledWith(
      "ANTHROPIC_DEFAULT_SONNET_MODEL",
      "chat-model-b",
    );
  });

  it("Gemini Native 拉取模型时用 Google 的 API Key 头", async () => {
    modelFetchApiMock.fetchModelsForConfig.mockResolvedValueOnce([]);
    renderCopilotForm({
      isCopilotPreset: false,
      usesOAuth: false,
      category: "custom",
      shouldShowApiKey: true,
      apiKey: "AIza-test",
      baseUrl: "https://generativelanguage.googleapis.com",
      apiFormat: "gemini_native",
    });

    // 非 Anthropic 格式的高级选项默认展开，直接点获取模型
    fireEvent.click(
      screen.getByRole("button", { name: "providerForm.fetchModels" }),
    );

    await waitFor(() => {
      expect(modelFetchApiMock.fetchModelsForConfig).toHaveBeenCalledWith(
        "https://generativelanguage.googleapis.com",
        "AIza-test",
        false,
        undefined,
        "",
        { apiFormat: "google-generative-ai", requestHeaders: undefined },
      );
    });
  });

  it("一键设置会同时写入 Subagent 模型", () => {
    const onQuickSetModels = vi.fn();
    const onModelChange = vi.fn();
    renderCopilotForm({
      claudeModel: "shared-model[1M]",
      defaultSonnetModel: "",
      defaultSonnetModelName: "",
      onModelChange,
      onQuickSetModels,
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "一键设置",
      }),
    );

    expect(onQuickSetModels).toHaveBeenCalledTimes(1);
    expect(onQuickSetModels).toHaveBeenCalledWith("shared-model[1M]");
    expect(onModelChange).not.toHaveBeenCalled();
  });

  it("Haiku 行也能勾 1M：勾选状态即模型名的 [1M] 后缀", () => {
    const onModelChange = vi.fn();
    renderCopilotForm({
      isCopilotPreset: false,
      usesOAuth: false,
      defaultHaikuModel: "glm-5.3-flash[1M]",
      defaultHaikuModelName: "",
      onModelChange,
    });

    const haikuRow = screen.getByText("Haiku").parentElement!;
    expect(within(haikuRow).getByDisplayValue("glm-5.3-flash")).toBeTruthy();
    const checkbox = within(haikuRow).getByRole("checkbox");
    expect(checkbox).toBeChecked();

    fireEvent.click(checkbox);
    expect(onModelChange).toHaveBeenCalledWith(
      "ANTHROPIC_DEFAULT_HAIKU_MODEL",
      "glm-5.3-flash",
    );
  });

  // #6308: the model display name is free-form text that CJK users type through
  // an IME. #6333 fixed the equivalent Hermes / OpenClaw rows; this editor kept
  // a raw controlled input, so a parent render mid-composition could replace the
  // marked text the platform IME still owns.
  it("keeps model display name composition local until the IME commits", () => {
    const onModelChange = vi.fn();
    const { props, rerender } = renderCopilotForm({ onModelChange });
    const displayNameInput = screen.getByDisplayValue("Claude Sonnet");

    fireEvent.compositionStart(displayNameInput);
    fireEvent.change(displayNameInput, { target: { value: "深度求索 V4" } });

    expect(displayNameInput).toHaveValue("深度求索 V4");
    expect(onModelChange).not.toHaveBeenCalled();

    rerender(
      <FormShell>
        <ClaudeFormFields {...props} />
      </FormShell>,
    );
    expect(displayNameInput).toHaveValue("深度求索 V4");

    fireEvent.compositionEnd(displayNameInput, {
      data: "深度求索 V4",
      target: { value: "深度求索 V4" },
    });

    expect(onModelChange).toHaveBeenCalledTimes(1);
    expect(onModelChange).toHaveBeenCalledWith(
      "ANTHROPIC_DEFAULT_SONNET_MODEL_NAME",
      "深度求索 V4",
    );
  });

  it("兜底模型区块渲染在高级选项之外，无需展开即可编辑", () => {
    const onModelChange = vi.fn();
    renderCopilotForm({
      claudeModel: "fallback-model",
      defaultSonnetModel: "",
      defaultSonnetModelName: "",
      onModelChange,
    });

    // 折叠状态下的高级选项内容不应渲染（Radix Collapsible 关闭时卸载内容）
    expect(screen.queryByText("providerForm.modelMappingLabel")).toBeNull();

    // 兜底模型输入框直接可达（Copilot 分支的输入框无 id，按值定位）
    expect(screen.getByDisplayValue("fallback-model")).toBeInTheDocument();

    // 一键设置、获取模型列表按钮均在折叠区外
    expect(
      screen.getByRole("button", { name: "一键设置" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "providerForm.fetchModels" }),
    ).toBeInTheDocument();
  });

  it("仅兜底模型有值时高级选项不自动展开", () => {
    renderCopilotForm({
      claudeModel: "fallback-model",
      defaultSonnetModel: "",
      defaultSonnetModelName: "",
    });

    // 高级选项处于折叠状态：折叠区内内容未渲染
    expect(screen.queryByText("providerForm.authField")).toBeNull();
  });

  it("角色模型与兜底模型一致（一键设置后的状态）时高级选项不自动展开", () => {
    renderCopilotForm({
      claudeModel: "shared-model[1M]",
      defaultHaikuModel: "shared-model",
      defaultHaikuModelName: "shared-model",
      defaultSonnetModel: "shared-model[1M]",
      defaultSonnetModelName: "shared-model",
      defaultOpusModel: "shared-model[1M]",
      defaultOpusModelName: "shared-model",
      defaultFableModel: "shared-model[1M]",
      defaultFableModelName: "shared-model",
      subagentModel: "shared-model[1M]",
    });

    // 一键设置产出的是均匀映射，不算高级配置：高级选项保持折叠
    expect(
      screen.getByRole("button", { name: /advancedOptionsToggle|高级选项/ }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("任一角色模型与兜底模型不同时高级选项自动展开", () => {
    renderCopilotForm({
      claudeModel: "fallback-model",
      defaultHaikuModel: "fallback-model",
      defaultSonnetModel: "custom-sonnet",
      defaultOpusModel: "fallback-model",
      defaultFableModel: "fallback-model",
      subagentModel: "fallback-model",
    });

    // 存在差异化映射：高级选项自动展开
    expect(
      screen.getByRole("button", { name: /advancedOptionsToggle|高级选项/ }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("一键设置把兜底模型交给统一写入回调，Haiku 保留 1M 标记", () => {
    const onQuickSetModels = vi.fn();
    const onModelChange = vi.fn();
    renderCopilotForm({
      claudeModel: "shared-model[1M]",
      defaultSonnetModel: "",
      defaultSonnetModelName: "",
      onModelChange,
      onQuickSetModels,
    });

    fireEvent.click(screen.getByRole("button", { name: "一键设置" }));

    // 兜底模型优先取值，统一写入包含全部角色、显示名、Subagent 与 Haiku 的 1M 标记
    expect(onQuickSetModels).toHaveBeenCalledTimes(1);
    expect(onQuickSetModels).toHaveBeenCalledWith("shared-model[1M]");
    expect(onModelChange).not.toHaveBeenCalled();
  });

  it("一键设置改用统一写入时只触发一次合并回调", () => {
    const onQuickSetModels = vi.fn();
    const onModelChange = vi.fn();
    renderCopilotForm({
      claudeModel: "",
      defaultSonnetModel: "sonnet-model",
      defaultSonnetModelName: "",
      onModelChange,
      onQuickSetModels,
    });

    fireEvent.click(screen.getByRole("button", { name: "一键设置" }));

    expect(onQuickSetModels).toHaveBeenCalledTimes(1);
    expect(onQuickSetModels).toHaveBeenCalledWith("sonnet-model");
    expect(onModelChange).not.toHaveBeenCalled();
    expect(toastMock.success).toHaveBeenCalledWith(
      "已同步模型设置，包含自动审查模型",
    );
  });

  it("配置写入失败时不显示成功文案", () => {
    const onQuickSetModels = vi.fn(() => false);
    renderCopilotForm({
      defaultSonnetModel: "sonnet-model",
      onQuickSetModels,
    });

    fireEvent.click(screen.getByRole("button", { name: "一键设置" }));

    expect(onQuickSetModels).toHaveBeenCalledWith("sonnet-model");
    expect(toastMock.success).not.toHaveBeenCalled();
  });

  it("一键设置忽略空白值并取后续第一个有效模型", () => {
    const onQuickSetModels = vi.fn();
    renderCopilotForm({
      claudeModel: "   ",
      defaultSonnetModel: "  ",
      defaultOpusModel: "opus-model",
      onQuickSetModels,
    });

    fireEvent.click(screen.getByRole("button", { name: "一键设置" }));

    expect(onQuickSetModels).toHaveBeenCalledWith("opus-model");
  });

  it("Stack 布局下官方类（不显示模型选择器）仍显示高级选项，Copilot 不显示", () => {
    const { unmount } = renderCopilotForm({
      isCopilotPreset: false,
      usesOAuth: false,
      category: "official",
      shouldShowModelSelector: false,
      variant: "stack",
      onStackModelRowsChange: vi.fn(),
    });

    expect(
      screen.getByRole("button", {
        name: "providerForm.advancedOptionsToggle",
      }),
    ).toBeInTheDocument();

    unmount();

    renderCopilotForm({
      isCopilotPreset: true,
      usesOAuth: true,
      category: "official",
      shouldShowModelSelector: false,
      variant: "stack",
      onStackModelRowsChange: vi.fn(),
    });

    expect(
      screen.queryByRole("button", {
        name: "providerForm.advancedOptionsToggle",
      }),
    ).toBeNull();
  });

  it("所有模型值都是空白时一键设置禁用", () => {
    renderCopilotForm({
      claudeModel: "   ",
      defaultSonnetModel: " ",
      defaultOpusModel: "\t",
      defaultFableModel: "",
      defaultHaikuModel: "  ",
      subagentModel: "\n",
    });

    expect(screen.getByRole("button", { name: "一键设置" })).toBeDisabled();
  });

  it("兜底模型勾选 1M 后，表头一键勾选呈半选并写入全部角色", () => {
    const onModelChange = vi.fn();
    renderCopilotForm({
      claudeModel: "fallback-model[1M]",
      defaultSonnetModel: "sonnet-model",
      defaultSonnetModelName: "",
      onModelChange,
    });

    // 兜底模型带 [1M]：输入框值展示剥离后的 base
    expect(screen.getByDisplayValue("fallback-model")).toBeInTheDocument();

    // 表头 1M 一键勾选处于半选状态（仅兜底带标记）
    const toggleAll = screen.getByRole("checkbox", {
      name: "一键全选 1M",
    });
    expect(toggleAll).toHaveProperty("indeterminate", true);

    fireEvent.click(toggleAll);

    // 全选切换：所有支持 1M 的角色与兜底模型都加 [1M]
    expect(onModelChange).toHaveBeenCalledWith(
      "ANTHROPIC_DEFAULT_SONNET_MODEL",
      "sonnet-model[1m]",
    );
    expect(onModelChange).toHaveBeenCalledWith(
      "ANTHROPIC_MODEL",
      "fallback-model[1m]",
    );
    expect(onModelChange).not.toHaveBeenCalledWith(
      "ANTHROPIC_DEFAULT_HAIKU_MODEL",
      expect.stringContaining("[1M]"),
    );
  });

  it.each(["classic", "stack"] as const)(
    "%s 布局 official 非 Copilot 供应商仍显示一次上游格式",
    (variant) => {
      renderCopilotForm({
        variant,
        isCopilotPreset: false,
        usesOAuth: false,
        category: "official",
        apiFormat: "openai_chat",
      });
      expect(
        screen.getAllByRole("combobox", { name: "上游格式" }),
      ).toHaveLength(1);
    },
  );

  it("角色行为空时表头 1M 可按兜底模型状态取消，且空模型不写入", () => {
    const onModelChange = vi.fn();
    renderCopilotForm({
      isCopilotPreset: false,
      usesOAuth: false,
      claudeModel: "fallback-model[1M]",
      defaultSonnetModel: "",
      onModelChange,
    });
    const advancedToggle = screen.getByRole("button", {
      name: /advancedOptionsToggle|高级选项/,
    });
    if (advancedToggle.getAttribute("aria-expanded") === "false") {
      fireEvent.click(advancedToggle);
    }
    const toggleAll = screen.getByRole("checkbox", { name: "一键全选 1M" });
    expect(toggleAll).toBeChecked();
    fireEvent.click(toggleAll);
    expect(onModelChange).toHaveBeenCalledWith(
      "ANTHROPIC_MODEL",
      "fallback-model",
    );
    expect(onModelChange).not.toHaveBeenCalledWith(
      "ANTHROPIC_DEFAULT_SONNET_MODEL",
      expect.anything(),
    );
  });

  it("没有任何非空模型时禁用表头 1M 一键勾选", () => {
    renderCopilotForm({
      isCopilotPreset: false,
      usesOAuth: false,
      defaultSonnetModel: "",
    });
    const advancedToggle = screen.getByRole("button", {
      name: /advancedOptionsToggle|高级选项/,
    });
    if (advancedToggle.getAttribute("aria-expanded") === "false") {
      fireEvent.click(advancedToggle);
    }
    expect(
      screen.getByRole("checkbox", { name: "一键全选 1M" }),
    ).toBeDisabled();
  });
});
