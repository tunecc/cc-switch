# 目标

把 fork `tunecc/cc-switch` 的 `main` 从当前上游基线 `v4.0.60` 同步到最新已发布 tag `v4.0.62`，完整保留 fork 自己的功能和约束，并让全部 fork 提交在新基线上按原顺序重放。若上游新增能力与 fork 功能发生用户可见的直接重叠，先给出事实和取舍，再由用户决定保留上游、保留 fork 或混合合并。

用户原始请求：继续同步上游更新，保留我们自己的修改。如果我们做的功能上游有增加了，我们你就询问一下，分析一下，看一下保留上游的还是我们自己的更好。

用户决定（2026-12-26）：原 `sync-upstream-v461` 在 Shape 确认后、Build 中途断开，其间上游发布了 `v4.0.62`。用户在「直接同步到 v4.0.62」与「先完成 v4.0.61 再同步 v4.0.62」之间选择前者：v461 change 已取消（代码、分支、工作树保留），由本 change 承接，一次交付 `v4.0.62-1`，不发布 `v4.0.61-1`。

# 范围

## 同步区间与基线

- 上游仓库 `farion1231/cc-switch`（远端 `upstream`）。目标锁定已发布 annotated tag `v4.0.62^{}` = `bca0bb63986be5d99b1de4229e5a1ae3f73fe8ba`（2026-12-25 发布）。`upstream/main` 现为 `ad2d7333df5dfe07dca2bcb8bdeb0ec2e17b5be2`，tag 之后有 7 个未发布提交，沿用 `upstream-sync` 规格不纳入。
- `v4.0.60..v4.0.62` 共 75 个非 merge 提交（0 个 merge 提交）：`v4.0.60..v4.0.61` 40 个加 `v4.0.61..v4.0.62` 35 个，涉及 347 个文件。本轮同步前 `main` 为 `19f26a1efd985a6afdb552831b47daf18f1a97e1`，与 `v4.0.62^{}` 的 merge-base 正是 `v4.0.60^{}`（`4e9fb3075fa6bd495bbe9da040d85c5f4272f38b`）。
- `v4.0.60..main` 共 281 个非 merge fork 提交，全部按原顺序重放。
- 沿用 v461 轮已完成的重放：分支 `comet/sync-upstream-v461` 上的 `8c4c7e0cd` 是这 281 个 fork 提交在 `v4.0.61^{}` 上的重放结果，它相对 `v4.0.61^{}` 的 fork 差异面（667 个文件）与 `main` 相对 `v4.0.60^{}` 的差异面完全一致。本轮把分支 `comet/sync-upstream-v462` 先指到 `8c4c7e0cd`，再用 `git rebase --onto v4.0.62^{} v4.0.61^{}` 把这 281 个提交重放到 `v4.0.62^{}`；不使用 merge 或 cherry-pick。v461 轮在重放结果之上的额外提交 `a7916f1b8`（版本流转到 `4.0.61-1` 并恢复上游 Cargo 特性行）不单独重放，其内容并入本轮收尾提交。
- 同步前建立本地安全 ref `pre-sync-v462` 指向 `19f26a1efd985a6afdb552831b47daf18f1a97e1`，不推送。v461 轮留下的 `pre-sync-v461` 指向同一提交，保留到交付清理。
- 工作区由 Runtime 创建为独立 worktree `.worktrees/sync-upstream-v462`，分支 `comet/sync-upstream-v462`，目标分支 `main`。主工作区未跟踪的 `scripts/clean-target.sh` 不属于本change，不修改、不删除。已取消的 v461 工作树与分支本轮只读取，不修改。

## 功能交集调查与决策规则

