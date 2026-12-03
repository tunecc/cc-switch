# 完整目标规格：upstream-sync（v4.0.47 轮）

> 本文件描述 `sync-upstream-v446-v447` 完成后的 upstream-sync 完整状态。归档时用它整体重写 `docs/comet/specs/upstream-sync/spec.md`。上一轮完整状态保存在 `docs/comet/archive/2026-12-01-sync-upstream-v444-v445/`。

## 概述

fork `tunecc/cc-switch` 保持可干净 rebase 到上游已发布版本之上的同步状态。本轮将 main 从 `v4.0.45` 推进到 `v4.0.47`，peeled 基线为 `95d4ce7bfdd1814b239ec8961d6dd29cc69e4945`，fork 版本从 `4.0.45-3` 更新为 `4.0.47-1`。

同步前 `v4.0.45..main` 的 240 个 fork 提交按原顺序重放，不 cherry-pick、不 merge；上游 71 个提交、260 个文件（+18,881/−2,700）的变更全部落地，但 fork 已明确关闭的 updater、stream_check、Linux release 裁剪域不恢复。同步后保留 fork 全部自有功能与用户可见行为。

## Git 与重放终态

- 候选分支的 merge-base 与 `v4.0.47^{}` 精确等于 `95d4ce7bf`。
- `v4.0.47..候选分支` 只包含重放后的 fork 作者提交、本轮同步/文档/归档提交与 Comet 正式产物。
- 安全参照 `pre-sync-v446-v447` 指向同步前 `4444bede8fd869bde6d93c43b68a5031760f3644`，仅本地保存，不推送。
- 240 个同步前提交的主题序列与 pre-sync 一致；被 Git 判空丢弃的提交逐个登记；patch-id 差异只允许归类为冲突停车、仅上下文位移或被上游同名实现消化。
- `.comet/config.yaml` 在 rebase 中途若被历史提交改回旧内容，从 `ORIG_HEAD` 恢复并纳入提交；终态与同步前一致。
- 只锁已发布 tag，不纳入 `v4.0.47` 后 `upstream/main` 的 24 个提交；取证 fetch 不使用 prune。

## 上游能力与修复终态

以下能力保持上游实现位置、数据模型与 UI 入口，不额外复制一套 fork 版本：

1. **Antigravity 路由/故障转移/聚合**：agy 接入本地代理与 route/failover/stack 模式；按 genai/openai 协议限制队列和聚合成员；官方卡、无 Key 卡与自定义 CA 卡按上游限制不能路由；请求与用量记录遵循上游链路。
2. **Antigravity 模型选项**：显示名、上下文窗口、输出上限、思考等级变体、默认档位、图片输入与自定义请求头；models.dev 自动补全；保存前校验上下文/输出组合。
3. **Antigravity 账号与额度**：桌面版登录、Windows 终端退出/关窗立即结束、官方卡默认查询额度、非当前账号与失败快照处理、托盘按应用页顺序显示并拆分 Gemini/Claude 的 5 小时和每周额度。
4. **Codex 每模型 Fast/Lite**：模型目录每行独立保存 `fast`/`lite`，替换卡片级「保留官方 Fast 档」开关；官方 Fast 迁移、聚合生效与 Lite 历史推理计量按上游。
5. **云同步加密**：WebDAV/S3 可选 AES-256-GCM 客户端加密，处理密钥缺失/不匹配、明文覆盖确认与旧版本兼容。
6. **用量统计**：热力图原地详情与 Shift 日期范围、CodeBuddy IDE 插件用量、THB、长附件耗时恢复、每小时桶包含结束时刻。
7. **授权中心**：不再自动收录未添加登录；被换下的未收录登录本机 stash；Claude/WorkBuddy/agy 的显式收录与恢复按上游。
8. **Skills**：已安装/仓库/skills.sh 三页签与统一工具栏；批量开关仅回滚失败单元；仓库刷新与状态查询优化。
9. **托盘与面板**：应用顺序跟随应用页；紧凑短标签、进度条对齐、agy 每周额度独立行；问题图标/提示只在变化时更新。
10. **供应商与查询**：页面重新聚焦时刷新供应商列表、跨页额度缓存失效、OpenClaw 编辑新增模型注册、OMO 删除/停用/切换失败回滚、WorkBuddy 保留图片模型。
11. **代理与终端**：Gemini 中途系统消息降级、Claude 响应模型名回写、Codex 聚合会话请求头保留、全局代理覆盖终端/工具安装/MCP/登录、Windows 临时设置文件名 ASCII 化。
12. **预设与物料**：Codex Gemini 官方预设、TeleAI 更名 XingChenAGI、预设可选排序权重；CI 后端检查分层与 macOS 右键菜单本地化。
13. **数据库**：schema v29→v30，为 `proxy_config` 增加 agy 行并保留既有应用配置。
14. **既有能力保持**：ZCode、CodeBuddy、Copilot、Grok 套餐、Claude Desktop 完整 URL、Skills 缓存、模型列表过滤、IME、代理安全、Apps 工具链、密度与本地化等上一轮能力继续有效。

