# 完整目标规格：upstream-sync（v4.0.45 轮）

> 本文件描述 `sync-upstream-v444-v445` 完成后的 upstream-sync 完整状态。归档时用它整体重写 `docs/comet/specs/upstream-sync/spec.md`。上一轮完整状态保存在 `docs/comet/archive/2026-11-27-sync-upstream-v441-v443/`。

## 概述

fork `tunecc/cc-switch` 保持可干净 rebase 到上游已发布版本之上的同步状态。本轮将 main 从 `v4.0.43` 推进到 `v4.0.45`，peeled 基线为 `be8dddcd32499b554626f5d417bf9a09cbbdb52d`（annotated tag 对象 `922a571124df685b7c05b015af20bbf5348f3d23`），fork 版本从 `4.0.43-1` 更新为 `4.0.45-1`。

同步前 `v4.0.43..main` 的 234 个 fork 提交按原顺序重放，不 cherry-pick、不 merge；上游 91 个提交、369 个文件（+26,510/−10,513）的变更全部落地，但 fork 已明确关闭的 updater、stream_check、Linux release 裁剪域不恢复。同步后保留 fork 全部自有功能与用户可见行为。

## Git 与重放终态

- main 的 merge-base 与 `v4.0.45^{}` 精确等于 `be8dddcd3`。
- `v4.0.45..main` 只包含重放后的 fork 作者 `Tune <176898395+tunecc@users.noreply.github.com>` 提交与本轮终态提交。
- 安全参照 `pre-sync-v444-v445` 指向同步前 `44a75d7254933f2886f1321cfb4efff3c0608548`，仅本地保存，不推送。
- 234 个同步前提交的主题序列与 pre-sync 一致；被 Git 判空丢弃的提交逐个登记；patch-id 差异只允许归类为冲突停车、仅上下文位移或被上游同名实现消化。
- `.comet/config.yaml` 在 rebase 中途若被历史提交改回旧内容，从 `ORIG_HEAD` 恢复并纳入提交；终态与同步前一致。
- 只锁已发布 tag，不纳入 `v4.0.45` 后 `upstream/main` 的 11 个提交（Codex per-model Fast/Lite、agy 桌面登录与终端加固、Gemini/Claude 代理修复、CI 分层、Windows agy 后台刷新、THB 显示货币）；取证 fetch 不使用 prune。

## 上游能力与修复终态

以下能力保持上游实现位置、数据模型与 UI 入口，不额外复制一套 fork 版本：

1. **ZCode 应用**：第 18 个受管应用；`~/.zcode/v2/provider_config.json` 个人供应商层、模型上下文/输出上限、`~/.zcode/cli/config.json` MCP、`AGENTS.md` Prompts、SQLite 会话/用量、深链接、GLM Coding Plan 套餐额度；Apps 页不提供安装升级。
2. **Antigravity 账号**：添加账号走 agy 终端 `/logout` + `/login`；额度只读 `agy /usage`，非当前账号使用最后快照；不再借用 agy OAuth client 登录、续期或直连 Google 查额度；套餐行移除。
3. **Antigravity 桌面登录**：切号/登录核验后清理桌面缓存并同步独立令牌；添加账号中途退出时恢复原登录；失效账号重登识别同账号。
4. **Antigravity 第三方卡**：切换时写 `~/.gemini/config/config.json` 顶层 `gateway`/`models`，支持 genai/openai、模型行、CA 证书与配置预览；主按钮改为切换；托盘列供应商卡片；启动导入当前网关。
5. **Claude Desktop 完整 URL**：模型映射卡新增完整 URL 开关；切回直连或换预设时复位；官方/托管登录不显示。
6. **Skills**：发现页缓存、HEAD 默认分支解析、最多 3 仓库并发下载；skills.sh 隐藏目录回退；Windows 软链接失败时回退目录 junction。
7. **模型列表**：按 new-api `supported_endpoint_types` 过滤图片、视频、向量、重排模型；无标注或异常形状保留。
8. **表单**：Claude、Pi、Claude Desktop 输入法安全；Pi/Kimi 共用 `normalizeProviderKey`；Pi 模型提交与 JSON 草稿一致性守卫。
9. **托盘与账号**：Copilot 无用量配置也显示额度；面板高度上限 760；Grok Build 可见时显示 xAI 卡；非当前 agy 账号只读本地额度；agy 失败额度 20 秒失效、进程树清理、全局代理与 Windows `agy.exe` 探测。
10. **代理与流式**：Gemini Chat 工具 schema、Codex→Gemini schema、Fable 5.2 adaptive thinking、SSE 64 MiB 上限、Read 空参数回退、工具 name/call_id 回填、Copilot Auto、Codex 聚合联网搜索、Claude 响应模型改写。
11. **MCP/深链接/会话/用量**：Hermes/OpenCode 远程 MCP Streamable HTTP、MCP 空参数、ZCode 全链路、深链接应用名与 additive 重读、不可读账号文件保护、env 单行删除、Pi 大会话、日期全天、页面 lang。
12. **预设与数据库**：TeleAI、FastAIToken、APIONE、Claude Desktop Command Code、SudoCode、ZCode 预设；schema v29 增加 `enabled_zcode`。
13. **既有能力保持**：CodeBuddy、Copilot VS Code 同步、Copilot Auto、Grok 套餐、自动额度开关、ProviderCard 账号行隔离、后台任务提示、i18n 懒加载、密度、安全代理、Apps 工具链与用量/会话修复继续有效。

