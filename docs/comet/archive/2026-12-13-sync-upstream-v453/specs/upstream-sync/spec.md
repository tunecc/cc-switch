# 完整目标规格：upstream-sync（v4.0.53 轮）

> 本文件描述 `sync-upstream-v453` 完成后的 upstream-sync 完整状态。上一轮完整状态保存在 `docs/comet/archive/2026-12-11-sync-upstream-v452/`。

## 概述

fork `tunecc/cc-switch` 保持可干净 rebase 到上游已发布版本之上的同步状态。本轮将 main 从 `v4.0.52` 推进到 `v4.0.53`，peeled 基线为 `8f0a0e4d067040fb55416babf117e2ee35e5d48c`，fork 版本从 `4.0.52-1` 更新为 `4.0.53-1`。

同步前 `v4.0.52..main` 的 256 个 fork 提交按原顺序重放，不 cherry-pick、不 merge；上游 44 个提交、271 个文件（+15,616/−3,946）的变更全部落地，fork 已明确关闭的 updater、stream_check、Linux release 裁剪域不恢复。同步后保留 fork 全部自有功能与用户可见行为。

## Git 与重放终态

- 候选分支的 merge-base 与 `v4.0.53^{}` 精确等于 `8f0a0e4d0`。
- `v4.0.53..候选分支` 只包含重放后的 fork 作者提交、本轮同步/文档/归档提交与 Comet 正式产物。
- 安全参照 `pre-sync-v453` 指向同步前 `8b59da186`，仅本地保存，不推送。
- 256 个同步前提交按原顺序重放；判空丢弃逐个登记，patch-id 差异逐条归因于 `replay-map.tsv`（冲突停车叠加、locale 联合解析、overlay 被上游现行文本取代、版本流转）。实测 `replay-map.tsv` 256 行：patch-id 241 个相同、15 个不同、判空丢弃 0；15 个差异中 12 个为冲突停车叠加、3 个仅上下文位移。
- 只锁已发布 tag；`v4.0.53` 之后 `upstream/main` 没有未发布提交；取证 fetch 不使用 prune。

## 上游能力与修复终态

以下能力保持上游实现位置、数据模型与 UI 入口，不额外复制一套 fork 版本：

1. **官方账号独立卡片**：授权中心的每个官方账号在 Claude Code、Codex、Grok Build、Antigravity、Copilot CLI、WorkBuddy、CodeBuddy 下各成一张卡（`services/provider/official_account_cards.rs`、`commands/official_cards_sync.rs`、`forms/shared/OfficialAccountManaged.tsx`、`ManagedBoundAccountLine.tsx`）；账号不在本机的卡在列表与托盘中隐藏而不删除；账号增删只在授权中心，已绑定的官方卡不能从列表或编辑表单删除、改绑；指向隐藏账号卡的当前卡在启动与账号列表加载时迁到原生登录官方卡；选择官方预设跳转授权中心。
2. **按供应商的上游流式覆盖**：`ProviderMeta.upstream_stream_mode`（`upstreamStreamMode`：`stream` / `nonStream`），`proxy/upstream_stream_mode.rs` 与 `UpstreamStreamModeField.tsx`；只改发往上游的请求形态，返回时还原客户端要的形态；Claude Code、Claude Desktop、Codex、Grok Build 的供应商表单可选。
3. **Grok Build**：官方卡编辑页的 config.toml 编辑器（按语法校验）；保留用户 `config.toml` 的回归测试；Chat/Anthropic 上游合成 Responses SSE 时补 `sequence_number` 与错误码，第三方 Responses 上游补 `function_call.arguments` 与缺失序号。
4. **Codex**：保留用户自选的 `model_provider` id；跟踪 0.177（OAuth 版本 0.177.3、`gcp` 内置）；会话只读文案更正；Linux 回退 ChatGPT 桌面版内置 CLI；Chat→Responses 的 `commentary` / `final_answer`；系统托管的 `node_repl`、`computer-use` 不进 MCP 同步；点名 `cmp_` 的拒绝替换 compaction。
5. **MCP 与 OpenCode**：导入前发现未托管的本地 MCP（`McpDiscoveryImportDialog`、`scan_unmanaged_mcp_servers` 命令、`MCP_IMPORT_APPS`）；OpenCode v2 读写 `mcp.servers`；空白模型显示名回退为模型 ID。
6. **会话**：大纲「只看章节」；首屏各应用计数显示加载态。
7. **Claude 与代理**：未绑号 Claude 官方卡优先显示 Claude Code 缓存的套餐名；adaptive-thinking 与 OpenRouter「reasoning is mandatory」拒绝后做一次 `thinking:disabled` 重试；流式 message start 带 `content`。
8. **列表、表单与无障碍**：全屏面板遮挡时屏蔽隐藏列表的 Cmd/Ctrl+F 与 Escape；`IconButton` 与 `SelectTrigger` 的读屏名称契约；`Switch`、`CommandInput` 的装饰元素 `aria-hidden`。
9. **应用、平台与其他修复**：`.cc-switch` 目录 0700；Scoop 安装的 CLI 用 `scoop update` 升级；Windows 工具路径原生分隔符；应用更名 CodeBuddy CLI；X11 托盘面板几何与启动尺寸；WorkBuddy / CodeBuddy 积分到期实时刷新；AGY 快速切号不记陈旧额度；火山 Agent / Coding Plan 按卡片 base URL 查询。
10. **预设与定价**：WorkBuddy 新增 AICodeMirror 与 AWS Bedrock（API Key）预设；五家赞助商新域名；GPT-6.3 Astra、Codex Fast、超 272K 长上下文计价与 Codex 会话行一次性重算；Qwen4 35B-A3B 定价；模型名排序不区分大小写。
11. **安装包与 CI**：`bundle.publisher` / `homepage` / `copyright` / `category` / `shortDescription` / `longDescription`；WiX 模板注册表命名空间固定为 `Software\ccswitch\<product name>`；`ci.yml` 的 `macos_full` 登记 `src-tauri/src/config.rs`；`labeler.yml` 与 `.github/policies/`。

