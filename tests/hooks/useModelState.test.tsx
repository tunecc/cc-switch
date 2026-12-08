import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  applyQuickSetModelToSettings,
  copilotOneMAvailable,
  hasClaudeOneMMarker,
  pickQuickSetModel,
  setClaudeOneMMarker,
  stripClaudeOneMMarker,
  useModelState,
} from "@/components/providers/forms/hooks/useModelState";

describe("useModelState", () => {
  it("hydrates role models and display names from Claude Code env", () => {
    const settingsConfig = JSON.stringify({
      env: {
        ANTHROPIC_MODEL: "fallback-model",
        ANTHROPIC_SMALL_FAST_MODEL: "legacy-small",
        ANTHROPIC_DEFAULT_SONNET_MODEL: "deepseek-v4-pro",
        ANTHROPIC_DEFAULT_SONNET_MODEL_NAME: "DeepSeek V4 Pro",
        ANTHROPIC_DEFAULT_OPUS_MODEL: "kimi-k2",
        ANTHROPIC_DEFAULT_OPUS_MODEL_NAME: "Kimi K2",
        CLAUDE_CODE_SUBAGENT_MODEL: "subagent-model[1M]",
      },
    });

    const { result } = renderHook(() =>
      useModelState({
        settingsConfig,
        onConfigChange: vi.fn(),
      }),
    );

    expect(result.current.claudeModel).toBe("fallback-model");
    expect(result.current.defaultSonnetModel).toBe("deepseek-v4-pro");
    expect(result.current.defaultSonnetModelName).toBe("DeepSeek V4 Pro");
    expect(result.current.defaultOpusModel).toBe("kimi-k2");
    expect(result.current.defaultOpusModelName).toBe("Kimi K2");
    expect(result.current.defaultHaikuModel).toBe("legacy-small");
    expect(result.current.defaultHaikuModelName).toBe("legacy-small");
    expect(result.current.subagentModel).toBe("subagent-model[1M]");
  });

  it("writes and clears role display-name env fields without changing model mapping", () => {
    let latestConfig = JSON.stringify({
      env: {
        ANTHROPIC_DEFAULT_SONNET_MODEL: "deepseek-v4-pro",
      },
    });
    const onConfigChange = vi.fn((config: string) => {
      latestConfig = config;
    });

    const { result } = renderHook(() =>
      useModelState({
        settingsConfig: latestConfig,
        onConfigChange,
      }),
    );

    act(() => {
      result.current.handleModelChange(
        "ANTHROPIC_DEFAULT_SONNET_MODEL_NAME",
        "DeepSeek V4 Pro",
      );
    });

    let env = JSON.parse(latestConfig).env;
    expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("deepseek-v4-pro");
    expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL_NAME).toBe("DeepSeek V4 Pro");

    act(() => {
      result.current.handleModelChange(
        "ANTHROPIC_DEFAULT_SONNET_MODEL_NAME",
        "",
      );
    });

    env = JSON.parse(latestConfig).env;
    expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("deepseek-v4-pro");
    expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL_NAME).toBeUndefined();
  });

  it("keeps the 1M marker on request models but strips it from fallback display names", () => {
    const settingsConfig = JSON.stringify({
      env: {
        ANTHROPIC_DEFAULT_SONNET_MODEL: "deepseek-v4-pro[1M]",
      },
    });

    const { result } = renderHook(() =>
      useModelState({
        settingsConfig,
        onConfigChange: vi.fn(),
      }),
    );

    expect(result.current.defaultSonnetModel).toBe("deepseek-v4-pro[1M]");
    expect(result.current.defaultSonnetModelName).toBe("deepseek-v4-pro");
  });

  it("writes and clears the Claude Code subagent model env field", () => {
    let latestConfig = JSON.stringify({
      env: {
        ANTHROPIC_MODEL: "fallback-model",
      },
    });
    const onConfigChange = vi.fn((config: string) => {
      latestConfig = config;
    });

    const { result } = renderHook(() =>
      useModelState({
        settingsConfig: latestConfig,
        onConfigChange,
      }),
    );

    act(() => {
      result.current.handleModelChange(
        "CLAUDE_CODE_SUBAGENT_MODEL",
        "subagent-model[1M]",
      );
    });

    let env = JSON.parse(latestConfig).env;
    expect(env.ANTHROPIC_MODEL).toBe("fallback-model");
    expect(env.CLAUDE_CODE_SUBAGENT_MODEL).toBe("subagent-model[1M]");

    act(() => {
      result.current.handleModelChange("CLAUDE_CODE_SUBAGENT_MODEL", "");
    });

    env = JSON.parse(latestConfig).env;
    expect(env.CLAUDE_CODE_SUBAGENT_MODEL).toBeUndefined();
  });

  it("normalizes Claude Code 1M markers for UI toggles", () => {
    expect(hasClaudeOneMMarker("deepseek-v4-pro[1m]")).toBe(true);
    expect(hasClaudeOneMMarker("deepseek-v4-pro [1M]  ")).toBe(true);
    expect(stripClaudeOneMMarker("deepseek-v4-pro [1M]  ")).toBe(
      "deepseek-v4-pro",
    );
    expect(setClaudeOneMMarker("deepseek-v4-pro [1M]", false)).toBe(
      "deepseek-v4-pro",
    );
    expect(setClaudeOneMMarker("deepseek-v4-pro", true)).toBe(
      "deepseek-v4-pro[1m]",
    );
    // 写出用官方文档的小写形式，旧值里的大写标记也归一（#9757）
    expect(setClaudeOneMMarker("deepseek-v4-pro [1M]", true)).toBe(
      "deepseek-v4-pro[1m]",
    );
  });
});