已逐项核对 `v4.0.60..v4.0.62` 的 75 个提交（v4.0.61 的 40 个沿用 v461 轮已获确认的调查结论，v4.0.62 的 35 个本轮重新核对）、对 `src/`、`src-tauri/`、`tests/`、`.github/` 的 fork 关键词检索（`websiteUrl2`、`connectivity`、`cross-app`、`ProviderImportEntry`、`visibleSidebarPanels`、`sidebarPanels`、`ModelQuickSwitch`、`modelBadge`、`autoReview`、`CLAUDE_CODE_AUTO_MODE_MODEL`、`stream_check`、`install_update`、`toggle_main_window`、`show_menu_on_left_click`、`native_menu_on_left_click`、`IS_FORK_BUILD`、`DevPanel`、`forkOnlyLocaleKeys`、`providerModelIds`、`grokBuildModelConfig`、`SearchableModelPicker`、`forkOfficialAllowlist`、`filterForkPresets`、`app_update`、`linux_rpm_update`、`tauri-plugin-updater`、`createUpdaterArtifacts`、`codegen-units`；在两个区间的改动行里均 0 命中），以及 fork 与上游共同改动的 41 个文件。**没有发现上游新增了 fork 已有功能的实现，也没有需要二选一的用户可见功能重叠**，因此本轮不另设阻塞问题。

v4.0.62 里几项表面相似、实际不重叠的改动：

- `chore(i18n): drop 665 strings nothing uses`：`en.json` 实测删除 679 个叶键、新增 3 个。fork 源码字面引用的被删键只有 14 个 `qoder.*`，全部来自 fork 未改动的上游文件 `QoderAccountLogin.tsx`（上游同轮 `e8307e8a8` 改掉了它的用法），rebase 后随上游消失；fork 新增代码的动态键前缀 `apps.*`、`connectivityTest.*` 不涉及被删键；fork 改写过文案的 3 个上游键均未被删。落地口径：按上游删除，不为 fork 补回键；若实施时 locale parity 测试报出 fork 代码引用的缺失键，再按 fork 专属键补回并登记 `forkOnlyLocaleKeys.ts`。
- `refactor: remove Rust code that nothing calls`：删除 `ConfigService`、`clear_desktop_user_scope`、`UpstreamProxyStatus`、WorkBuddy 账号方法等；fork 新增的 Rust 行没有引用任何被删项。按上游删除。
- `chore: turn off the unused Tauri asset protocol`、`build: shrink bundled icons and drop unused dependency code`、`build: optimize ring in dev and test builds`：去掉 `protocol-asset` 特性、裁剪依赖代码与内置图标、优化 `ring`。fork 未使用 asset protocol；`Cargo.toml` 的 fork 差异只有版本、tunecc repository、移除 `tauri-plugin-updater` 与 `codegen-units = 1`。按上游落地并保留这四处差异。
- `fix(universal): restore the add button on the manage page`：在统一供应商管理页列表下方恢复「添加统一供应商」按钮，是上游两步添加流程丢掉的页内入口；fork 的「添加供应商左键自定义 / 右键预设」作用于页头按钮与 `AddProviderDialog`，两者并存，fork 未改动 `UniversalProviderPanel.tsx`。
- `test: fix three intermittently failing tests`：改的是 `AppsPage.channels.test.tsx`、`appsPageTestHelpers.tsx`、`tool_lifecycle_command.rs`；fork 的测试稳定化只涉及 `AppsPage.test.tsx`，无交集。
- Codex 保存卡片时保留已选模型与思考强度（`6c791142c`、`574d5497e`）、托盘 Kimi 官方卡额度（`ff11a5966`）、Qoder 并入授权中心共享账号组（`e8307e8a8`）：与 fork 的模型徽章与快捷切换、托盘左键契约、连通性测试并存。

v4.0.61 最接近但不等价的一处（沿用 v461 轮结论）：上游 `feat(claude): bind aggregation model tiers independently (#8323)` 与 `feat(claude): show the model each aggregation tier uses` 控制聚合模式 Haiku/Sonnet/Opus/Fable 四档绑定；fork 的「Claude 自动审查模型同步」写的是 `env.CLAUDE_CODE_AUTO_MODE_MODEL`（auto 模式客户端分类器模型）。两者层级不同（档位模型 vs 分类器模型），可以并存。实施时用实际三方 diff 复核 fork 的 `mode/stack.rs` 与 `live/project/claude.rs` 测试语义仍成立。