## 功能交集终态（无二选一）

- 本轮已确认无直接重复功能；rebase 中未出现未覆盖的直接重叠。
- WorkBuddy 新预设走既有 `filterForkPresets("workbuddy", …)`，fork 构建仍只显示 Ollama / LM Studio / vLLM，`forkOfficialAllowlist` 零改动。
- 安装包元数据随上游：`productName`、`identifier` 与上游一致，`bundle` 六个元数据键按上游取值；`createUpdaterArtifacts` 保持 `false`。
- 应用名随上游更名 CodeBuddy CLI，fork README 第 2 节同步；「CodeBuddy IDE」用量来源名不变。
- 若出现未覆盖的直接重叠，未取得用户决定前不得替换；按保 fork、取上游、混合三种方案由用户选择。

## fork 保留域终态

- **构建标识**：`IS_FORK_BUILD`/`__CCS_FORK_BUILD__`、DevPanel、fork 角标、`dev:fork` 隔离预览。
- **预设白名单**：`forkOfficialAllowlist` + `filterForkPresets`，顺序不变。
- **表单与模型**：模型徽章/快捷切换、1M 全选、模型搜索、Claude 回退模型快捷区、Claude 自动审查模型同步。
- **主页**：双官网链接全链路、跨应用导入、右键完整菜单（复用上游 `ProviderMenuItems`，禁删/禁改绑口径随上游）、顶部插入、批量连通性探针与逐模型连通性测试、侧栏面板显隐。
- **托盘**：左键切换主窗口、`set_show_menu_on_left_click(false)`、`panel_visible` 四分支与 `tray_left_click_never_opens_the_menu`；托盘面板无 updater 下载按钮。
- **更新器**：无 updater 插件/依赖/命令/托盘菜单项/面板下载按钮。
- **stream_check**：不可达。
- **CI/发布**：WSL2 步骤非阻塞（`continue-on-error`）；`codegen-units = 1`（不采纳上游 16）；Cargo.toml `repository = tunecc`。

## locale 终态

- 8 个 locale 以 `v4.0.53` 上游内容为基线：各 +36 / −1 叶键、6 处取值改写；`codex.followCodexLoginDescription` 删除后代码零引用。
- 四主语言合入上游新增键，fork 专属键插回、键序保持，按对象作用域查重 dup=0。
- `forkOnlyLocaleKeys.ts` 以当前 en.json 叶键集合减去 `git show v4.0.53:src/i18n/locales/en.json` 叶键集合重算，不沿用历史累计数字。
- `de/ko/ru/tr` 与 `v4.0.53` 逐字节一致。

## 版本与锁文件终态

- `package.json`、`tauri.conf.json`、`Cargo.toml`、`Cargo.lock` 的 cc-switch 版本统一 `4.0.53-1`。
- `SCHEMA_VERSION` 保持 31，无新增表或列；无新增运行时依赖。
- CHANGELOG 新增 `[4.0.53-1]`，保留上游 `[4.0.53]`，fork 版本段落按版本从新到旧排列。

## 验证与保真终态

- 前端：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`（vitest 限 2 forks）全部通过。
- 后端：`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked --all-targets -- --test-threads=4` 全部通过（`Cargo.lock` 先经无锁 `cargo check` 按 fork 依赖图剪枝）。
- 保真：`scripts/fidelity-v453.py`（`v4.0.53`/`v4.0.52`/`pre-sync-v453`/`HEAD`，原始文本行多重集差集）；方向 A（上游新增行在 HEAD 缺失）与方向 B（fork 新增行在 HEAD 缺失）逐行归因，实测数字写入 `docs/HOW_TO_REBASE_UPSTREAM.md` §4.25，无未归因残余。实测方向 A = 1 行（`ProviderForm.tsx` 同形闭合行的多重集计数残差），方向 B = 7 行（版本流转 4 行、`extraActions={importEntry}` 缩进位移 2 行、过期快照条目 1 行）。
- 交付：Build/Verify 不推送、不打 tag；归档后经用户授权执行 `git push --force-with-lease=refs/heads/main:<远端旧sha> origin HEAD:refs/heads/main` 并创建 annotated tag `v4.0.53-1`，不建 PR、不用 `--force`。