每项由上游新增/更新测试或本轮新增回归覆盖；fork 不把同名功能迁移到另一入口。

## 功能交集判定终态

- 以目标对象、执行链路、UI 位置三个维度判断是否同一用户可见功能；功能名或关键词相同不等于同域。
- 本轮未发现上游新增与 fork 已有功能直接重复的实现。
- **Q1=A 已确认（2026-12-01）**：fork 的模型快捷切换与连通性测试统一接受上游 #10026 非对话模型过滤；不为 fork 调用点增加绕过参数。
- 上游 agy 网关卡模型副标题与托盘供应商卡片按上游落地；fork 明确不把 agy 纳入模型徽章/快捷切换，不新增 competing UI。
- 上游 Claude Desktop 完整 URL 是新增能力；fork 没有 competing 实现，旧 `delete meta.isFullUrl` 随上游移除。
- 上游 `ImeSafeInput`、Pi/Kimi helper、ProviderCard/ProviderList/ProviderForm 重构与 fork 的 `rightSlot`、1M、导入、双链接、过滤、右键菜单、探针徽标合并；取上游结构并保留 fork 字段/插槽。
- 上游 `native_menu_on_left_click(native)` 与 fork `show_menu_on_left_click(false)` 的托盘左键契约沿用既有决定：保留 fork 左键切换主窗口/面板语义。
- 上游 MCP connectivity 与 fork 逐模型连通性测试目标、执行链和 UI 不同，继续并存；上游 `stream_check.rs` 的 ZCode 匹配臂不构成接线。
- 对任何新出现的同域项，在 Build 前展示保 fork、取上游、混合三种方案的用户可见差异与维护代价，等待用户明确选择；未选择前不擅自替换。

## fork 魔改保留终态

以下功能在同步后必须仍存在且对应测试或源码护栏通过：

- `IS_FORK_BUILD`/`forkBuild`、`forkOfficialAllowlist.ts`、`forkPresetFilter.ts`、DevPanel 与 fork 构建标识。
- `services/connectivity_test/`、`commands/connectivity_test.rs`、两个 Tauri 命令注册、`ConnectivityBadge`/对话框/批量检测、`useConnectivityProbe`、`shouldShowTestEntry`。
- 模型徽章与 `ModelQuickSwitch/`、1M 表头快捷勾选与 `[1M]`/`[1m]` 大小写兼容读取。
- `websiteUrl2`/`website_url_2` 全链路：类型、schema、表单、卡片、搜索、Provider serde、DAO SELECT/解码/写入守卫、deeplink 与测试字面量。
- `VisibleSidebarPanels` 与 Sidebar 过滤、批量检测侧栏开关。
- 托盘 `show_menu_on_left_click(false)`、`panel_visible`、左键四分支、`toggle_main_window` 与 `tray_left_click_never_opens_the_menu` 源码护栏。
- 跨应用导入 `ProviderImportEntry`/hooks/mapping、右键完整菜单（含置顶置底/删除）、默认顶部插入。
- tunecc Releases 链接、fork 裁剪 CI/release 与 `macos-15`、无应用内 updater、无 `stream_check` 可达链路。

不得用上游 `appSpecs` 反向改写 fork 的模型能力判据，也不得因 knip/测试重构删除 fork 仍在使用的 API。

