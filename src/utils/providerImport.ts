// 跨应用供应商导入的字段映射层。
//
// 一个读方向 + 两个写方向：
// - 读：`readImportableProviderFields` 从来源应用的 settingsConfig 里取出
//   「名称/备注/官网链接 1/2/请求地址/密钥」；
// - 写（新建）：`buildImportedSettingsConfig` 以目标应用的「自定义」模板为
//   基底整体重建，把取出的请求地址/密钥写进目标形状；
// - 写（编辑）：`patchImportedSettingsConfig` 在既有配置上就地覆盖这两个键，
//   其余一切原样保留——整份重建会清掉 providerKey、模型表、modelCatalog 等
//   不在导入范围内的状态。
//
// 刻意不复用 `utils/providerCredentials` 的 `extractCredentials`：那个表的
// default 分支返回空值，是给「拉取模型列表前的凭据预检」用的（只有支持
// /models 拉取的应用才填）。导入需要覆盖全部 13 个应用，语义不同，混用会
// 让其中一侧的行为被另一侧静默改变。

import type { AppId } from "@/lib/api/types";
import type { Provider } from "@/types";
import {
  extractCodexBaseUrl,
  extractCodexExperimentalBearerToken,
  setCodexBaseUrl,
  setCodexModelName,
} from "@/utils/codexConfigUtils";
import {
  GROK_BUILD_DEFAULT_API_BACKEND,
  GROK_BUILD_DEFAULT_CONTEXT_WINDOW,
  GROK_BUILD_DEFAULT_MODEL,
  parseGrokBuildConfig,
  updateGrokBuildConfig,
} from "@/utils/grokBuildConfig";
import { getCodexCustomTemplate } from "@/config/codexTemplates";
import { buildPiSettingsConfig } from "@/utils/piProviderConfig";

/** 一次导入可迁移的字段快照。空字符串表示来源没有该值。 */
export interface ImportableProviderFields {
  name: string;
  notes: string;
  websiteUrl: string;
  websiteUrl2: string;
  baseUrl: string;
  apiKey: string;
}

/** 目标应用可写入的配置字段（不含名称/备注/官网这类身份字段）。 */
export interface ImportableConfigFields {
  baseUrl: string;
  apiKey: string;
}

/**
 * 显式实现了导入写入（build / patch）的应用清单。
 * 入口只对清单内的应用显示；新增走 ProviderFormFull 的应用时必须同步评估。
 */
export const PROVIDER_IMPORT_SUPPORTED_APPS = [
  "claude",
  "claude-desktop",
  "codex",
  "grokbuild",
  "gemini",
  "agy",
  "opencode",
  "mcode",
  "openclaw",
  "hermes",
  "pi",
  "omp",
  "zcode",
] as const;

export type ProviderImportSupportedAppId =
  (typeof PROVIDER_IMPORT_SUPPORTED_APPS)[number];

export function isProviderImportSupported(
  appId: AppId,
): appId is ProviderImportSupportedAppId {
  return (PROVIDER_IMPORT_SUPPORTED_APPS as readonly AppId[]).includes(appId);
}

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

export const asTrimmedString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const firstNonEmpty = (...values: string[]): string =>
  values.find((value) => value.length > 0) ?? "";

const envOf = (settingsConfig: unknown): Record<string, unknown> =>
  asRecord(asRecord(settingsConfig)?.env) ?? {};

const configTomlOf = (settingsConfig: unknown): string => {
  const value = asRecord(settingsConfig)?.config;
  return typeof value === "string" ? value : "";
};

const authOf = (settingsConfig: unknown): Record<string, unknown> =>
  asRecord(asRecord(settingsConfig)?.auth) ?? {};

const optionsOf = (settingsConfig: unknown): Record<string, unknown> =>
  asRecord(asRecord(settingsConfig)?.options) ?? {};

// ── 读：按来源应用取出可迁移字段 ───────────────────────────────────────────