每项由上游新增/更新测试或本轮新增回归覆盖；fork 不把同名功能迁移到另一入口。

## 功能交集判定终态

- 以目标对象、执行链路、UI 位置三个维度判断是否同一用户可见功能；功能名或关键词相同不等于同域。
- 本轮未发现上游新增与 fork 已有功能直接重复的实现。
- Codex 每模型 Fast/Lite 编辑 `modelCatalog` 速度档与 Lite 协议；fork 模型快捷切换编辑供应商当前模型与 Claude `[1M]`。两者均保留，不互相覆盖。
- 授权中心显式收录管理 CLI 登录账号；fork 跨应用导入从其他已启用应用预填供应商配置。两者均保留。
- 上游预设排序权重只改变展示顺序；fork 仍在原数组下标编号后执行 hidden/白名单过滤。
- 上游托盘应用顺序与紧凑额度布局落地；fork `show_menu_on_left_click(false)`、`panel_visible` 和四分支保持。
- WorkBuddy 按上游例外保留图片模型；fork 其他模型列表消费者继续接受共享过滤行为。
- OMO 当前指针与回滚修复无 fork competing 实现，直接采纳。
- `ProviderForm`/`ProviderCard`/`ProviderList`/`tray.rs`/`SettingsPage`/`App.tsx`/locale/数据库等同文件相邻改动取上游结构，叠加 fork 字段、插槽与行为。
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
- tunecc Releases 链接、fork 裁剪 CI/release 与 `macos-15-intel`、无应用内 updater、无 `stream_check` 可达链路。

不得用上游 `appSpecs` 反向改写 fork 的模型能力判据，也不得因 knip/测试重构删除 fork 仍在使用的 API。

## 数据库与 Provider DAO 终态

- 完整采纳上游数据库迁移与 Provider DAO 改造；SCHEMA_VERSION 与上游一致为 30。
- 上游 v29→v30 为 `proxy_config` 增加 agy 行并扩展 CHECK；全新库与 v29 库迁移测试通过，既有应用配置保留。
- `website_url_2` 保留在共享 SELECT、行解码、UPDATE/INSERT 守卫、结构体与迁移中，列序与 `row.get` 索引一致。
- 上游新增 `Provider` 字面量补 `website_url_2: None`；fork 调用点按上游 API 签名迁移，不保留编译绕过。
- 不可读供应商行保护、原生命令同步与相关数据库测试随上游通过。

## 本地化终态（8 语种）

- `en/ja/zh-TW/zh` 接纳上游新增、改写、删除（agy 路由/模型选项、Fast/Lite、同步加密、热力图、Skills、托盘、Auth Center 等）；fork 专属叶键按 pre-sync 的嵌套路径与原键序插回。
- `de/ko/ru/tr` 与 `v4.0.47` 对应文件逐字节一致，不补 fork 键。
- JSON 结构化合并保留空对象 `{}`；8 个文件按对象作用域显式查重 dup=0。
- `src/config/forkOnlyLocaleKeys.ts` 以新基线重新生成 `FORK_ONLY_LOCALE_KEYS`；`FORK_REMOVED_LOCALE_KEYS` 保持既有 5 个旧 `streamCheck.*`，不因上游新增键放宽其它校验。
- localeParity、localeCoverage、readmeParity、代码字面量 key 与 CJK JSX 检查通过。

## 预设与模型能力终态

- 上游预设目录的模型、域名、分类、排序权重与条目全部落地；fork `hidden?: boolean` 只保留一份。
- 预设 id 仍按原数组下标编号，顺序为 map 编号 → hidden 过滤 → `filterForkPresets` 白名单过滤；上游 `PRESET_SORT_WEIGHTS` 只影响展示排序。
- CodeBuddy 在 fork 构建下只显示官方登录卡与自定义；ZCode 只显示自定义；新第三方预设不擅自加入 fork 白名单。
- 白名单条目名与上游预设 `name` 逐字一致；过滤判定实现不重写。
- Codex 每模型 Fast/Lite 与 Claude 1M、fork 模型徽章/快捷切换并存，互不覆盖。
- WorkBuddy 按上游例外不过滤图片模型；其他应用继续执行共享非对话模型过滤。

## 更新器域终态

- 不恢复 `tauri_plugin_updater`、updater capability、自动下载 UI、UpdateContext 自动更新链或上游 Releases 安装链路。
- 保留 fork 简化 `UpdateContext.tsx`：legacy 键兼容、启动不自动检查，`lib/updater.ts` 恒返回 up-to-date。
- 上游更新检查失败提示不接入 fork 的更新检查路径；models.dev 同步失败提示按上游保留。
- 保留 `check_app_update_available` 白名单桩和关于页打开 tunecc Releases 的简化行为。
- 终态检查 updater 标识零命中（白名单桩按清单逐条说明），不得半套。