## 数据库与 Provider DAO 终态

- 完整采纳上游数据库 WAL、proxy 热路径缓存、短查询索引、reader 隔离与 Provider DAO 改造；SCHEMA_VERSION 与上游一致为 29。
- 上游 v28→v29 为 `mcp_servers`/`skills` 幂等增加 `enabled_zcode`，全新库同样包含该列；fork 旧库与上游 v28 库迁移测试通过。
- CodeBuddy/ZCode 相关表/列/索引与上游一致；legacy Codex fork usage 恢复的迁移幂等。
- `website_url_2` 保留在共享 SELECT、行解码、UPDATE/INSERT 守卫、结构体与迁移中，列序与 `row.get` 索引一致。
- 上游新增 `Provider` 字面量补 `website_url_2: None`；fork 调用点按上游 API 签名迁移，不保留编译绕过。
- 不可读供应商行保护、原生命名同步与相关数据库测试随上游通过。

## 本地化终态（8 语种）

- `en/ja/zh-TW/zh` 接纳上游新增、改写、删除（ZCode、agy 网关/账号、完整 URL、Skills、托盘、模型过滤等）；fork 专属叶键按 pre-sync 的嵌套路径与原键序插回。
- `de/ko/ru/tr` 与 `v4.0.45` 对应文件逐字节一致，不补 fork 键。
- JSON 结构化合并保留空对象 `{}`；8 个文件按对象作用域显式查重 dup=0。
- `src/config/forkOnlyLocaleKeys.ts` 以新基线重新生成 `FORK_ONLY_LOCALE_KEYS`；`FORK_REMOVED_LOCALE_KEYS` 保持既有 5 个 `streamCheck.*`，不因上游新增 `streamCheck.hint.*` 放宽其它上游键校验。
- localeParity、localeCoverage、readmeParity、代码字面量 key 与 CJK JSX 检查通过。

## 预设与模型能力终态

- 上游预设目录的模型、域名、分类与条目全部落地；fork `hidden?: boolean` 只保留一份。
- 预设 id 仍按原数组下标编号，顺序为 map 编号 → hidden 过滤 → `filterForkPresets` 白名单过滤。
- CodeBuddy 在 fork 构建下只显示官方登录卡与自定义；`forkOfficialAllowlist.codebuddy = []`。
- ZCode 上游预设无官方条目，按既有新应用政策设置 `forkOfficialAllowlist.zcode = []`，只显示自定义。
- TeleAI、FastAIToken、APIONE、Command Code 等新第三方预设不擅自加入 fork 白名单；本机推理与官方卡的可见性只按既有用户决定处理。
- 白名单条目名与上游预设 `name` 逐字一致；过滤判定实现不重写。
- fork 模型徽章、快捷切换与 1M 行为不因上游 Auth Center/Plugins/预设新增而改变；Q1=A 的共享模型列表过滤除外。

## 更新器域终态

- 不恢复 `tauri_plugin_updater`、updater capability、自动下载 UI、UpdateContext 自动更新链或上游 Releases 安装链路。
- 保留 fork 简化 `UpdateContext.tsx`：legacy 键兼容、启动不自动检查，`lib/updater.ts` 恒返回 up-to-date。
- 上游更新检查失败提示不接入 fork 的更新检查路径；models.dev 同步失败提示按上游保留。
- 保留 `check_app_update_available` 白名单桩和关于页打开 tunecc Releases 的简化行为。
- 终态检查 updater 标识零命中（白名单桩按清单逐条说明），不得半套。

## stream_check 终态

- `commands/stream_check.rs`、模块声明、命令注册与 DAO 读取保持不存在/零命中；保留既有 schema 建表/索引，以及 pre-sync 已存在但未编译的孤儿 `services/stream_check.rs`/helper。
- 上游为该孤儿文件新增 ZCode 匹配臂可随上游保留，但不注册、不调用、不接入 fork 逐模型测试链。
- 不把上游 MCP connectivity、网络错误分类或新 proxy health check 接到 fork 逐模型测试链。
- fork connectivity 后端继续独立 reqwest+SSE 直连，不经 proxy 转发链。

## 托盘、窗口与上游账户额度终态

