import { useState, useCallback, useEffect, useRef } from "react";
import { deepClone } from "@/utils/deepClone";

interface UseModelStateProps {
  settingsConfig: string;
  onConfigChange: (config: string) => void;
  /**
   * 现读当前配置。latestConfigRef 只在渲染期从 settingsConfig 快照赋值，可能
   * 早于别处（如 JSON 编辑器）的写入。改模型时若基于它重建整份 JSON 会把那些
   * 改动覆盖回去。
   */
  getSettingsConfig?: () => string;
}

export type ClaudeModelEnvField =
  | "ANTHROPIC_MODEL"
  | "ANTHROPIC_DEFAULT_HAIKU_MODEL"
  | "ANTHROPIC_DEFAULT_HAIKU_MODEL_NAME"
  | "ANTHROPIC_DEFAULT_SONNET_MODEL"
  | "ANTHROPIC_DEFAULT_SONNET_MODEL_NAME"
  | "ANTHROPIC_DEFAULT_OPUS_MODEL"
  | "ANTHROPIC_DEFAULT_OPUS_MODEL_NAME"
  | "ANTHROPIC_DEFAULT_FABLE_MODEL"
  | "ANTHROPIC_DEFAULT_FABLE_MODEL_NAME"
  | "CLAUDE_CODE_SUBAGENT_MODEL"
  | "CLAUDE_CODE_AUTO_MODE_MODEL";

/** Claude Code auto 模式客户端分类器使用的模型（2.1.302+）。 */
export const CLAUDE_AUTO_MODE_MODEL_FIELD = "CLAUDE_CODE_AUTO_MODE_MODEL";

// 「一键设置」写入的角色模型字段：不含 ANTHROPIC_MODEL（保持现状语义），
// Haiku 也照常接收被选中的原值（上游 v4.0.13 起 Haiku 可声明 1M）。
const CLAUDE_QUICK_SET_MODEL_FIELDS = [
  "ANTHROPIC_DEFAULT_SONNET_MODEL",
  "ANTHROPIC_DEFAULT_OPUS_MODEL",
  "ANTHROPIC_DEFAULT_FABLE_MODEL",
  "ANTHROPIC_DEFAULT_HAIKU_MODEL",
  "CLAUDE_CODE_SUBAGENT_MODEL",
] as const;

const CLAUDE_QUICK_SET_DISPLAY_NAME_FIELDS = [
  "ANTHROPIC_DEFAULT_SONNET_MODEL_NAME",
  "ANTHROPIC_DEFAULT_OPUS_MODEL_NAME",
  "ANTHROPIC_DEFAULT_FABLE_MODEL_NAME",
  "ANTHROPIC_DEFAULT_HAIKU_MODEL_NAME",
] as const;

export const CLAUDE_ONE_M_MARKER = "[1m]";

const isPlainObject = (value: unknown): value is Record<string, any> =>
  Object.prototype.toString.call(value) === "[object Object]";

export function hasClaudeOneMMarker(model: string): boolean {
  return model.trimEnd().toLowerCase().endsWith("[1m]");
}

export function stripClaudeOneMMarker(model: string): string {
  const trimmedEnd = model.trimEnd();
  if (!trimmedEnd.toLowerCase().endsWith("[1m]")) return model;
  return trimmedEnd.slice(0, -CLAUDE_ONE_M_MARKER.length).trimEnd();
}

export function setClaudeOneMMarker(model: string, enabled: boolean): string {
  const base = stripClaudeOneMMarker(model).trim();
  if (!base) return "";
  return enabled ? `${base}${CLAUDE_ONE_M_MARKER}` : base;
}

/**
 * 按「一键设置」的优先级取第一个非空白模型值。
 *
 * 调用方按 ANTHROPIC_MODEL → Sonnet → Opus → Fable → Haiku → Subagent 传入；
 * 全空白时返回空串，按钮应保持禁用，不写入空模型。
 */
export function pickQuickSetModel(
  values: readonly (string | null | undefined)[],
): string {
  for (const raw of values) {
    const value = typeof raw === "string" ? raw.trim() : "";
    if (value) return value;
  }
  return "";
}