共同改动按下面方式并存：

- 版本与发布文件（`package.json`、`Cargo.toml`、`Cargo.lock`、`tauri.conf.json`、`CHANGELOG.md`）以及八个 locale：合入上游发布内容，版本号按 fork 惯例改为 `4.0.62-1`，locale 保留 fork 专属键。
- `src-tauri/src/tray.rs`、`src-tauri/src/tray_panel.rs`、`src-tauri/src/tray/tests.rs`：上游新增 OpenRouter 与 Kimi 额度展示、macOS 面板全屏/焦点修复；fork 保留托盘左键切换主窗口、`panel_visible`、更新器安装菜单项移除。冲突时保留 fork 的左键契约与更新器裁剪，合入上游额度与面板行为。
- `src-tauri/src/mode/stack.rs`、`src-tauri/src/live/project/claude.rs`：上游改为四档独立绑定；fork 的 auto 审查模型测试保持语义，必要时按新签名适配。
- `src-tauri/src/provider.rs`、`src/components/universal/UniversalProviderFormModal.tsx`、`src/types.ts`：上游空模型名与 Codex 预览地址修复；fork 保留 `websiteUrl2` 全链路。
- `src-tauri/src/lib.rs`、`src/lib/api/settings.ts`：上游注册 OpenCode Desktop 等新命令并移除 `ConfigService`；fork 保持 updater 命令移除与 connectivity 命令注册。
- `src-tauri/src/proxy/http_client.rs`、`src-tauri/src/proxy/forwarder/tests.rs`：上游 SOCKS5 远程 DNS 与代理测试统一；fork 保留 `build_for_url` 的 `allow(dead_code)` 注释与 `website_url_2` 测试字段。
- `src-tauri/src/services/mod.rs`、`src-tauri/src/services/provider/mod.rs`：上游删除 `services::config` 模块、调整 Codex 直连保存路径；fork 保持 `stream_check` 改为 `connectivity_test` 的模块声明与 `website_url_2` 字段。
- `src/config/opencodeProviderPresets.ts`、`src/config/piProviderPresets.ts`：上游切换 OpenCode 预设端点；fork 保留接口上的 `hidden?: boolean`。
- `.github/workflows/ci.yml`：合入上游路径过滤新增项与 CI 调整（Windows clippy 拆分、macOS 测试不再开增量编译等）中适用于 fork 的部分，保留 fork CI 约束（cargo nextest、macOS/Ubuntu 任务裁剪、`macos-15-intel`、自动重跑、`continue-on-error` 等）。
- 其余共同文件（`src-tauri/src/proxy/...`、`src-tauri/src/commands/misc.rs`、`src-tauri/src/database/schema.rs`、`src-tauri/src/database/tests.rs`、`src/components/providers/forms/ClaudeDesktopProviderForm.tsx`、`ClaudeFormFields.tsx`、locale 与组件测试等）：按实际三方 diff 合并，保留 fork 的跨应用导入、双官网、模型快捷设置与 auto 审查模型同步。

实施时再用实际三方 diff 复核。若那时出现会改变用户可见结果的直接重叠，暂停实现，给出保留 fork、采用上游、混合合并的输入输出影响和推荐，取得明确选择后再继续。没有直接重叠时不为每个上游新功能逐项发问。

## 上游能力落地