function readConfigFields(
  appId: AppId,
  settingsConfig: unknown,
): Pick<ImportableProviderFields, "baseUrl" | "apiKey"> {
  switch (appId) {
    case "claude": {
      const env = envOf(settingsConfig);
      return {
        baseUrl: asTrimmedString(env.ANTHROPIC_BASE_URL),
        apiKey: firstNonEmpty(
          asTrimmedString(env.ANTHROPIC_AUTH_TOKEN),
          asTrimmedString(env.ANTHROPIC_API_KEY),
        ),
      };
    }
    case "claude-desktop": {
      const env = envOf(settingsConfig);
      return {
        baseUrl: asTrimmedString(env.ANTHROPIC_BASE_URL),
        apiKey: firstNonEmpty(
          asTrimmedString(env.ANTHROPIC_AUTH_TOKEN),
          asTrimmedString(env.ANTHROPIC_API_KEY),
        ),
      };
    }
    case "codex": {
      const configToml = configTomlOf(settingsConfig);
      return {
        baseUrl: asTrimmedString(extractCodexBaseUrl(configToml)),
        apiKey: firstNonEmpty(
          asTrimmedString(authOf(settingsConfig).OPENAI_API_KEY),
          asTrimmedString(extractCodexExperimentalBearerToken(configToml)),
        ),
      };
    }
    case "grokbuild": {
      const parsed = parseGrokBuildConfig(configTomlOf(settingsConfig));
      return {
        baseUrl: asTrimmedString(parsed.baseUrl),
        apiKey: firstNonEmpty(
          asTrimmedString(parsed.apiKey),
          asTrimmedString(authOf(settingsConfig).OPENAI_API_KEY),
        ),
      };
    }
    case "gemini":
    case "agy": {
      const env = envOf(settingsConfig);
      return {
        baseUrl: asTrimmedString(env.GOOGLE_GEMINI_BASE_URL),
        apiKey: asTrimmedString(env.GEMINI_API_KEY),
      };
    }
    case "opencode":
    case "mcode":
    case "zcode": {
      const options = optionsOf(settingsConfig);
      return {
        baseUrl: asTrimmedString(options.baseURL),
        apiKey: asTrimmedString(options.apiKey),
      };
    }
    case "openclaw": {
      const config = asRecord(settingsConfig) ?? {};
      return {
        baseUrl: asTrimmedString(config.baseUrl),
        apiKey: asTrimmedString(config.apiKey),
      };
    }
    case "hermes": {
      const config = asRecord(settingsConfig) ?? {};
      return {
        baseUrl: asTrimmedString(config.base_url),
        apiKey: asTrimmedString(config.api_key),
      };
    }
    case "pi":
    case "omp": {
      const config = asRecord(settingsConfig) ?? {};
      return {
        baseUrl: asTrimmedString(config.baseUrl),
        apiKey: asTrimmedString(config.apiKey),
      };
    }
    case "kimi": {
      // Kimi 只作导入来源；配置形状是 { provider: { base_url, api_key }, models }。
      const provider = asRecord(asRecord(settingsConfig)?.provider) ?? {};
      return {
        baseUrl: asTrimmedString(provider.base_url),
        apiKey: asTrimmedString(provider.api_key),
      };
    }
    default:
      return { baseUrl: "", apiKey: "" };
  }
}

/** 从任意应用的已有供应商中读出可迁移字段。 */
export function readImportableProviderFields(
  appId: AppId,
  provider: Provider,
): ImportableProviderFields {
  return {
    name: asTrimmedString(provider.name),
    notes: asTrimmedString(provider.notes),
    websiteUrl: asTrimmedString(provider.websiteUrl),
    websiteUrl2: asTrimmedString(provider.websiteUrl2),
    ...readConfigFields(appId, provider.settingsConfig),
  };
}

// ── 写：把字段写进目标应用的配置形状 ──────────────────────────────────────

/**
 * 新建模式：以目标应用的「自定义」模板为基底，写入请求地址 / 密钥。
 *
 * 空值语义分两种，都与该应用「自定义」模板自身一致：
 * - claude：缺项不落键（模板是 `{env:{}}`）；
 * - gemini / opencode / mcode / openclaw / hermes / codex auth：写空字符串
 *   （这些模板自带空值键，如 `GEMINI_DEFAULT_CONFIG` 的 `""`）。
 */
