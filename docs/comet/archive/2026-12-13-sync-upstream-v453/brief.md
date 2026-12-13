# 目标

将 fork `tunecc/cc-switch` 的 `main` 从上游已发布 tag `v4.0.52` 同步到 `v4.0.53`，最终基线为 peeled commit `8f0a0e4d067040fb55416babf117e2ee35e5d48c`。按原顺序重放 `v4.0.52..main` 的 256 个 fork 提交，fork 版本号从 `4.0.52-1` 更新为 `4.0.53-1`。上游本轮功能与修复全部落地（fork 已裁剪或已移除的功能域除外），fork 全部魔改保留且可用，无丢失、无行为回归。

用户要求（原话）：继续同步上游更新，保留我们自己的修改。如果我们做的功能上游有增加了，我们你就询问一下，分析一下，看一下保留上游的还是我们自己的更好。

# 范围

## 同步区间与取证

- 目标基线：已发布 annotated tag `v4.0.53`（tag object `d200f919ec413d943fe55a996e4c005387d8d20f`），peeled commit `8f0a0e4d067040fb55416babf117e2ee35e5d48c`。
- 本轮区间：`v4.0.52..v4.0.53`，共 44 个提交、271 个文件、+15,616/−3,946；新增 23、修改 245、删除 3。
- 同步前 fork main：`8b59da186`（`chore(native): archive sync-upstream-v452`），merge-base 为 `74136b06f`（`v4.0.52^{}`）；`v4.0.52^{}..main` 共 256 个 fork 提交。
- `v4.0.53` 之后 `upstream/main` 没有未发布提交（`upstream/main` 即 `8f0a0e4d0`），本轮不存在「不纳入未发布提交」的排除项。
- 两侧共同改动 52 个文件；按基线行区间比对，同行改动只出现在版本与物料文件（`README.md` 8 处、`package.json` / `src-tauri/Cargo.toml` / `src-tauri/Cargo.lock` / `src-tauri/tauri.conf.json` 各 1 处，均为版本行或 fork 改写段），其余源码文件均为相邻或不相交区域。汇总三方合并模拟（`git merge-tree --write-tree main v4.0.53`）标记 15 个冲突文件：`CHANGELOG.md`、`README.md`、`package.json`、`src-tauri/Cargo.lock`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json`、`src-tauri/src/tray/tests.rs`、`forms/GrokBuildProviderForm.tsx`、`forms/McodeProviderForm.tsx`、`forms/ProviderForm.tsx`、`forms/ProviderPresetSelector.tsx`、`forms/shared/index.ts`、`ProviderForm.presetRows.golden.test.tsx` 及其快照、`ProviderList.test.tsx`（均位于 `src/components/providers/` 或 `tests/components/`）。
- 取证性 fetch 只允许 `git fetch upstream --tags`（不带 prune）或 `git fetch upstream tag v4.0.53`。
- 工作区：独立 worktree `.worktrees/sync-upstream-v453`，分支 `comet/sync-upstream-v453`（用户 2026-12-13 选定）；主目录未跟踪的 `scripts/clean-target.sh` 保持原样，不纳入本轮提交。
- 同步方式沿用完整 `git rebase v4.0.53`，重放全部 256 个 fork 提交，不 cherry-pick、不 merge。
- rebase 前保留安全参照：既有本地分支 `pre-sync-v450` 不动；新建 `pre-sync-v453` 指向 `8b59da186`，不推送。上一轮登记的 `pre-sync-v452` 现已不在本仓库（其指向的 `03d86bca8` 提交仍在），本轮不重建。

## 上游主题（v4.0.52–v4.0.53）

1. **官方账号独立卡片**（`e34b91cfc`、`1375752bf`）：授权中心的每个官方账号在 Claude Code、Codex、Grok Build、Antigravity、Copilot CLI、WorkBuddy、CodeBuddy 下各成一张供应商卡（沿用 Qoder 模型）；登录或导入时自动建卡并参与云同步；账号不在本机（或属于另一 WorkBuddy 版本）的卡在列表与托盘中隐藏而不删除；账号增删只在授权中心；已绑定的官方卡不能从列表或编辑表单删除、改绑；选择官方预设跳转授权中心（Codex 与 WSL 配置目录下的 Claude 保留表单内路径）；启动与每次账号列表加载时，把指向隐藏账号卡的「当前卡」指针迁到原生登录官方卡。后端新增 `services/provider/official_account_cards.rs`、`commands/official_cards_sync.rs`，前端新增 `shared/OfficialAccountManaged.tsx`、`shared/ManagedBoundAccountLine.tsx`。
2. **按供应商的上游流式覆盖**（`a473a6aab`）：`ProviderMeta.upstream_stream_mode`（`upstreamStreamMode`，`stream` / `nonStream`），本地路由只改发往上游的请求形态，成功后按上游线路协议还原客户端要的形态；新增 `proxy/upstream_stream_mode.rs`、`UpstreamStreamModeField.tsx`、`providerForm.upstreamStreamMode*` 文案。
3. **Grok Build**（`0f72ad485`、`80ffe91ae`、`8850c6cdc`）：官方卡的编辑页获得与 Codex/Gemini 官方卡同款的 config.toml 编辑器（改动经编辑器保存链路写进 `~/.grok/config.toml`，按语法校验）；「切到 Grok 官方保留用户 `config.toml`」的后端落盘逻辑在 `v4.0.52` 已存在，本轮只补三条回归测试；代理为 Chat/Anthropic 上游合成 Responses SSE 时补单调 `sequence_number` 与字符串错误码，并为第三方 Responses 上游补 `function_call.arguments` 与缺失的 `sequence_number`。
4. **Codex**（`3a6a0ab6d`、`4b5fb3e15`、`5f077d8f8`、`c73c633b1`、`60b157544`、`dfb84fd59`、`34b2d9603`）：保留用户自选的 `model_provider` id（只有 CC Switch 自有 id 才写 `custom` 并退役）；跟踪 0.177（OAuth 请求声明 0.177.3、`gcp` 视为内置 provider）；「切换后旧会话只读」文案改写；Linux 回退 ChatGPT 桌面版 `.deb` 内置 CLI；Chat→Responses 消息打 `commentary`/`final_answer`；系统托管的 `node_repl` 与 `computer-use` 不进 MCP 同步；官方上游点名被拒 `cmp_` 项时替换 compaction。
5. **MCP**（`75272b3ff`、`f6e583cc9`、`ee48eff08`）：导入前发现未托管的本地 MCP 服务器（`McpDiscoveryImportDialog`、`scan_unmanaged_mcp_servers` 命令、发现与导入共用 `MCP_IMPORT_APPS`）；OpenCode v2 读写 `mcp.servers`（原生条目优先、跳过保留键）。
6. **会话**（`deb12b5c6`、`415551575`）：会话大纲新增「仅章节」视图；首屏加载时各应用计数显示加载态而不是「无会话」。
7. **Claude 与代理**（`0aba09f44`、`a0df1eabe`、`3a2559217`、`86f760a9a`、`7c69ecbf7`）：未绑号 Claude 官方卡优先显示 Claude Code 缓存在 `.claude.json` 的套餐名；识别 adaptive-thinking 与 OpenRouter「reasoning is mandatory」拒绝并做一次 `thinking:disabled` 重试；safeguards 透传测试；流式 message start 带 content。
8. **供应商列表、表单与无障碍**（`c30eb4080`、`c91b52a74`、`782f2b87f`）：全屏面板遮挡时屏蔽隐藏列表的 Cmd/Ctrl+F；OpenCode 空白模型显示名回退为模型 ID；共享控件补键盘导航与读屏名称（`IconButton` 的 `label`、`Switch`、`SelectTrigger` 原生 label 等）。
9. **应用、工具与其他修复**（`32607bfbb`、`3db0531db`、`a76caf818`、`7a58baecc`、`8e137c6bc`、`662e21c58`、`fbfddb8cb`）：`.cc-switch` 目录权限设为 0700；Scoop 安装的 CLI 改用 `scoop update` 升级；Windows 下工具搜索路径使用原生分隔符；应用名更名 CodeBuddy CLI（侧栏、托盘、应用页、安装列表、后端报错与 8 份 README，账号级名称不变）；WorkBuddy / CodeBuddy 额度到期视图传入实时 `now`；AGY 快速切换账号不记录陈旧额度；火山 Agent Plan / Coding Plan 按卡片 base URL 选择查询接口。
10. **预设与定价**（`ea47bb832`、`5a402b226`、`fe60b3a3e`、`2a95eae4e`、`a27869569`）：WorkBuddy 新增 AICodeMirror 与 AWS Bedrock（API Key）两条 Chat Completions 预设；APINebula / PackyCode / 9527CODE / AICodeMirror / RunAPI 五家赞助商迁到新域名；GPT-6.3 Astra、Codex Fast（2×）、超 272K 长上下文计价与 Codex 会话行一次性重定价；Qwen4 35B-A3B 定价；模型名排序不区分大小写。
11. **CI 与发布物料**（`9c1d7091e`、`8d4d9bb88`、`1f287a669`、`cc75459ec`、`8f0a0e4d0`）：Windows 安装包元数据（`bundle.publisher` / `homepage` / `copyright` / `category` / `shortDescription` / `longDescription`，WiX 模板把注册表命名空间固定为 `Software\ccswitch\<product name>` 以保住既有安装的 `INSTALLDIR`）；`ci.yml` 的 `macos_full` 登记 `src-tauri/src/config.rs`；`labeler.yml` 改用 `pull_request_target` 并新增 `.github/policies/`；CHANGELOG、三语 release notes、`whats-new/4.0.53.json`。无 schema 升级（`SCHEMA_VERSION` 保持 31）、无新增依赖。

## 功能交集调查结论

按目标对象、执行链路、UI 入口核对。fork 专属标识与边界词 45 个在上游全量 diff（`git diff v4.0.52^{} v4.0.53^{}`）中零命中：`__CCS_FORK_BUILD__`、`IS_FORK_BUILD`、`__CCS_DEV_PANEL__`、`DevPanel`、`forkOfficialAllowlist`、`forkPresetFilter`、`filterForkPresets`、`ProviderImportEntry`、`useProviderImportApply`、`providerImport`、`ModelQuickSwitch`、`providerModelUtils`、`providerModelIds`、`extractModelBadgeForProvider`、`ConnectivityBadge`、`ConnectivityTestDialog`、`ConnectivityDetailDialog`、`useConnectivityProbe`、`useConnectivityTest`、`connectivity_test`、`connectivityProbe`、`quickMoveTop`、`quickMoveBottom`、`applyQuickSort`、`visibleSidebarPanels`、`visible_sidebar_panels`、`batchTest`、`toggle_main_window`、`handle_tray_icon_event`、`show_menu_on_left_click`、`native_menu_on_left_click`、`CLAUDE_CODE_AUTO_MODE_MODEL`、`CLAUDE_CODE_AUTO_MODE_SERVER`、`quickSetSuccessWithReview`、`balanceUsedUp`、`stream_check`、`tauri_plugin_updater`、`updater_builder`、`install_update_and_restart`、`codegen-units`、`website_url_2`、`websiteUrl2`、`SearchableModelPicker`、`website-links`、`cross-app`。fork 的高频魔改文件被上游触碰的即上述 52 个共享文件，源码侧没有同行改动。

- **直接重复功能：本轮未发现。**
- **官方账号独立卡片 ≠ fork 卡片改动**：上游改的是官方卡的建卡、隐藏、禁删与表单账号段；fork 的右键完整菜单复用上游 `ProviderMenuItems`，禁删/禁改绑与「已绑定官方卡不出复制入口」的口径随之继承，fork 新增的只有置顶/置底两项；连通性入口对 `category === "official"` 一律隐藏，模型徽章/快捷切换入口按应用判定、行为与现有的未绑定官方卡一致，双官网链接读的是 fork 自己的 `website_url_2` 列，都不依赖官方卡结构。上游删掉的 `CodebuddyOfficialAccountField` / `WorkBuddyOfficialSection` / `ManagedAccountSelect` 被 `OfficialAccountManaged` / `ManagedBoundAccountLine` 取代，fork 在对应表单只有跨应用导入入口，叠加到上游新结构。
- **Grok 官方配置编辑器 ≠ fork 快捷切换**：上游给官方卡的编辑页加了通用的 config.toml 编辑器，并只补了「切到官方保留用户文件」的回归测试，后端落盘逻辑在 `v4.0.52` 已存在；fork 快捷切换只调用 `providersApi.update` 改写供应商行里的 `settingsConfig`，不进入官方落盘与编辑器保存链路，两者并存、不合流。
- **WorkBuddy 新预设 ≠ fork 白名单扩充**：AICodeMirror / AWS Bedrock 是第三方厂商预设，按既有 `filterForkPresets("workbuddy", …)` 过滤（同 v4.0.50 轮 73 条 Chat Completions 预设的口径），`forkOfficialAllowlist` 本轮零改动；五家赞助商域名迁移不涉及白名单内的任何条目。
- **安装包元数据随上游**：`bundle.publisher` 等 6 个键、WiX 模板的注册表命名空间固定按上游落地。fork 的 `productName` 与 `identifier` 历来与上游一致、只靠版本后缀区分，厂商名保持一致可以让上游安装原地升级到 fork 构建；`createUpdaterArtifacts: false` 与无 updater 插件保持。
- **应用更名 CodeBuddy CLI**：fork 构建同步显示新名称；fork README 第 2 节表格与说明中的应用名随之更名，「CodeBuddy IDE」用量来源名不变。
- **MCP 未托管服务器发现 ≠ fork 跨应用供应商导入**：前者导入 MCP 服务器，后者导入供应商卡，入口与数据对象不同。
- **X11 托盘面板几何 ≠ fork 左键契约**：上游只动 `linux_window_geometry.rs` 与 `tray_panel.rs` 的窗口尺寸，fork 的左键四分支在 `tray::handle_tray_icon_event`，`tray.rs` 两侧改动不相交。
- **`endpointTest.removeEndpoint` ≠ fork 连通性测试**：是上游测速端点的删除入口文案，不是供应商连通性测试。
- **共享控件无障碍契约**：上游把 `SelectTrigger` 的 props 收紧为必须带 `aria-label` / `aria-labelledby` / `id` 之一，并新增带必填 `label` 的 `IconButton`。扫描 fork 触碰过的 158 个源文件，未命名的 `<SelectTrigger>` 只有两处（`ClaudeFormFields.tsx`、`ClaudeDesktopProviderForm.tsx`），都是上游自有代码且上游已自行补齐；fork 自有组件无需为此改动，rebase 后以 `pnpm typecheck` 复核。
- **上游签名与类型变化**：`ProviderMeta` 新增 `upstream_stream_mode`、`TrayAccountLabels` 新增两个字段、`mcp::*.import` 多一个 `selection` 参数、`Route::Custom` 新增 `id`，并删除 `AgyAccountSelect` / `ClaudeAccountSelect` / `GrokAccountSelect` / `useManagedAccounts` 等导出。fork 侧若有未带 `..Default::default()` 的结构体字面量或对这些导出的引用，按上游新签名适配，不改 fork 行为。
- **既有分歧备忘（非本轮引入，本轮不处理）**：fork 快捷切换对 grokbuild 读写的是 TOML 顶层 `model`，而上游在 `v4.0.52` 就用 `[models] default` 选择 Grok Build 的 profile；本轮上游没有改动这一点，交付时提请用户决定是否另开 change。
- 若完整 rebase 中发现本表未覆盖的直接功能重叠，暂停实现并向用户展示保 fork、取上游、混合三种方案，等待明确选择。

## 目录结构

### 新建

- 本 change 正式产物：`docs/comet/changes/sync-upstream-v453/{brief.md,specs/upstream-sync/spec.md,replay-map.tsv}`。
- 落地保真脚本 `scripts/fidelity-v453.py`，四 ref 为 `v4.0.53` / `v4.0.52` / `pre-sync-v453` / `HEAD`，沿用原始文本行多重集差集口径。
- 随上游落地的 23 个新增文件：`.github/policies/{README.md,pr-triage.json}`、`docs/release-notes/v4.0.53-{zh,en,ja}.md`、`src/whats-new/4.0.53.json`、`src-tauri/src/commands/official_cards_sync.rs`、`src-tauri/src/services/provider/official_account_cards.rs`、`src-tauri/src/proxy/{upstream_stream_mode.rs,upstream_stream_mode/tests.rs,tests_upstream_stream_mode.rs,usage/codex_pricing.rs}`、`src-tauri/src/services/session_usage_codex/reprice.rs`、`src-tauri/tests/integration/mcp_discovery.rs`、`src/components/mcp/McpDiscoveryImportDialog.tsx`、`src/components/providers/forms/UpstreamStreamModeField.tsx`、`src/components/providers/forms/shared/{ManagedBoundAccountLine.tsx,OfficialAccountManaged.tsx}`、`tests/components/{AccessibleControlNames.test.tsx,AccountQuota.creditExpiry.test.tsx,AddProviderDialog.officialAuth.test.tsx,SyncSettingsAccessibleNames.test.tsx}`、`tests/lib/mcpDiscoveryLocales.test.ts`。

### 修改

- 重放全部 256 个 fork 提交；52 个共享文件按 `docs/HOW_TO_REBASE_UPSTREAM.md` §3/§4 合并。
- 版本：`package.json`、`Cargo.toml`、`Cargo.lock`、`tauri.conf.json` 终态统一 `4.0.53-1`。
- 后端：`tray.rs` / `tray/tests.rs`（非本机账号卡隐藏 + CodeBuddy CLI 更名，fork 左键契约与无 updater 保持）、`lib.rs`（`.cc-switch` 0700、启动账号卡同步、`scan_unmanaged_mcp_servers` 注册，fork 无 updater / 左键 / connectivity 注册保持）、`commands/{mod.rs,misc.rs}`、`settings.rs`、`provider.rs`（`upstream_stream_mode`）、`database/{schema.rs,dao/providers.rs}`（定价种子与 `website_url_2` 列清单、UPDATE 守卫并存）、`services/provider/mod.rs`、`proxy/forwarder.rs` 及其测试。
- 前端：`App.tsx`、`ProviderCard.tsx`、`ProviderList.tsx`、`AddProviderDialog.tsx`、表单 `ProviderForm.tsx` / `ProviderPresetSelector.tsx` / `GrokBuildProviderForm.tsx` / `McodeProviderForm.tsx` / `ClaudeFormFields.tsx` / `ClaudeDesktopProviderForm.tsx` / `CodebuddyProviderForm.tsx` / `CopilotProviderForm.tsx` / `KimiProviderForm.tsx` / `WorkBuddyProviderForm.tsx` / `shared/index.ts`、`config/appConfig.tsx`、6 个预设文件、`types.ts`、8 个 locale 与相关测试。
- 安装包：`tauri.conf.json` 接受上游 `bundle` 元数据 6 键，`src-tauri/wix/per-user-main.wxs` 随上游。
- CI：`.github/workflows/ci.yml` 接受上游 `macos_full` 登记的两行（上游把 `src-tauri/src/config.rs` 列了两次，按上游原样落地）；`labeler.yml` 与 `.github/policies/` 随上游；fork 独立 WSL2 job（`continue-on-error`）、nextest、裁剪发布范围不变。
- fork 文档：更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4（新增 4.25 小节）与 README fork 差别清单（新增第 20 节，第 2 节应用名更名）；`forkOnlyLocaleKeys.ts` 按 v4.0.53 复核。

### 删除

- 上游本轮删除 3 个文件，随上游删除：`forms/CodebuddyOfficialAccountField.tsx`、`forms/WorkBuddyOfficialSection.tsx`、`forms/shared/ManagedAccountSelect.tsx`。
- 上游删除 locale 键 `codex.followCodexLoginDescription`：fork `ProviderCard.tsx` / `ProviderForm.tsx` 中的引用随上游改写，终态零引用。
- fork 已删除的 updater 与 `stream_check` 可达链路不得被重放带回。

### 明确不建

- 不创建 PR；Build/Verify 不执行 push 或打 tag。
- 不做同步之外的功能开发，不修改 `scripts/clean-target.sh`。
- 不扩充预设白名单，不把 fork 的模型徽章/快捷切换/连通性入口扩展到新增的官方账号卡。

# 非目标

- 不纳入 `v4.0.53` 之后 `upstream/main` 的未发布提交（当前为 0 个）。
- 不恢复 fork 已移除的应用内 updater 与 `stream_check`。
- 不扩展 fork 功能范围（不扩充预设白名单，不为官方账号卡新增 fork 专属入口）。
- 不调整安装包身份：不改 `productName`、`identifier`，不把 `bundle` 元数据改写成 fork 自有厂商信息。
- 不处理与本同步无关的 fork 新需求。

# Open questions

无未决问题。本轮调查未发现上游重复实现 fork 已有功能，不需要「保留上游 / 保留 fork / 混合」的选择。

# 交付步骤（验收通过并归档之后，需用户授权，不属于验收项）

1. 在 worktree 内执行 `git push --force-with-lease=refs/heads/main:8b59da186c5d815e82502f50280a408287672c00 origin HEAD:refs/heads/main`，不使用 `--force`。
2. 创建并推送 annotated tag `v4.0.53-1`，指向归档提交；tag 推送触发 fork Release CI。
3. 交付后核对远端 main 与 tag peeled 指向，并在主工作区同步 main，把结果回报用户。

# 验收示例

- A1: 同步基线与重放完整：候选分支与 `v4.0.53^{}` 的 merge-base 为 `8f0a0e4d0`；256 个 fork 提交按原顺序重放，判空丢弃逐个登记，patch-id 差异逐条归因于 `replay-map.tsv`。
- A2: fork 魔改保留：`IS_FORK_BUILD`、白名单/过滤器、DevPanel、connectivity 前后端与命令注册、模型徽章/快捷切换、`websiteUrl2` 全链路、`VisibleSidebarPanels`、托盘左键契约、跨应用导入、右键菜单与顶部插入、Claude 自动审查模型同步均存在且回归检查通过。
- A3: 上游 v4.0.52–v4.0.53 能力落地：官方账号独立卡片（含非本机账号卡隐藏、启动同步、当前卡迁移）、按供应商上游流式覆盖、Grok 官方切换与官方配置编辑器、Codex provider id / 0.177 / 会话文案 / Linux 桌面版 CLI 回退 / MCP 系统托管项排除、MCP 未托管本地服务器发现与 OpenCode v2 `mcp.servers`、会话「仅章节」与首屏加载态、Claude 缓存套餐名与 thinking 拒绝重试、隐藏列表搜索快捷键屏蔽、OpenCode 空显示名回退、共享控件无障碍名称、`.cc-switch` 0700、Scoop 升级、Windows 路径分隔符、CodeBuddy CLI 更名、额度与定价修复均在上游实现位置落地。
- A4: 功能交集处理正确：本轮已确认无直接重复；rebase 中出现未覆盖的直接重叠时，未取得用户决定前不得替换。
- A5: 更新器域保持 fork 现状：不复活 updater 插件/依赖/命令/托盘菜单项/面板下载按钮；`createUpdaterArtifacts` 保持 `false`；`commands/settings.rs`、`lib/api/settings.ts`、`tray.rs`、`TrayPanel.tsx` 中 updater 相关符号零命中。
- A6: `stream_check` 保持不可达。
- A7: 本地化：上游 8 个 locale 各 +36/−1 键落地，`codex.followCodexLoginDescription` 删除后零引用；fork 专属键不丢、键序保持，`forkOnlyLocaleKeys.ts` 按 v4.0.53 以 en.json 差集重算，各 locale 作用域查重 dup=0；`de/ko/ru/tr` 与 `v4.0.53` 逐字节一致。
- A8: 数据库与设置：保持 `SCHEMA_VERSION = 31`；新增 `ProviderMeta.upstream_stream_mode` 落地，fork `website_url_2` 的 SELECT 列清单与 UPDATE 守卫不变；fork `visible_sidebar_panels` 等持久化字段不变。
- A9: 托盘：fork `set_show_menu_on_left_click(false)` 与四分支保持，`tray_left_click_never_opens_the_menu` 通过；上游 X11 面板几何与非本机账号卡隐藏落地。
- A10: 供应商卡片与列表：上游官方账号独立卡片落地；fork 右键完整菜单在已绑定官方卡上沿用上游 `ProviderMenuItems` 的禁删/禁改绑口径，置顶/置底、模型徽章、快捷切换、连通性入口、双官网链接、顶部插入保持。
- A11: CI 与物料：`Cargo.toml` 保持 tunecc repository、`codegen-units = 1`、无 updater；`tauri.conf.json` 接受上游 `bundle` 元数据 6 键并保持 `createUpdaterArtifacts: false` 与无 updater 插件；先无锁 `cargo check --all-targets` 剪枝 lock，再 `--locked` 确认；四处版本均为 `4.0.53-1`；`ci.yml` 接受上游两行且 fork 独立 WSL2 job 语义不变。
- A12: 全量检查通过：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`、`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked --all-targets`；重负载串行，vitest 限 2 forks、Rust 测试限 4 threads；共享 node_modules 缺 picomatch 导致的 `ciWorkflow.test.ts` 环境失败按既有口径排除并列为风险。
- A13: 落地保真：运行 `scripts/fidelity-v453.py`，上游侧与 fork 侧缺失逐行归因，无非预期残余。
- A14: 更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4（新增 4.25）与 README fork 差别清单（新增第 20 节、第 2 节应用名更名），与本轮终态一致。
- A15: Build/Verify 不推送、不打 tag：验收期间 `origin/main` 仍为 `8b59da186`，不存在 `v4.0.53-1` tag。