- 完整落地上述 75 个已发布提交中的功能和修复。仅上游改动的文件取上游内容；共同改动的文件保留双方有效行为。
- v4.0.61 的代表性内容：Claude 聚合四档独立绑定与档位实际模型展示；Codex 聚合切回直连的旧会话 404 修复；Codex 自定义工具保留在 namespace 内；DeepSeek 思考内容保留；Gemini 历史回复按文本校验；Claude Opus 5.6 / Sonnet 5.6 价格与自适应思考；AGY 账号切换、官方卡同步、额度查询取消、旧 CLI 跳过、Windows 升级直下、版本段路由、用量导入忽略提示词；OpenCode Desktop 识别（含 Windows 与自带 CLI 保护）；Codex npm 升级平台包检查；DSH 原生依赖安装脚本放行；Scoop 全局升级；请求日志思考强度列；OpenRouter Key 额度；MiniMax Code 顾问用量；MiMo/Volcengine 实际计费周期；Copilot 已用次数悬停；系统时间调快后的用量导入；用量设置说明精简；手动删除 Skill 记录清理；skills.sh 200 条结果；模型列表分页读取；腾讯 Token Plan 新端点；统一供应商空模型名与 Codex 预览地址；SOCKS5 远程 DNS 与代理测试；macOS 托盘面板全屏与焦点；八语界面文案、用户手册与发布物料刷新。
- v4.0.62 的代表性内容：Kimi 官方卡额度展示；保存第三方卡与官方卡时保留 Codex 里已选的模型与思考强度；Codex Ultrafast 请求的用量标签与计价；首 token 等待排除出 Claude Code 与 Codex 速度估计；Qoder 账号并入授权中心共享账号组；NVM for Windows 2.x 代理按活动版本定位安装；Gemini CLI 流错误日志、未结束末事件读取与思考后中断记为失败；Antigravity 与 DeepSeek Harness 请求的思考强度记录与展示；路由模式发布 Opus / Sonnet 5.6 目录 ID；AGY 额度查询找不到 CLI 时提示安装；历史迁移期间写入的 Codex 轮次保留；模型切换压缩失败重路由；Gemini Native 512 函数声明限制与按需工具搜索；保留官方镜像 WebSocket 偏好；OpenCode 预设切换新端点；Kimi K3.2 Flash 定价；统一供应商管理页恢复添加按钮并修正保存处理；关闭未使用的 Tauri asset protocol；裁剪未用依赖代码与内置图标；`ring` dev/test 优化；CI 调整；删除 665 个未使用文案；文档对齐 v4.0.61；v4.0.62 发布物料。
- 八个 locale 合入上游新增、改写与删除键，保留 fork 专属键；按对象作用域核对重复键为零。
- CHANGELOG 保留上游 4.0.61、4.0.62 段落并保留 fork release 段落；release notes（`docs/release-notes/v4.0.61-*.md`、`docs/release-notes/v4.0.62-*.md`）与 `src/whats-new/4.0.61.json`、`src/whats-new/4.0.62.json` 取自目标 tag。
- 四个版本字段统一为 `4.0.62-1`：`package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json`。

## fork 保留域

- `IS_FORK_BUILD` / `__CCS_FORK_BUILD__`、DevPanel、fork 标识与 tunecc 仓库地址；README 的 fork 差异清单按既有惯例更新。
- 模型徽章与快捷切换（含 Grok Build 原生配置）、Claude 自动审查模型同步、供应商连通性测试、跨应用导入六个字段、双官网链接、供应商右键完整菜单与置顶置底、添加供应商左键自定义/右键预设且自定义只应用一次、侧栏面板显隐、批量测试面板、托盘左键切换主窗口与原生菜单左键契约。
- 预设过滤终态：白名单文件保持删除，表单只过滤 `hidden`；`forkOnlyLocaleKeys.ts` 与实测 fork-only 差集一致。
- updater、`stream_check` 可达链路、fork CI 约束、`createUpdaterArtifacts: false`、tunecc repository 与 `codegen-units = 1` 保持既有裁剪。上游更新相关修复不得恢复已关闭的更新器。
- v4.0.59 同步后删除的 Linux RPM 更新模块保持删除。
- `Cargo.toml` 相对 `v4.0.62` 只保留版本、repository、移除 `tauri-plugin-updater`、`codegen-units = 1` 四处差异。v461 轮重放时曾丢失上游的 `Win32_Security` 与 `objc2-app-kit` 特性行（由该轮额外提交恢复），本轮在收尾提交中保证不再出现这类漂移。