export function buildImportedSettingsConfig(
  targetAppId: ProviderImportSupportedAppId,
  fields: ImportableConfigFields,
): Record<string, unknown>;
export function buildImportedSettingsConfig(
  targetAppId: AppId,
  fields: ImportableConfigFields,
): Record<string, unknown> | null;
export function buildImportedSettingsConfig(
  targetAppId: AppId,
  fields: ImportableConfigFields,
): Record<string, unknown> | null {
  const baseUrl = fields.baseUrl.trim();
  const apiKey = fields.apiKey.trim();

  switch (targetAppId) {
    // claude-desktop 单独一支：它的 env 由提交时按 baseUrl/apiKey 重建，
    // 导入不携带模型；两条写路径都只落地址与 Key。
    case "claude-desktop": {
      const env: Record<string, string> = {};
      if (baseUrl) env.ANTHROPIC_BASE_URL = baseUrl;
      if (apiKey) env.ANTHROPIC_AUTH_TOKEN = apiKey;
      return { env };
    }
    case "claude": {
      const env: Record<string, string> = {};
      if (baseUrl) env.ANTHROPIC_BASE_URL = baseUrl;
      if (apiKey) env.ANTHROPIC_AUTH_TOKEN = apiKey;
      return { env };
    }
    case "codex": {
      // 模板自带 model_provider / wire_api = "responses"；只补 base_url，
      // 保注释保键序的前缀编辑走 providerConfigUtils，禁止整文档重排。
      // 导入不携带模型：把模板自带的 model 行删掉，避免留下占位模型。
      const template = getCodexCustomTemplate();
      let config = setCodexBaseUrl(template.config, baseUrl);
      config = setCodexModelName(config, "");
      return {
        auth: { OPENAI_API_KEY: apiKey },
        config,
      };
    }
    case "grokbuild": {
      // grokbuild 的 config.toml 由本工具生成（非用户手写带注释），走它自己的
      // 组装入口；api_key 为空时该键被删除，避免写下空值。
      // 后端要求自定义供应商必须有 [models] 与对应 [model.<name>]；这里只保留
      // 目标默认 grok-4.7 最小骨架，不把来源模型写进 upstreamModel。
      const config = updateGrokBuildConfig(undefined, {
        model: GROK_BUILD_DEFAULT_MODEL,
        baseUrl,
        name: "",
        apiKey,
        apiBackend: GROK_BUILD_DEFAULT_API_BACKEND,
        contextWindow: GROK_BUILD_DEFAULT_CONTEXT_WINDOW,
      });
      return { config };
    }
    case "gemini":
    case "agy": {
      const env: Record<string, string> = {
        GOOGLE_GEMINI_BASE_URL: baseUrl,
        GEMINI_API_KEY: apiKey,
      };
      return { env };
    }
    case "opencode":
      return {
        npm: "@ai-sdk/openai-compatible",
        options: { baseURL: baseUrl, apiKey },
      };
    case "mcode":
      return {
        kind: "custom",
        enabled: true,
        api: "anthropic-messages",
        options: { baseURL: baseUrl, apiKey },
      };
    case "openclaw":
      return {
        baseUrl,
        apiKey,
        api: "openai-completions",
      };
    case "hermes":
      return {
        name: "",
        base_url: baseUrl,
        api_key: apiKey,
      };
    case "pi":
    case "omp":
      return buildPiSettingsConfig({
        passthrough: {},
        baseUrl,
        api: "openai-completions",
        includeApi: true,
        apiKey,
        headers: {},
        compat: {},
        includeCompat: false,
        models: [],
        includeModels: false,
      });
    case "zcode": {
      // 与 ZCODE_DEFAULT_CONFIG / 自定义模板同形：默认 Anthropic 协议、启用、
      // custom 来源；name 由表单同步阶段写入导入后的供应商名称，models 留空。
      return {
        name: "",
        kind: "anthropic",
        enabled: true,
        source: "custom",
        options: { baseURL: baseUrl, apiKey },
        models: {},
      };
    }
    default:
      return null;
  }
}

// 空值删键、非空写值：与各应用自己输入框的行为一致（例如
// useModelState.handleModelChange 空值 delete、useBaseUrlState 写 ""），
// 这样"导入"和"用户手改一个字段"留下的是同一种配置。
const setOrDelete = (
  target: Record<string, unknown>,
  key: string,
  value: string,
) => {
  if (value) target[key] = value;
  else delete target[key];
};