describe("copilotOneMAvailable", () => {
  const models = [
    { id: "claude-fable-5.1" },
    { id: "claude-opus-5.5" },
    { id: "claude-opus-5.5-1m" },
    { id: "gemini-4-carbon", context_window: 1_048_576 },
  ];

  it("allows 1M only when Copilot lists a -1m id or a native 1M context", () => {
    expect(copilotOneMAvailable("claude-fable-5.1[1M]", models)).toBe(false);
    expect(copilotOneMAvailable("claude-fable-5-1", models)).toBe(false);
    expect(copilotOneMAvailable("claude-opus-5-5[1M]", models)).toBe(true);
    expect(copilotOneMAvailable("gemini-4-carbon", models)).toBe(true);
  });

  it("returns undefined before the list is fetched or without a model", () => {
    expect(copilotOneMAvailable("claude-fable-5.1[1M]", [])).toBeUndefined();
    expect(copilotOneMAvailable("  ", models)).toBeUndefined();
  });
});

describe("pickQuickSetModel", () => {
  it("takes the first non-blank value in priority order", () => {
    expect(pickQuickSetModel(["", "  ", "sonnet-model", "opus-model"])).toBe(
      "sonnet-model",
    );
    expect(pickQuickSetModel([undefined, null, "  haiku-model  "])).toBe(
      "haiku-model",
    );
  });

  it("returns empty when every value is blank", () => {
    expect(pickQuickSetModel(["", "   ", null, undefined])).toBe("");
  });
});

describe("applyQuickSetModelToSettings", () => {
  const settings = {
    env: {
      ANTHROPIC_MODEL: "fallback-model",
      ANTHROPIC_SMALL_FAST_MODEL: "legacy-small",
      ANTHROPIC_DEFAULT_SONNET_MODEL: "old-sonnet",
      ANTHROPIC_DEFAULT_SONNET_MODEL_NAME: "Old Sonnet",
      ANTHROPIC_BASE_URL: "https://gateway.example",
      CLAUDE_CODE_AUTO_MODE_SERVER: "1",
      CUSTOM_UNKNOWN_KEY: "keep-me",
    },
    permissions: {
      defaultMode: "bypassPermissions",
      ask: ["Bash(git push:*)"],
      deny: ["Read(.env)"],
    },
    hooks: { Stop: [{ hooks: [{ type: "command", command: "echo done" }] }] },
    mcpServers: { demo: { command: "demo" } },
  };

  it("writes every role, display names, and the review model in one pass", () => {
    const next = applyQuickSetModelToSettings(settings, "shared-model[1M]");
    const env = next.env;

    for (const field of [
      "ANTHROPIC_DEFAULT_SONNET_MODEL",
      "ANTHROPIC_DEFAULT_OPUS_MODEL",
      "ANTHROPIC_DEFAULT_FABLE_MODEL",
      "ANTHROPIC_DEFAULT_HAIKU_MODEL",
      "CLAUDE_CODE_SUBAGENT_MODEL",
    ]) {
      expect(env[field], field).toBe("shared-model[1M]");
    }
    expect(env.CLAUDE_CODE_AUTO_MODE_MODEL).toBe("shared-model[1M]");
    expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL_NAME).toBe("shared-model");
    expect(env.ANTHROPIC_DEFAULT_HAIKU_MODEL_NAME).toBe("shared-model");
    // 现状语义：一键设置不写 ANTHROPIC_MODEL
    expect(env.ANTHROPIC_MODEL).toBe("fallback-model");
    expect(env.ANTHROPIC_SMALL_FAST_MODEL).toBeUndefined();
  });

  it("preserves unrelated env keys, unknown keys, and other top-level config", () => {
    const next = applyQuickSetModelToSettings(settings, "shared-model");
    expect(next.env.ANTHROPIC_BASE_URL).toBe("https://gateway.example");
    expect(next.env.CLAUDE_CODE_AUTO_MODE_SERVER).toBe("1");
    expect(next.env.CUSTOM_UNKNOWN_KEY).toBe("keep-me");
    expect(next.permissions).toEqual({
      defaultMode: "bypassPermissions",
      ask: ["Bash(git push:*)"],
      deny: ["Read(.env)"],
    });
    expect(next.hooks).toEqual(settings.hooks);
    expect(next.mcpServers).toEqual(settings.mcpServers);
    // 入参不被修改
    expect((settings.env as Record<string, any>).ANTHROPIC_MODEL).toBe(
      "fallback-model",
    );
  });

  it("returns a copy without writing when the selection is blank", () => {
    const next = applyQuickSetModelToSettings(settings, "   ");
    expect(next.env.CLAUDE_CODE_AUTO_MODE_MODEL).toBeUndefined();
    expect(next.env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("old-sonnet");
    expect(next).not.toBe(settings);
  });
});