/**
 * 「一键设置」的单次合并写入：全部角色模型、显示名、auto 审查模型与旧键清理
 * 在一次深拷贝里完成，避免连续回调互相覆盖或重复触发配置更新。
 *
 * 行为对齐现有按钮：角色模型写选中原值（含 [1M]），显示名写剥离 [1M] 后的
 * base，Haiku 与其他角色一致；`ANTHROPIC_MODEL` 不在写入范围。
 */
export function applyQuickSetModelToSettings(
  settingsConfig: unknown,
  model: string,
): Record<string, any> {
  const selected = typeof model === "string" ? model.trim() : "";
  const next: Record<string, any> = isPlainObject(settingsConfig)
    ? deepClone(settingsConfig)
    : {};
  if (!selected) return next;
  if (!isPlainObject(next.env)) next.env = {};
  const env = next.env;
  const displayName = stripClaudeOneMMarker(selected).trim();
  for (const field of CLAUDE_QUICK_SET_MODEL_FIELDS) {
    env[field] = selected;
  }
  for (const field of CLAUDE_QUICK_SET_DISPLAY_NAME_FIELDS) {
    env[field] = displayName;
  }
  env[CLAUDE_AUTO_MODE_MODEL_FIELD] = selected;
  // 与单字段写入保持一致：旧版回填的小模型键不再保留。
  delete env["ANTHROPIC_SMALL_FAST_MODEL"];
  return next;
}

/** Copilot 报的上下文到这个数才算原生 1M（与代理测试里的 1_000_000 / 1_048_576 一致）。 */
const COPILOT_NATIVE_ONE_M = 1_000_000;

/**
 * Copilot 有没有这个模型的 1M 版本：列表里有 `<模型>-1m`，或同名模型本身报的上下文
 * 就有 1M。代理把 `[1M]` 改写成 `-1m` 发出，所以没有时勾 1M 只会请求一个不存在的
 * 模型（或被退回普通版、上下文却按 1M 规划）。模型名两种写法（`5.1` / `5-1`）都认。
 * 列表还没取、或模型名为空时返回 `undefined`（不知道）。
 */
export function copilotOneMAvailable(
  model: string,
  models: readonly { id: string; context_window?: number }[],
): boolean | undefined {
  const canon = (id: string) => id.trim().toLowerCase().replace(/\./g, "-");
  const base = canon(stripClaudeOneMMarker(model));
  if (!base || models.length === 0) return undefined;
  return models.some((candidate) => {
    const id = canon(candidate.id);
    return (
      id === `${base}-1m` ||
      (id === base && (candidate.context_window ?? 0) >= COPILOT_NATIVE_ONE_M)
    );
  });
}

/**
 * Parse model values from settings config JSON
 */
function parseModelsFromConfig(settingsConfig: string) {
  try {
    const cfg = settingsConfig ? JSON.parse(settingsConfig) : {};
    const env = cfg?.env || {};
    const model =
      typeof env.ANTHROPIC_MODEL === "string" ? env.ANTHROPIC_MODEL : "";
    const small =
      typeof env.ANTHROPIC_SMALL_FAST_MODEL === "string"
        ? env.ANTHROPIC_SMALL_FAST_MODEL
        : "";
    const haiku =
      typeof env.ANTHROPIC_DEFAULT_HAIKU_MODEL === "string"
        ? env.ANTHROPIC_DEFAULT_HAIKU_MODEL
        : small || model;
    const haikuName =
      typeof env.ANTHROPIC_DEFAULT_HAIKU_MODEL_NAME === "string"
        ? env.ANTHROPIC_DEFAULT_HAIKU_MODEL_NAME
        : stripClaudeOneMMarker(haiku);
    const sonnet =
      typeof env.ANTHROPIC_DEFAULT_SONNET_MODEL === "string"
        ? env.ANTHROPIC_DEFAULT_SONNET_MODEL
        : model || small;
    const sonnetName =
      typeof env.ANTHROPIC_DEFAULT_SONNET_MODEL_NAME === "string"
        ? env.ANTHROPIC_DEFAULT_SONNET_MODEL_NAME
        : stripClaudeOneMMarker(sonnet);
    const opus =
      typeof env.ANTHROPIC_DEFAULT_OPUS_MODEL === "string"
        ? env.ANTHROPIC_DEFAULT_OPUS_MODEL
        : model || small;
    const opusName =
      typeof env.ANTHROPIC_DEFAULT_OPUS_MODEL_NAME === "string"
        ? env.ANTHROPIC_DEFAULT_OPUS_MODEL_NAME
        : stripClaudeOneMMarker(opus);
    // 回填链镜像运行时映射链（fable → opus → default），保证 UI 展示
    // 与代理实际转发的模型一致。
    const fable =
      typeof env.ANTHROPIC_DEFAULT_FABLE_MODEL === "string"
        ? env.ANTHROPIC_DEFAULT_FABLE_MODEL
        : opus;
    const fableName =
      typeof env.ANTHROPIC_DEFAULT_FABLE_MODEL_NAME === "string"
        ? env.ANTHROPIC_DEFAULT_FABLE_MODEL_NAME
        : stripClaudeOneMMarker(fable);
    const subagent =
      typeof env.CLAUDE_CODE_SUBAGENT_MODEL === "string"
        ? env.CLAUDE_CODE_SUBAGENT_MODEL
        : "";

    return {
      model,
      haiku,
      haikuName,
      sonnet,
      sonnetName,
      opus,
      opusName,
      fable,
      fableName,
      subagent,
    };
  } catch {
    return {
      model: "",
      haiku: "",
      haikuName: "",
      sonnet: "",
      sonnetName: "",
      opus: "",
      opusName: "",
      fable: "",
      fableName: "",
      subagent: "",
    };
  }
}