## 目录结构

### 新建或更新

- `docs/comet/changes/sync-upstream-v462/brief.md`：本轮范围、决定、非目标和验收。
- `docs/comet/changes/sync-upstream-v462/specs/upstream-sync/spec.md`：归档后的完整 upstream-sync 目标状态。
- `scripts/fidelity-v462.py`：四参照保真核对（上游目标、上一版 tag、同步前 fork、候选），沿用逐文件增删行多重集、共同差异文件集、fork 差异面和 locale 键序。
- `docs/HOW_TO_REBASE_UPSTREAM.md`：登记 v4.0.60–v4.0.62 的叠加要点、冲突处理和验证数据，并注明 v461 轮取消、由本轮承接。
- `docs/comet/changes/sync-upstream-v462/replay-map.tsv`：281 个 fork 提交的逐条重放归因。
- `README.md`、`CHANGELOG.md`、`docs/release-notes/v4.0.61-*.md`、`docs/release-notes/v4.0.62-*.md`、`src/whats-new/4.0.61.json`、`src/whats-new/4.0.62.json` 与八个 locale：按上游发布内容和 fork 惯例更新。
- 上述之外的源码与测试：按 rebase 与冲突解决结果更新，确保上游改动与 fork 行为叠加。

### 明确不建

- 不新增或扩展 fork 功能。
- 不恢复 updater 或 `stream_check` 可达链路，不修改 `scripts/clean-target.sh`。
- 不发布 `v4.0.61-1`，不恢复已取消的 `sync-upstream-v461` change。
- 不执行 push、force push、tag、PR、merge 或删除 worktree。验收通过并归档后的交付步骤（推送 `origin/main`、创建并推送 fork 版本 tag、触发 Release CI、清理工作树与分支）记录在下方「交付步骤」，需要本轮单独授权后执行。
- 不整跑一次全量 `pnpm test:unit`。这台机器按既有要求分批、低并发跑测试。

## 不做 Supervisor 拆分

这次是一次共享历史上的顺序 rebase，冲突解决和保真核对都依赖同一候选。拆成并行子任务会抢同一 Git 历史，没有独立交付收益，因此保持单个 change。

# 交付步骤（验收通过并归档之后执行，不计入验收项）

1. 在变更分支提交归档产物（与历轮 `chore(native): archive <change>` 惯例一致）。
2. 将 `main` 快进/合并到归档提交并 `git push --force-with-lease origin main`；核对 `main` 与 `origin/main` 一致。
3. 创建 annotated tag `v4.0.62-1` 指向归档提交并推送，触发 fork Release CI 构建（unsigned Windows x64 + macOS arm64）；核对其实际运行结果。
4. 按用户既有偏好清理 `.worktrees/sync-upstream-v462`、`comet/sync-upstream-v462`、`pre-sync-v462`，以及已取消的 v461 轮遗留的 `.worktrees/sync-upstream-v461`、`comet/sync-upstream-v461`、`pre-sync-v461` 和本轮自建临时 ref（删除前核对内容归属）。
5. 以上推送、打 tag、构建与清理均需本轮用户明确授权，不能沿用上一轮授权。

# 非目标

- 不把本轮同步改成普通功能开发。
- 不把上游每个新功能都当作与 fork 冲突。
- 不把 Build 或 Verify 的检查结果当作 Git 交付授权。
- 不对本地安全 ref、未跟踪文件或主工作区做破坏性操作。
- 不恢复已关闭的应用内更新器。
- 不把已取消的 v461 change 当作已验收成果；其重放提交只作为本轮重放的起点，最终以本轮候选和验收为准。

# Open questions