/**
 * 编辑模式：在既有配置上就地覆盖导入范围内的键，其余一律原样保留。
 *
 * 这是编辑边界的关键——编辑已有供应商时导入只允许动「请求地址 / 密钥」
 * 这两个键位，providerKey、模型表、modelCatalog、扩展 config、以及
 * env/config 里的其他键都必须活下来。整份按模板重建（buildImportedSettingsConfig）
 * 只属于新建模式。
 */
export function patchImportedSettingsConfig(
  targetAppId: ProviderImportSupportedAppId,
  existing: Record<string, unknown>,
  fields: ImportableConfigFields,
): Record<string, unknown>;
export function patchImportedSettingsConfig(
  targetAppId: AppId,
  existing: Record<string, unknown>,
  fields: ImportableConfigFields,
): Record<string, unknown> | null;
export function patchImportedSettingsConfig(
  targetAppId: AppId,
  existing: Record<string, unknown>,
  fields: ImportableConfigFields,
): Record<string, unknown> | null {
  const baseUrl = fields.baseUrl.trim();
  const apiKey = fields.apiKey.trim();
  const next: Record<string, unknown> = { ...existing };

  switch (targetAppId) {
    case "claude":
    case "claude-desktop": {
      const env: Record<string, unknown> = {
        ...(asRecord(existing.env) ?? {}),
      };
      setOrDelete(env, "ANTHROPIC_BASE_URL", baseUrl);
      // 沿用既有的认证字段名；两者都没有时才落到默认的 AUTH_TOKEN
      const authKey =
        "ANTHROPIC_AUTH_TOKEN" in env
          ? "ANTHROPIC_AUTH_TOKEN"
          : "ANTHROPIC_API_KEY" in env
            ? "ANTHROPIC_API_KEY"
            : "ANTHROPIC_AUTH_TOKEN";
      setOrDelete(env, authKey, apiKey);
      next.env = env;
      return next;
    }
    case "codex": {
      // 只动 OPENAI_API_KEY：auth.json 里可能还有 ChatGPT 登录态等其他键，
      // 整份替换会把它们抹掉。
      const auth: Record<string, unknown> = {
        ...(asRecord(existing.auth) ?? {}),
      };
      setOrDelete(auth, "OPENAI_API_KEY", apiKey);
      const configText =
        typeof existing.config === "string" ? existing.config : "";
      const config = setCodexBaseUrl(configText, baseUrl);
      next.auth = auth;
      next.config = config;
      return next;
    }
    case "grokbuild": {
      const configText =
        typeof existing.config === "string" ? existing.config : "";
      const parsed = parseGrokBuildConfig(configText);
      next.config = updateGrokBuildConfig(configText, {
        model: parsed.model,
        upstreamModel: parsed.upstreamModel,
        baseUrl,
        name: parsed.name,
        apiKey,
        apiBackend: parsed.apiBackend,
        contextWindow: parsed.contextWindow,
        envKey: parsed.envKey,
      });
      return next;
    }
    case "gemini":
    case "agy": {
      const env: Record<string, unknown> = {
        ...(asRecord(existing.env) ?? {}),
      };
      setOrDelete(env, "GOOGLE_GEMINI_BASE_URL", baseUrl);
      setOrDelete(env, "GEMINI_API_KEY", apiKey);
      next.env = env;
      // 顶层 config（gemini 的扩展配置对象）原样保留
      return next;
    }
    case "opencode":
    case "mcode":
    case "zcode": {
      const options: Record<string, unknown> = {
        ...(asRecord(existing.options) ?? {}),
      };
      setOrDelete(options, "baseURL", baseUrl);
      setOrDelete(options, "apiKey", apiKey);
      next.options = options;
      return next;
    }
    case "openclaw": {
      // 只碰 baseUrl / apiKey；api、models、headers 等保持原样
      setOrDelete(next, "baseUrl", baseUrl);
      setOrDelete(next, "apiKey", apiKey);
      return next;
    }
    case "hermes": {
      setOrDelete(next, "base_url", baseUrl);
      setOrDelete(next, "api_key", apiKey);
      return next;
    }
    case "pi":
    case "omp": {
      setOrDelete(next, "baseUrl", baseUrl);
      setOrDelete(next, "apiKey", apiKey);
      return next;
    }
    default:
      // 未显式支持的应用一律拒绝，避免整份按模板重建把已有配置清空。
      return null;
  }
}