## stream_check 终态

- `commands/stream_check.rs`、模块声明、命令注册与 DAO 读取保持不存在/零命中；保留既有 schema 建表/索引，以及 pre-sync 已存在但未编译的孤儿文件。
- 上游为孤儿文件新增匹配臂可随上游保留，但不注册、不调用、不接入 fork 逐模型测试链。
- 不把上游 MCP connectivity、网络错误分类或新 proxy health check 接到 fork 逐模型测试链。
- fork connectivity 后端继续独立 reqwest+SSE 直连，不经 proxy 转发链。

## 托盘、窗口与上游账户额度终态

- 上游窗口/托盘重构完整落地，包括应用页顺序、紧凑额度、agy 每周额度、官方卡默认额度与问题提示优化。
- fork `show_menu_on_left_click(false)`、`panel_visible`、四分支与轻量模式行为保持。
- `tray_left_click_never_opens_the_menu`、tray 相关 Rust 测试通过。
- Auth Center 显式收录/stash 不改变 fork 托盘左键契约或逐模型测试入口。
- 上游 `provider_hint` 的「备注 > 托管官方账号 > 官网」优先级保持；agy 路由/聚合供应商条目按上游展示。

## Antigravity、Codex 与同步加密终态

- agy route/failover/stack、协议限制、模型选项、思考变体、图片输入、请求头、桌面登录与官方额度按上游。
- agy 不进入 fork 的模型徽章/快捷切换；上游卡片接口地址与账号行按上游显示。
- Codex `modelCatalog.models[].fast/lite` 随目录往返保存；旧 `officialSpeedTiers` 卡片开关按上游迁移；聚合与 Lite 计量按上游。
- WebDAV/S3 `encryptionKey` 仅存本机；上传前 AES-256-GCM 加密，下载按密钥解密；远端加密状态与密钥不一致保护按上游。
- 同步加密不改变 fork 的本地数据库 schema 迁移或 `website_url_2` 语义。

## CI、依赖与发布物料终态

- 接受上游 backend 检查分层；`ci.yml` 保持 fork 裁剪（无 schedule/workflow_dispatch、四 job fork `if`、cargo nextest、WSL2 restore-only rust-cache 与 continue-on-error）。
- `release.yml` 保持 fork 裁剪版：Windows x64 与 macOS arm64 unsigned、tag 守卫、MSI REBOOT 断言、`macos-15-intel`、`$dest` 不带上游 assetSuffix；不引入 Linux bundle、签名或 latest.json。
- `Cargo.toml` 保留 tunecc repository、codegen-units=1、无 updater；采纳上游本轮新增依赖。
- `pnpm-lock.yaml`/`Cargo.lock` 与 manifests 一致，不出现 updater 条目；`pnpm install --frozen-lockfile` 与 `cargo check --locked --all-targets` 通过。
- 版本四处 `package.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock` 的 cc-switch 包统一为 `4.0.47-1`。

## 检查与落地保真终态

- 前端：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`。
- 后端：`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo test --all-targets`。
- 重负载检查串行执行；本地 vitest 限 2 forks，Rust 测试限 4 threads，避免资源争用。
- 最终态提交后运行 `scripts/fidelity-v446-v447.py`，四 ref 为 `v4.0.47`、`v4.0.45`、`pre-sync-v446-v447`、`HEAD`。
- 上游方向缺失扣除 pre-sync 既有分歧后逐行归因；fork 方向缺失逐行归因。允许版本流转、fork 专属文案、刻意裁剪、被上游重构等价替代、格式化/测试拆分和无引用删除；不允许无法归因的语义丢失。
- 保真结果、重放判空、patch-id 差异、冲突停车与残余行归因记录在本轮 Spec/brief 或验证材料；计数均以最终 HEAD 现取为准。

## 文档终态

- `docs/HOW_TO_REBASE_UPSTREAM.md` §4 共享文件表按本轮实测补充，新增 v4.0.46–v4.0.47 叠加要点。
- `docs/comet/specs/upstream-sync/spec.md` 在归档时由本文件整体重写。
- 上游 release notes（v4.0.46–v4.0.47）与 whats-new 随上游；fork README.md 保留 fork 专属内容并按终态补充 agy 路由/模型选项、Fast/Lite、同步加密、Skills 三页签与托盘布局口径。

## 交付终态

- Build/Verify 不推送、不打 tag；等待用户接受本轮验收结果。
- 用户已于 2026-12-03 授权：接受结果并归档后，使用 `git push --force-with-lease origin main` 推送 fork main，并在归档提交创建、推送 annotated tag `v4.0.47-1` 触发 Release CI。
- 不创建 PR，不使用 `--force`；推送与 tag 是归档后的独立动作，不能把 SDK 归档完成当作远端交付完成。
- 主目录未跟踪文件保持不动；本轮 worktree/分支的清理在交付完成后根据现场状态另行确认，不在未授权时删除。
