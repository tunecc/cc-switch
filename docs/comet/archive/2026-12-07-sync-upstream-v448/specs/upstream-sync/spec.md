# 完整目标规格：upstream-sync（v4.0.49 轮）

> 本文件描述 `sync-upstream-v448` 完成后的 upstream-sync 完整状态。归档时用它整体重写 `docs/comet/specs/upstream-sync/spec.md`。上一轮完整状态保存在 `docs/comet/archive/2026-12-03-sync-upstream-v446-v447/`。

## 概述

fork `tunecc/cc-switch` 保持可干净 rebase 到上游已发布版本之上的同步状态。本轮将 main 从 `v4.0.47` 推进到 `v4.0.49`，peeled 基线为 `def5f2a05fc67410371060d0b4c61f3fa4894f72`，fork 版本从 `4.0.47-1` 更新为 `4.0.49-1`。

同步前 `v4.0.47..main` 的 242 个 fork 提交按原顺序重放，不 cherry-pick、不 merge；上游 83 个提交、407 个文件（+31,523/−2,344）的变更全部落地，但 fork 已明确关闭的 updater、stream_check、Linux release 裁剪域不恢复。同步后保留 fork 全部自有功能与用户可见行为。

## Git 与重放终态

- 候选分支的 merge-base 与 `v4.0.49^{}` 精确等于 `def5f2a05`。
- `v4.0.49..候选分支` 只包含重放后的 fork 作者提交、本轮同步/文档/归档提交与 Comet 正式产物。
- 安全参照 `pre-sync-v448` 指向同步前 `b12863cfda6fb82a0196974a5aaa6006752842d8`，仅本地保存，不推送。
- 242 个同步前提交的主题序列与 pre-sync 一致；无判空丢弃；patch-id 223 个相同、19 个不同且逐条归因（冲突停车叠加、locale 联合解析、overlay 被上游现行文本取代、版本流转）。
- 只锁已发布 tag，不纳入 `v4.0.49` 后 `upstream/main` 的 3 个提交；取证 fetch 不使用 prune。

## 上游能力与修复终态

以下能力保持上游实现位置、数据模型与 UI 入口，不额外复制一套 fork 版本：

1. **Qoder CLI（第 19 个应用）**：国际版（`~/.qoder` / `qodercli`）与国内版（`~/.qoder-cn` / `qoderclicn`）作为同一应用；版本未选时跟随界面语言；供应商写所选版本 `settings.json`，官方账号卡走授权中心；MCP、Skills、`AGENTS.md`、会话与用量同步所选版本；托盘可添加；暂无本地路由。
2. **引导教程**：`OnboardingTour` 分步高亮教程替换欢迎框；`onboarding_tour_seen` 新设置项；新用户首启打开、老用户更新后看一次；「设置 → 关于 → 使用教程」可重看。
3. **托盘列出全部应用**：托盘应用行跟随应用页可见性与顺序；累加式应用子菜单「已添加 N 家」、点击未添加项即添加、移除仍在主界面；`additive_membership`、`membership_summary`、`TrayFeedback::Added`、面板 `added` 段。
4. **Codex 思考开关字段选择器**：`thinkingParam` UI（thinking / enable_thinking / reasoning_split / 不发送）；fork 预设默认值不变。
5. **界面文字默认不可选中**：全局 `user-select: none` + 白名单（input/textarea/contenteditable/cm-editor/pre/code/.selectable）；`disableContextMenu.ts` 白名单同步；错误详情、sonner、数据库升级错误、会话 diff 可选中。
6. **全应用配置目录**：`directoryApps` 12→21 项；claude-desktop/mcode/kimi/agy/copilot/workbuddy/codebuddy/qoder（国际/国内分开）补 `*_config_dir`；`get_override_dir` 穷举 match；Qoder 版本切换后重投影 MCP/Skills/提示词并刷新托盘。
7. **Antigravity**：ACP 应用内登录（`agy acp --login` + 粘贴回调）；额度强制重试、超时 20 秒复用、无可用登录不弹浏览器；`AGY_CLI_DISABLE_AUTO_UPDATE`；深链接导入 OpenAI 兼容网关（`build_agy_settings` 写 `gateway.wireProtocol/models/defaultModel`）与链接生成器入口；卡片额度列密度变量（`--w-quota-text/--w-quota-reset`）。
8. **代理与网络**：hyper 上游信任系统根证书；空 `finish_reason` 不提前结束工具调用；Grok Build annotations 归一化；JSON Responses + SSE 头兼容；聚合尊重 web search 设置；系统代理客户端重建重试；同步/导入/恢复后 `reload_global_proxy_from_db`；GPT-6.2 Responses 缓存键改进；纯文本文档附件格式转换透传。
9. **Codex / 终端 / WSL**：`~/.codex/sqlite/` 状态库候选路径（显式 sqlite_home 仍最后）；MSIX 与 PATH `.cmd` 探测、偏好最新版本；Chat 路由 `baseInstructions` 生效；归档状态筛选会话；Ptyxis/GNOME Console/Terminator/WezTerm/foot；WSL 安装/升级走登录 shell（`wsl_login_shell_payload`，`--exec` 防提前展开）；退出后恢复 Bash job control。
10. **供应商与查询**：复制供应商插在原卡后（`planDuplicateSortOrder`）；跨应用切换陈旧状态隔离与跨页额度缓存失效补全；官方卡账号缓存失效细化（`invalidateClaudeOfficialLoginCaches`）；手动模式 DeepSeek/Kimi 不联网；Qoder 版本切换后托盘与列表刷新。
11. **预设与定价**：MiniMax-M4 预设与 M4/GLM-5.4 定价；过期促销价恢复；Pi 系 `cc-switch-` 前缀从 kimi/mcode/qoder 预设 key 去除；Azure OpenAI 预设用表单 Key。
12. **用量与其他**：用量脚本失败原因脱敏写日志；Skills 未管理 Pi 条目跳过；jsonc 空行清理；dsh BOM 读取；Linux Wayland 托盘毛玻璃与 WebKitGTK 2.54.4 加速门槛、VMware 渲染规避、OpenSSL 3 依赖声明、rustls 栈更新；窗口隐藏退出与几何持久化修正；滚动条加粗；nextest Windows 专项独占槽位。
13. **数据库**：schema v30→v31；fork `website_url_2` 列、守卫与 `visible_sidebar_panels`/`visible_apps` 字段保持并存。
14. **既有能力保持**：agy 路由/模型选项、Codex Fast/Lite、云同步加密、Skills 三页签、授权中心显式收录、热力图详情、CodeBuddy IDE 用量、ZCode、托盘紧凑额度等上一轮能力继续有效。

