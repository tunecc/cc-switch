import type { AppId } from "@/lib/api";

/**
 * 动态端点供应商类型：端点随 OAuth token 运行时解析，不可探测。
 * `shouldShowTestEntry` / `useConnectivityProbe` 与后端 `is_probe_capable`
 * 共用此判定。
 */
export const NON_PROBE_PROVIDER_TYPES: ReadonlySet<string> = new Set([
  "codex_oauth",
  "xai_oauth",
  "github_copilot",
]);

/**
 * 首期仅 claude / codex 支持真实请求连通性测试。
 * 应用范围仅前端限制；后端 `is_probe_capable`
 * （`commands/connectivity_test.rs:39-50`）按 provider 判定，不按 app 限制。
 */
export const PROBE_SUPPORTED_APPS: ReadonlySet<AppId> = new Set([
  "claude",
  "codex",
]);

/**
 * 供应商卡片是否展示「连通性测试」入口（检测按钮）。
 *
 * 首期仅 claude / codex 支持真实请求连通性测试；官方供应商（category
 * === "official"）一律隐藏：其 base_url 故意留空、走客户端默认/OAuth
 * 端点，cc-switch 没有可靠的探测目标。动态端点类型（codex_oauth /
 * xai_oauth / github_copilot）一并隐藏：端点随 OAuth token 运行时解析，
 * 不可探测。其余应用（gemini / opencode / openclaw / hermes / pi /
 * grokbuild / claude-desktop 等）暂未接入。
 *
 * 应用范围由 `PROBE_SUPPORTED_APPS` 统一维护；后端 `is_probe_capable`
 * 按 provider 判定，不按应用限制。
 *
 * 纯函数，便于单元测试与在 ProviderCard / ProviderList 之间复用同一判定。
 */
export function shouldShowTestEntry(
  appId: AppId,
  providerCategory?: string,
  providerType?: string,
): boolean {
  return (
    PROBE_SUPPORTED_APPS.has(appId) &&
    providerCategory !== "official" &&
    !NON_PROBE_PROVIDER_TYPES.has(providerType ?? "")
  );
}