无。功能交集已调查，没有需要用户现在选择的直接重叠。同步目标沿用已发布 tag `v4.0.62`；tag 之后的 7 个未发布提交不纳入。若实施中的实际 diff 出现新的直接重叠，按决策规则暂停并提问。

# 验收示例

- A1：候选以 `v4.0.62^{}` 为 merge-base。`v4.0.60..main` 的 281 个非 merge fork 提交按原顺序重放；判空、被上游消化或 patch-id 差异都在 `replay-map.tsv` 逐条归因。
- A2：`v4.0.60..v4.0.62` 的 75 个上游非 merge 提交已落地。只被上游改动的文件与 tag 一致，共同改动文件保留双方有效行为。`v4.0.62` 之后 `upstream/main` 的 7 个未发布提交没有被纳入。
- A3：fork 的构建标识、预设 `hidden` 过滤、模型徽章与快捷切换（含 Grok Build）、自动审查模型同步、连通性测试、六个字段的跨应用导入、双官网、供应商菜单与排序、左键自定义且只应用一次、侧栏显隐、批量测试面板、托盘左键契约均保留，并有回归用例或源码证据。
- A4：updater 与 `stream_check` 可达链路仍不可达。fork CI、tunecc repository、`createUpdaterArtifacts: false` 和 `codegen-units = 1` 保持。上游更新相关修复不得恢复已关闭的更新器。`Cargo.toml` 相对 `v4.0.62` 只有版本、repository、`tauri-plugin-updater`、`codegen-units` 四处差异。当前没有未决的直接功能重叠。
- A5：v4.0.61 的 Claude 聚合四档绑定与档位展示、Codex 聚合切回直连会话修复、Codex 自定义工具 namespace、DeepSeek 思考保留、Gemini 历史回复校验、Opus/Sonnet 5.6 价格与自适应思考、AGY 账号/额度/升级修复、OpenCode Desktop 识别、Codex npm 升级检查、DSH 安装脚本、Scoop 全局升级、思考强度列、OpenRouter Key 额度、MiniMax Code 用量、MiMo/Volcengine 计费周期、Copilot 已用悬停、时钟跳变导入、用量设置说明、Skill 记录清理、skills.sh 200 条、模型列表分页、腾讯 Token Plan 端点、统一供应商空模型名、SOCKS5 远程 DNS、macOS 托盘面板全屏/焦点，以及 v4.0.62 的 Kimi 官方卡额度、Codex 保存卡片保留已选模型与思考强度、Ultrafast 用量计价、Qoder 共享账号组、Antigravity 与 DeepSeek Harness 思考强度、统一供应商管理页添加按钮、Gemini Native 函数声明限制与按需工具搜索、OpenCode 预设新端点、未使用文案与 Rust 死代码删除、asset protocol 关闭、CI 调整、八语文案与文档刷新，按上游行为落地，且不覆盖 A3 的 fork 行为。
- A6：八个 locale 保留 fork 专属键并合入上游新增、改写与删除键，按对象作用域重复键为零。`forkOnlyLocaleKeys.ts` 与实测差集一致，fork 代码引用的键在 `en.json` 中全部存在。
- A7：四处版本字段为 `4.0.62-1`。CHANGELOG 同时保留上游 4.0.61、4.0.62 与 fork release 段落。release notes 和 `src/whats-new/4.0.61.json`、`4.0.62.json` 存在且来自目标 tag。
- A8：`scripts/fidelity-v462.py` 对四个参照给出可复算归因，无未归因残余。
- A9：前端 `pnpm typecheck`、`pnpm format:check`、`pnpm knip`，以及分批低并发的单元测试；后端 `cargo fmt --check`、先无锁后锁定的 `cargo check`、`cargo clippy` 和分线程测试。失败或环境阻塞如实记录，不算通过。检查报告写明是分批执行，而不是一次整跑 `pnpm test:unit`。
- A10：Build 与 Verify 不推送、不打 tag、不合并、不删除 worktree。主工作区的 `scripts/clean-target.sh` 不被纳入或修改。