describe("handleQuickSetModels", () => {
  it("triggers a single config update and preserves the latest JSON keys", () => {
    let latestConfig = JSON.stringify({
      env: {
        ANTHROPIC_MODEL: "fallback-model",
        ANTHROPIC_SMALL_FAST_MODEL: "legacy-small",
      },
      permissions: { defaultMode: "bypassPermissions" },
    });
    const onConfigChange = vi.fn((config: string) => {
      latestConfig = config;
    });
    // 模拟其他表单刚写入、还没进入 hook 快照的键
    const getSettingsConfig = () =>
      JSON.stringify({
        env: {
          ANTHROPIC_MODEL: "fallback-model",
          CLAUDE_CODE_AUTO_MODE_MODEL: "old-review",
          JUST_WRITTEN_BY_JSON_EDITOR: "keep-me",
        },
        permissions: { defaultMode: "bypassPermissions" },
      });

    const { result } = renderHook(() =>
      useModelState({
        settingsConfig: latestConfig,
        onConfigChange,
        getSettingsConfig,
      }),
    );

    act(() => {
      result.current.handleQuickSetModels("shared-model[1M]");
    });

    expect(onConfigChange).toHaveBeenCalledTimes(1);
    const env = JSON.parse(latestConfig).env;
    expect(env.CLAUDE_CODE_AUTO_MODE_MODEL).toBe("shared-model[1M]");
    expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("shared-model[1M]");
    expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL_NAME).toBe("shared-model");
    expect(env.JUST_WRITTEN_BY_JSON_EDITOR).toBe("keep-me");
    expect(env.ANTHROPIC_SMALL_FAST_MODEL).toBeUndefined();
    expect(JSON.parse(latestConfig).permissions).toEqual({
      defaultMode: "bypassPermissions",
    });

    expect(result.current.defaultSonnetModel).toBe("shared-model[1M]");
    expect(result.current.defaultSonnetModelName).toBe("shared-model");
    expect(result.current.defaultHaikuModel).toBe("shared-model[1M]");
    expect(result.current.subagentModel).toBe("shared-model[1M]");
  });

  it("ignores a blank selection without touching the config", () => {
    const onConfigChange = vi.fn();
    const { result } = renderHook(() =>
      useModelState({
        settingsConfig: JSON.stringify({
          env: { ANTHROPIC_MODEL: "fallback" },
        }),
        onConfigChange,
      }),
    );

    let applied: boolean | undefined;
    act(() => {
      applied = result.current.handleQuickSetModels("   ");
    });

    expect(applied).toBe(false);
    expect(onConfigChange).not.toHaveBeenCalled();
  });

  it("reports failure when the current JSON cannot be parsed", () => {
    const onConfigChange = vi.fn();
    const { result } = renderHook(() =>
      useModelState({
        settingsConfig: "{not-json",
        onConfigChange,
      }),
    );

    let applied: boolean | undefined;
    act(() => {
      applied = result.current.handleQuickSetModels("shared-model");
    });

    expect(applied).toBe(false);
    expect(onConfigChange).not.toHaveBeenCalled();
  });

  it("changing a single role does not touch an existing review model", () => {
    let latestConfig = JSON.stringify({
      env: {
        ANTHROPIC_DEFAULT_SONNET_MODEL: "old-sonnet",
        CLAUDE_CODE_AUTO_MODE_MODEL: "existing-review",
      },
    });
    const onConfigChange = vi.fn((config: string) => {
      latestConfig = config;
    });
    const { result } = renderHook(() =>
      useModelState({ settingsConfig: latestConfig, onConfigChange }),
    );

    act(() => {
      result.current.handleModelChange(
        "ANTHROPIC_DEFAULT_SONNET_MODEL",
        "new-sonnet",
      );
    });

    const env = JSON.parse(latestConfig).env;
    expect(env.ANTHROPIC_DEFAULT_SONNET_MODEL).toBe("new-sonnet");
    expect(env.CLAUDE_CODE_AUTO_MODE_MODEL).toBe("existing-review");
  });
});
