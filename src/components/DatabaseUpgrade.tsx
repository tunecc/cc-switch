import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { invoke } from "@tauri-apps/api/core";
import { exit } from "@tauri-apps/plugin-process";
import {
  Database,
  Download,
  RefreshCw,
  ExternalLink,
  FolderOpen,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const RELEASES_URL = "https://github.com/tunecc/cc-switch/releases";

interface DatabaseUpgradeProps {
  payload: {
    path?: string;
    error?: string;
    kind?: string;
    db_version?: number;
    supported_version?: number;
  };
}

// checking: 启动时检查可用更新
// upgradable: 引导前往发布页手动下载升级
// error: 打开发布页失败
type Phase = "checking" | "upgradable" | "error";

/**
 * 数据库版本过新（应用过旧）时的应用内恢复界面。
 *
 * fork 已关闭内置更新，也不根据版本号判断是否可升级：检查结束后统一提供
 * 「升级应用」按钮，直接打开 GitHub Releases 让用户手动下载安装并重启。
 */
export function DatabaseUpgrade({ payload }: DatabaseUpgradeProps) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase>("checking");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const dbVersion = payload.db_version;
  const supportedVersion = payload.supported_version;

  // 启动时检查可用更新；无论检查结果或失败都允许前往发布页手动升级
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await invoke<string | null>("check_app_update_available");
      } catch {
        // 检查失败（如离线）：仍允许前往发布页，避免完全卡死
      }
      if (!cancelled) setPhase("upgradable");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const startUpgrade = useCallback(async () => {
    // fork 已关闭自动更新：直接打开 GitHub releases 页让用户手动下载新版。
    try {
      await invoke("open_external", { url: RELEASES_URL });
      setErrorMsg(null);
      setPhase("upgradable");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : String(e));
      setPhase("error");
    }
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-6 text-fg-1">
      <div className="w-full max-w-lg space-y-5 rounded-2xl border border-border/60 bg-surface p-7 shadow-xl">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning-text">
            <Database className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold">
              {t("dbUpgrade.title", "数据库版本过新")}
            </h1>
            <p className="text-sm text-fg-2">
              {t(
                "dbUpgrade.description",
                "当前数据库由更新版本的 CC Switch 创建，需要升级应用后才能继续使用。升级不会删除你的数据。",
              )}
            </p>
            {dbVersion != null && supportedVersion != null && (
              <p className="pt-0.5 text-xs text-fg-2 tabular-nums">
                {t("dbUpgrade.versionInfo", {
                  db: dbVersion,
                  supported: supportedVersion,
                  defaultValue: "数据库版本 v{{db}} · 应用支持 v{{supported}}",
                })}
              </p>
            )}
          </div>
        </div>

        {/* 错误详情 / 数据库路径 */}
        <div className="selectable space-y-1 rounded-lg border border-border/50 bg-subtle p-3 text-xs text-fg-2">
          {payload.error && (
            <p className="break-words font-mono">{payload.error}</p>
          )}
          {payload.path && (
            <p className="break-all">
              {t("dbUpgrade.dbPath", "数据库文件")}：{payload.path}
            </p>
          )}
        </div>

        {phase === "checking" && (
          <p className="flex items-center gap-2 text-sm text-fg-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("dbUpgrade.checking", "正在检查可用更新…")}
          </p>
        )}

        {phase === "upgradable" && (
          <p className="text-sm text-fg-2">
            {t(
              "dbUpgrade.updateAvailable",
              "请前往发布页下载最新版本，安装后重新启动。",
            )}
          </p>
        )}

        {phase === "error" && errorMsg && (
          <p className="rounded-lg border border-transparent bg-danger-soft p-3 text-sm text-danger-text">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {(phase === "upgradable" || phase === "error") && (
            <Button
              onClick={startUpgrade}
              className="gap-2 bg-warning text-white hover:bg-warning"
            >
              {phase === "error" ? (
                <RefreshCw className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {phase === "error"
                ? t("dbUpgrade.retry", "重试升级")
                : t("dbUpgrade.upgradeNow", "升级应用")}
            </Button>
          )}

          {phase === "error" && (
            <Button
              variant="outline"
              className="gap-2"
              onClick={() =>
                void invoke("open_external", { url: RELEASES_URL })
              }
            >
              <ExternalLink className="h-4 w-4" />
              {t("dbUpgrade.openReleases", "打开发布页")}
            </Button>
          )}

          <Button
            variant="outline"
            className="gap-2"
            onClick={() => void invoke("open_app_config_folder")}
          >
            <FolderOpen className="h-4 w-4" />
            {t("dbUpgrade.openConfigDir", "打开配置目录")}
          </Button>

          <Button
            variant="ghost"
            className="ml-auto text-fg-2"
            onClick={() => void exit(0)}
          >
            {t("dbUpgrade.quit", "退出")}
          </Button>
        </div>
      </div>
    </div>
  );
}