每项由上游新增/更新测试或本轮新增回归覆盖；fork 不把同名功能迁移到另一入口。

## 功能交集终态（无二选一）

- Codex thinkingParam：fork 数据字段 + 上游 UI，互补。
- 托盘全部应用：菜单构建层取上游；fork 左键契约（`set_show_menu_on_left_click(false)`、`panel_visible`、四分支、`toggle_main_window`）事件层叠加；`tray_left_click_never_opens_the_menu` 护栏继续生效。
- 复制排序 vs 默认顶部插入：`planDuplicateSortOrder`（复制路径）与 `useAddProviderMutation` 顶部插入（新增路径）共存。
- user-select 白名单：React 自绘右键菜单不受影响；`.selectable` 按需补齐。
- `cc-switch-` 前缀去除：改预设 key，fork 白名单按 `name` 匹配不受影响。
- `AGY_CLI_DISABLE_AUTO_UPDATE`：agy CLI 自更新，与 fork 已移除的应用内 updater 无关。

## fork 保留域终态

- **构建标识**：`IS_FORK_BUILD`/`__CCS_FORK_BUILD__`、DevPanel、fork 角标、`dev:fork` 隔离预览。
- **预设白名单**：`forkOfficialAllowlist`（含新增 `qoder: []`）+ `filterForkPresets`；原数组下标编号 → hidden → 白名单过滤顺序不变。
- **表单与模型**：Claude 表单布局、1M 全选、模型搜索、模型徽章/快捷切换（含 `[1M]`）、grokbuild Key 读取。
- **主页**：双官网链接全链路（`websiteUrl2`/`website_url_2` 列/DAO 守卫）、跨应用供应商导入、右键完整菜单（置顶/置底/删除）、新增默认顶部插入、批量连通性探针与逐模型连通性测试（前后端命令注册）、侧栏面板显隐（`visibleSidebarPanels`）、托盘左键切换。
- **更新器**：无 updater 插件/依赖/capability/自动下载 UI；简化 `UpdateContext`、`lib/updater.ts` 恒 up-to-date、`check_app_update_available` 白名单桩、关于页 tunecc Releases 跳转；上游 `AutoUpdatePrompt` 删除与本契约一致。
- **stream_check**：命令/模块/DAO 不可达，仅孤儿文件与既有 schema 表；不接入连通性测试链。
- **CI/发布**：`ci.yml` 独立 `backend-windows-wsl2`（`continue-on-error`）、nextest、restore-only 缓存；`release.yml` 仅 Windows x64 + macOS arm64（`macos-15-intel` 交叉编译），无 Linux bundle、签名、latest.json；`codegen-units = 1`；Cargo.toml `repository = tunecc`。
- **文档**：`docs/HOW_TO_REBASE_UPSTREAM.md` §4 新增 4.22 轮记录；README 差别清单新增第 17 节。

## locale 终态

- 四主语言以 `v4.0.49` 上游内容为基线，fork 专属键（`connectivityTest`、`connectivityCheck`、`devpanel` 等 398 个）插回；根级重复块（zcode/agy/qoder/unreadableEntry/connectivityTest/connectivityCheck）按对象作用域查重清零。
- 终态尾部顺序：`… unreadableEntry → connectivityTest → zcode → agy → qoder`。
- `forkOnlyLocaleKeys.ts` 按 v4.0.49 重新生成：fork 专属 398、fork 已移除 5（`streamCheck.*`）。
- `de/ko/ru/tr` 与 `v4.0.49` 逐字节一致；8 文件 dup=0。

## 版本与锁文件终态

- `package.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock` 的 cc-switch 版本统一 `4.0.49-1`。
- `Cargo.lock` 仅比上游少 `tauri-plugin-updater` 及其传递树（`rustls-platform-verifier`、`rustls-platform-verifier-android`、`webpki-root-certs` 及相关行）；`dunce` 等新依赖正常进入。
- `pnpm-lock.yaml` 仅少 updater 三段。
- CHANGELOG 保留上游 4.0.48/4.0.49 条目并插回 fork 4.0.47-1/4.0.49-1 条目。

## 验证与保真终态

- 前端：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm exec vitest run --maxWorkers=2 --minWorkers=1`（382 文件 / 5193 用例）全部通过。
- 后端：`cargo fmt --check`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo check --locked --all-targets`、`cargo test --locked --all-targets -- --test-threads=4`（合计 5759 passed / 14 ignored / 0 failed）全部通过。
- 保真：`scripts/fidelity-v448.py` 方向 A=2（updater 传递树 1、`#[serde(default)]` 被 `default_true` 替换 1），方向 B=8（版本流转 4、`forkOnlyLocaleKeys.ts` 头注 4），全部逐行归因。
- 交付：Build/Verify 不推送、不打 tag；归档后 `git push --force-with-lease origin main` + annotated tag `v4.0.49-1`。