- 上游窗口/托盘重构完整落地，包括 agy 供应商卡片、Copilot 额度、面板高度、桌面登录同步与账号额度修复。
- fork `show_menu_on_left_click(false)`、`panel_visible`、四分支与轻量模式行为保持。
- `tray_left_click_never_opens_the_menu`、tray 相关 Rust 测试通过。
- Auth Center 账户绑定/排序隐藏/自动额度开关不改变 fork 托盘左键契约或逐模型测试入口。
- 上游 `provider_hint` 的「备注 > 托管官方账号 > 官网」优先级保持；ZCode 加入应用显示名与快照遍历。

## ZCode 与 Antigravity 集成终态

- 新 `AppId`/`AppType::ZCode` 在 fork 的穷尽匹配处全部补齐：`forkOfficialAllowlist`（空数组）、`tray::app_display_name`、`services/provider/live.rs` 写入分支、`appConfig.tsx`、`ProviderList` 的 `liveConfigManaged`、`VisibleApps`/`McpApps`/Skills/Prompts/用量/会话列表与测试字面量。
- ZCode 供应商、MCP、Skills、Prompts、会话、用量、深链接与 GLM Coding Plan 套餐按上游；不引入 updater 或 stream_check 依赖。
- agy 添加账号、`/usage` 额度、桌面登录同步、Enterprise Gateway 切换、托盘卡片与启动导入按上游；fork 不恢复被上游删除的自有 OAuth/额度链路。
- agy 不进入 fork 的模型徽章/快捷切换；上游网关默认模型副标题正常显示。

## CI、依赖与发布物料终态

- 上游 `.github/labeler.yml` 与 `.github/workflows/stale.yml` 清理随上游；`ci.yml` 保持 fork 裁剪（无 schedule/workflow_dispatch、四 job fork `if`、cargo nextest、WSL2 restore-only rust-cache 与 continue-on-error）。
- `release.yml` 保持 fork 裁剪版：Windows x64 与 macOS arm64 unsigned、tag 守卫、MSI REBOOT 断言、`macos-15`、`$dest` 不带上游 assetSuffix；不引入 Linux bundle、签名或 latest.json。
- `Cargo.toml` 保留 tunecc repository、codegen-units=1、无 updater；采纳上游本轮新增依赖。
- `pnpm-lock.yaml`/`Cargo.lock` 与 manifests 一致，不出现 updater 条目；`pnpm install --frozen-lockfile` 与 `cargo check --locked --all-targets` 通过。
- 版本四处 `package.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock` 的 cc-switch 包统一为 `4.0.45-1`。

## 检查与落地保真终态

- 前端：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`。
- 后端：`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo test --all-targets`。
- 重负载检查串行执行；本地 vitest 限 2 forks，Rust 测试限 4 threads，避免资源争用。
- 最终态提交后运行 `scripts/fidelity-v444-v445.py`，四 ref 为 `v4.0.45`、`v4.0.43`、`pre-sync-v444-v445`、`HEAD`。
- 上游方向缺失扣除 pre-sync 既有分歧后逐行归因；fork 方向缺失逐行归因。允许版本流转、fork 专属文案、刻意裁剪、被上游重构等价替代、格式化/测试拆分和无引用删除；不允许无法归因的语义丢失。
- 保真结果、重放判空、patch-id 差异、冲突停车与残余行归因记录在本轮 Spec/brief 或验证材料；计数均以最终 HEAD 现取为准。

## 文档终态

- `docs/HOW_TO_REBASE_UPSTREAM.md` §4 共享文件表按本轮实测补充，新增 v4.0.44–v4.0.45 叠加要点。
- `docs/comet/specs/upstream-sync/spec.md` 在归档时由本文件整体重写。
- 上游 release notes（v4.0.44–v4.0.45）与 whats-new 随上游；fork README.md 保留 fork 专属内容并按终态补 ZCode、agy 改造、模型过滤与完整 URL 口径。

## 交付终态

- Build/Verify 不推送、不打 tag；等待用户接受本轮验收结果。
- 用户已于 2026-12-01 授权（Q2=A）：接受结果并归档后，使用 `git push --force-with-lease origin main` 推送 fork main，并在归档提交创建、推送 annotated tag `v4.0.45-1` 触发 Release CI。
- 不创建 PR，不使用 `--force`；推送与 tag 是归档后的独立动作，不能把 SDK 归档完成当作远端交付完成。
- 用户已于 2026-12-01 选择（Q3=A）：归档完成、交付核对且 worktree 干净后，清理本轮 `sync-upstream-v444-v445` worktree/分支；主目录未跟踪文件保持不动。