/**
 * 管理模型选择状态
 * 支持 ANTHROPIC_MODEL 和各类型默认模型
 */
export function useModelState({
  settingsConfig,
  onConfigChange,
  getSettingsConfig,
}: UseModelStateProps) {
  const initial = useState(() => parseModelsFromConfig(settingsConfig))[0];
  const [claudeModel, setClaudeModel] = useState(initial.model);
  const [defaultHaikuModel, setDefaultHaikuModel] = useState(initial.haiku);
  const [defaultHaikuModelName, setDefaultHaikuModelName] = useState(
    initial.haikuName,
  );
  const [defaultSonnetModel, setDefaultSonnetModel] = useState(initial.sonnet);
  const [defaultSonnetModelName, setDefaultSonnetModelName] = useState(
    initial.sonnetName,
  );
  const [defaultOpusModel, setDefaultOpusModel] = useState(initial.opus);
  const [defaultOpusModelName, setDefaultOpusModelName] = useState(
    initial.opusName,
  );
  const [defaultFableModel, setDefaultFableModel] = useState(initial.fable);
  const [defaultFableModelName, setDefaultFableModelName] = useState(
    initial.fableName,
  );
  const [subagentModel, setSubagentModel] = useState(initial.subagent);

  const isUserEditingRef = useRef(false);
  const lastConfigRef = useRef(settingsConfig);
  const latestConfigRef = useRef(settingsConfig);

  latestConfigRef.current = settingsConfig;

  // 仅在 settingsConfig 外部变化时同步（表单加载 / 切换预设）；
  // 用户正在编辑时 (isUserEditingRef) 跳过一次以避免回填覆盖。
  useEffect(() => {
    if (lastConfigRef.current === settingsConfig) {
      return;
    }
    if (isUserEditingRef.current) {
      isUserEditingRef.current = false;
      lastConfigRef.current = settingsConfig;
      return;
    }
    lastConfigRef.current = settingsConfig;

    const parsed = parseModelsFromConfig(settingsConfig);
    setClaudeModel(parsed.model);
    setDefaultHaikuModel(parsed.haiku);
    setDefaultHaikuModelName(parsed.haikuName);
    setDefaultSonnetModel(parsed.sonnet);
    setDefaultSonnetModelName(parsed.sonnetName);
    setDefaultOpusModel(parsed.opus);
    setDefaultOpusModelName(parsed.opusName);
    setDefaultFableModel(parsed.fable);
    setDefaultFableModelName(parsed.fableName);
    setSubagentModel(parsed.subagent);
  }, [settingsConfig]);

  const handleModelChange = useCallback(
    (field: ClaudeModelEnvField, value: string) => {
      isUserEditingRef.current = true;

      if (field === "ANTHROPIC_MODEL") setClaudeModel(value);
      if (field === "ANTHROPIC_DEFAULT_HAIKU_MODEL")
        setDefaultHaikuModel(value);
      if (field === "ANTHROPIC_DEFAULT_HAIKU_MODEL_NAME")
        setDefaultHaikuModelName(value);
      if (field === "ANTHROPIC_DEFAULT_SONNET_MODEL")
        setDefaultSonnetModel(value);
      if (field === "ANTHROPIC_DEFAULT_SONNET_MODEL_NAME")
        setDefaultSonnetModelName(value);
      if (field === "ANTHROPIC_DEFAULT_OPUS_MODEL") setDefaultOpusModel(value);
      if (field === "ANTHROPIC_DEFAULT_OPUS_MODEL_NAME")
        setDefaultOpusModelName(value);
      if (field === "ANTHROPIC_DEFAULT_FABLE_MODEL")
        setDefaultFableModel(value);
      if (field === "ANTHROPIC_DEFAULT_FABLE_MODEL_NAME")
        setDefaultFableModelName(value);
      if (field === "CLAUDE_CODE_SUBAGENT_MODEL") setSubagentModel(value);

      try {
        const currentRaw = getSettingsConfig?.() ?? latestConfigRef.current;
        const currentConfig = currentRaw ? JSON.parse(currentRaw) : { env: {} };
        if (!currentConfig.env) currentConfig.env = {};
        const env = currentConfig.env as Record<string, unknown>;

        // 新键仅写入；旧键不再写入
        const trimmed = value.trim();
        if (trimmed) {
          env[field] = trimmed;
        } else {
          delete env[field];
        }
        // 删除旧键
        delete env["ANTHROPIC_SMALL_FAST_MODEL"];

        const updatedConfig = JSON.stringify(currentConfig, null, 2);
        latestConfigRef.current = updatedConfig;
        onConfigChange(updatedConfig);
      } catch (err) {
        console.error("Failed to update model config:", err);
      }
    },
    [getSettingsConfig, onConfigChange],
  );

  /**
   * 「一键设置」：一次合并写入全部角色、显示名与 auto 审查模型。
   *
   * 与逐字段 handleModelChange 不同，这里只触发一次 onConfigChange，
   * 避免连续回调把刚写的键覆盖回旧快照；全空白值直接忽略。
   */
  const handleQuickSetModels = useCallback(
    (value: string): boolean => {
      const selected = typeof value === "string" ? value.trim() : "";
      if (!selected) return false;
      const displayName = stripClaudeOneMMarker(selected).trim();
      try {
        const currentRaw = getSettingsConfig?.() ?? latestConfigRef.current;
        const currentConfig = currentRaw ? JSON.parse(currentRaw) : {};
        const next = applyQuickSetModelToSettings(currentConfig, selected);
        const updatedConfig = JSON.stringify(next, null, 2);

        isUserEditingRef.current = true;
        setDefaultHaikuModel(selected);
        setDefaultHaikuModelName(displayName);
        setDefaultSonnetModel(selected);
        setDefaultSonnetModelName(displayName);
        setDefaultOpusModel(selected);
        setDefaultOpusModelName(displayName);
        setDefaultFableModel(selected);
        setDefaultFableModelName(displayName);
        setSubagentModel(selected);

        latestConfigRef.current = updatedConfig;
        onConfigChange(updatedConfig);
        return true;
      } catch (err) {
        console.error("Failed to update model config:", err);
        return false;
      }
    },
    [getSettingsConfig, onConfigChange],
  );

  return {
    claudeModel,
    setClaudeModel,
    defaultHaikuModel,
    setDefaultHaikuModel,
    defaultHaikuModelName,
    setDefaultHaikuModelName,
    defaultSonnetModel,
    setDefaultSonnetModel,
    defaultSonnetModelName,
    setDefaultSonnetModelName,
    defaultOpusModel,
    setDefaultOpusModel,
    defaultOpusModelName,
    setDefaultOpusModelName,
    defaultFableModel,
    setDefaultFableModel,
    defaultFableModelName,
    setDefaultFableModelName,
    subagentModel,
    setSubagentModel,
    handleModelChange,
    handleQuickSetModels,
  };
}
