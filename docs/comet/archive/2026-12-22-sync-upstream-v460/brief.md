# 目标

把 fork `tunecc/cc-switch` 的 `main` 从当前上游基线 `v4.0.59` 同步到最新已发布 tag `v4.0.60`，完整保留 fork 自己的功能和约束，并让全部 fork 提交在新基线上按原顺序重放。若上游新增能力与 fork 功能发生用户可见的直接重叠，先给出事实和取舍，再由用户决定保留上游、保留 fork 或混合合并。

用户原始请求：继续同步上游更新，保留我们自己的修改。如果我们做的功能上游有增加了，我们你就询问一下，分析一下，看一下保留上游的还是我们自己的更好。

# 范围

## 同步区间与基线

- 上游仓库 `farion1231/cc-switch`（远端 `upstream`）。目标锁定已发布 tag `v4.0.60^{}` = `4e9fb3075fa6bd495bbe9da040d85c5f4272f38b`。当前 `upstream/main` 恰好指向该 tag，`v4.0.60` 之后没有未发布提交，因此本轮不存在「tag 后提交」的排除项。依据是当前 `upstream-sync` 规格：同步已发布 tag，不纳入 tag 后未发布提交；用户要求「继续」沿用该规则。
- `v4.0.59..v4.0.60` 共 24 个非 merge 提交，包含上一轮因未发布而排除、随 v4.0.60 一起发布的 3 个：`4badb5c2e`（AGY 网关列出每个栈成员的模型）、`3930b0d92`（测试隔离）、`8cb37ad54`（自动下载期间禁用更新按钮）。
- `main` 与 `v4.0.60` 的 merge-base 为 `f9b7253b182adb89e7e8196918e0faa25df4bc74`（即 `v4.0.59^{}`）。`v4.0.59..main` 与 `v4.0.60..main` 是同一组 275 个非 merge fork 提交（上一轮 272 个重放提交，加上 v4.0.59 归档、overlay 收尾和 `fix(linux): remove the unused RPM updater module` 共 3 个后续提交），全部按原顺序重放。
- 同步前建立本地安全 ref `pre-sync-v460` 指向同步前 `main`（`cb174b248735ff698692198a7b1ea1ceaa1f4210`），不推送。使用 `git rebase v4.0.60^{}` 重放 fork 提交，不使用 merge 或 cherry-pick。
- 工作区由 Runtime 创建为独立 worktree `.worktrees/sync-upstream-v460`，分支 `comet/sync-upstream-v460`，目标分支 `main`。主工作区未跟踪的 `scripts/clean-target.sh` 不属于本 change，不修改、不删除。

## 功能交集调查与决策规则

已逐项核对 `v4.0.59..v4.0.60` 的 24 个提交、对 `src/` 与 `src-tauri/` 的关键词检索（`websiteUrl2`、`connectivity`、`cross-app`、`sidebarPanels`、`quickSwitch/modelBadge`、`autoReview`、`stream_check`、`updater`），以及与 fork 相对 `v4.0.59` 共同改动的 54 个文件。**没有发现上游新增了 fork 已有功能的实现，也没有需要二选一的用户可见功能重叠**，因此本轮不另设阻塞问题。共同改动按下面方式并存：

- 版本与发布文件（`package.json`、`Cargo.toml`、`Cargo.lock`、`tauri.conf.json`、`CHANGELOG.md`）以及八个 locale：合入上游发布内容，版本号按 fork 惯例改为 `4.0.60-1`，locale 保留 fork 专属键。
- `src/components/settings/AboutSection.tsx`：上游 `8cb37ad54` 在自动下载期间禁用更新按钮并显示下载状态。fork 已整体关闭应用内更新器（`UpdateContext` 只保留手动检查，`AboutSection` 只跳转 fork 的 GitHub releases），该按钮链路在 fork 不存在。冲突解决保留 fork 侧裁剪，不因该修复重新打开更新器。
- 预设文件（`claudeProviderPresets`、`geminiProviderPresets`、`hermes`、`openclaw`、`opencode`、`pi`、`zcode`、`grokBuild` 等）：fork 只在接口上增加 `hidden` 字段、表单只过滤 `hidden`；上游新增 Anthropic API / Gemini API 预设、把 APIKEY.FUN 迁到新端点、替换停用的 Gemini 4 Argon、更新模型目录。保留 fork 的 `hidden` 接口与过滤，预设目录取上游。
- `src-tauri/src/provider.rs`、`src/types.ts`、`src/i18n/locales/*`、`README*.md` 等共同文件：上游是注释/文案刷新（`1acd9133d`）；保留 fork 的构建标识、tunecc 地址、双官网、跨应用导入等差异，合入上游文案与文档刷新。
- `src/components/providers/ProviderList.tsx`、`src/main.tsx`：上游 `1acd9133d` 删除两条不可达前端路径（AGY 直连分支、`configLoadError` 监听）。按上游删除落地，并核对 fork 的左键自定义/右键菜单、ProviderList 排序行为不受影响。
- `.github/workflows/ci.yml`：上游只在前端/后端检查路径过滤列表中增加 `src-tauri/src/services/desktop_app/**`。合入该路径，保留 fork CI 约束（cargo nextest、macOS/Ubuntu 任务裁剪等）。
- `src-tauri/src/services/provider/mod.rs`：fork 只有 4 行既有差异；上游一键重启需要改该文件。两边都保留，按实际三方 diff 解决。

上游本轮新能力直接落地，fork 尚未实现、也不冲突：桌面端一键重启 Codex / Claude Desktop / Antigravity（含 `desktop_app` 服务、`DesktopAppRestartHost`、重启提示）、Apps 页折叠安装的待更新数量、工具升级确认弹窗对齐设计系统、保存用量设置后停止官方 Antigravity 卡片轮询、AGY 网关校验与每个栈成员模型列表、OpenClaw 从按 agent 的 SQLite 读取实时会话、打包应用 CSP 允许 blob 图片、npm/pnpm 安装的 Node 版本检查、MCP `toolCallTimeoutMs` 转 Codex 原生秒数、Codex TOML 数字分隔符、Codex 上下文限制编辑保留说明示例、代理请求去掉无工具的 `tool_choice`、大请求压缩、预设更新，以及八语界面文案与文档刷新。

fork 既有能力上游本轮没有做同功能：添加供应商左键直达自定义且只应用一次、Grok Build 原生模型格式、跨应用导入只写六个字段、模型徽章与快捷切换、Claude 自动审查模型同步、连通性测试、双官网、供应商右键菜单与置顶置底、侧栏显隐、托盘左键切换主窗口、应用内更新器关闭。这些保持 fork 行为。

实施时再用实际三方 diff 复核。若那时出现会改变用户可见结果的直接重叠，暂停实现，给出保留 fork、采用上游、混合合并的输入输出影响和推荐，取得明确选择后再继续。没有直接重叠时不为每个上游新功能逐项发问。

## 上游能力落地

- 完整落地上述 24 个已发布提交中的功能和修复。仅上游改动的文件取上游内容；共同改动的文件保留双方有效行为。
- 八个 locale 合入上游新增与改写键，保留 fork 专属键；按对象作用域核对重复键为零。
- CHANGELOG 保留上游 4.0.60 段落并保留 fork release 段落；release notes（`docs/release-notes/v4.0.60-*.md`）与 `src/whats-new/4.0.60.json` 取自目标 tag。
- 四个版本字段统一为 `4.0.60-1`：`package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json`。

## fork 保留域

- `IS_FORK_BUILD` / `__CCS_FORK_BUILD__`、DevPanel、fork 标识与 tunecc 仓库地址；README 的 fork 差异清单按既有惯例更新。
- 模型徽章与快捷切换（含 Grok Build 原生配置）、Claude 自动审查模型同步、供应商连通性测试、跨应用导入六个字段、双官网链接、供应商右键完整菜单与置顶置底、添加供应商左键自定义/右键预设且自定义只应用一次、侧栏面板显隐、托盘左键切换主窗口与原生菜单左键契约。
- 预设过滤终态：白名单文件保持删除，表单只过滤 `hidden`；`forkOnlyLocaleKeys.ts` 与实测 fork-only 差集一致。
- updater、`stream_check` 可达链路、fork CI 约束、`createUpdaterArtifacts: false`、tunecc repository 与 `codegen-units = 1` 保持既有裁剪。
- v4.0.59 同步后新增的 `fix(linux): remove the unused RPM updater module` 保持：Linux RPM 更新模块删除后不再恢复，上游本轮没有重新引入该调用方。

## 目录结构

### 新建或更新

- `docs/comet/changes/sync-upstream-v460/brief.md`：本轮范围、决定、非目标和验收。
- `docs/comet/changes/sync-upstream-v460/specs/upstream-sync/spec.md`：归档后的完整 upstream-sync 目标状态。
- `scripts/fidelity-v460.py`：四参照保真核对（上游目标、上一版 tag、同步前 fork、候选），沿用逐文件增删行多重集、共同差异文件集、fork 差异面和 locale 键序。
- `docs/HOW_TO_REBASE_UPSTREAM.md`：登记 v4.0.60 的叠加要点、冲突处理和验证数据。
- `docs/comet/changes/sync-upstream-v460/replay-map.tsv`：275 个 fork 提交的逐条重放归因。
- `README.md`、`CHANGELOG.md`、`docs/release-notes/v4.0.60-*.md`、`src/whats-new/4.0.60.json` 与八个 locale：按上游发布内容和 fork 惯例更新。
- 上述之外的源码与测试：按 rebase 与冲突解决结果更新，确保上游改动与 fork 行为叠加。

### 明确不建

- 不新增或扩展 fork 功能。
- 不恢复 updater 或 `stream_check` 可达链路，不修改 `scripts/clean-target.sh`。
- 不执行 push、force push、tag、PR、merge 或删除 worktree。验收通过并归档后的交付步骤（推送 `origin/main`、创建并推送 fork 版本 tag、触发 Release CI、清理工作树与分支）记录在下方「交付步骤」，需要本轮单独授权后执行。
- 不整跑一次全量 `pnpm test:unit`。这台机器按既有要求分批、低并发跑测试。

## 不做 Supervisor 拆分

这次是一次共享历史上的顺序 rebase，冲突解决和保真核对都依赖同一候选。拆成并行子任务会抢同一 Git 历史，没有独立交付收益，因此保持单个 change。

# 交付步骤（验收通过并归档之后执行，不计入验收项）

1. 在变更分支提交归档产物（与历轮 `chore(native): archive <change>` 惯例一致）。
2. 将 `main` 快进/合并到归档提交并 `git push --force-with-lease origin main`；核对 `main` 与 `origin/main` 一致。
3. 创建 annotated tag `v4.0.60-1` 指向归档提交并推送，触发 fork Release CI 构建（unsigned Windows x64 + macOS arm64）；核对其实际运行结果。
4. 按用户既有偏好清理 `.worktrees/sync-upstream-v460`、`comet/sync-upstream-v460`、`pre-sync-v460` 及本轮自建临时 ref（删除前核对内容归属）。
5. 以上推送、打 tag、构建与清理均需本轮用户明确授权，不能沿用上一轮授权。

# 非目标

- 不把本轮同步改成普通功能开发。
- 不把上游每个新功能都当作与 fork 冲突。
- 不把 Build 或 Verify 的检查结果当作 Git 交付授权。
- 不对本地安全 ref、未跟踪文件或主工作区做破坏性操作。
- 不恢复已关闭的应用内更新器（包括上游对更新按钮的修复）。

# Open questions

无。功能交集已调查，没有需要用户现在选择的直接重叠。同步目标沿用已发布 tag；`v4.0.60` 之后没有未发布提交。若实施中的实际 diff 出现新的直接重叠，按决策规则暂停并提问。

# 验收示例

- A1：候选以 `v4.0.60^{}` 为 merge-base。`v4.0.59..main` 的 275 个非 merge fork 提交按原顺序重放；判空、被上游消化或 patch-id 差异都在 `replay-map.tsv` 逐条归因。
- A2：`v4.0.59..v4.0.60` 的 24 个上游提交已落地。只被上游改动的文件与 tag 一致，共同改动文件保留双方有效行为。`v4.0.60` 之后没有未发布提交被遗漏或误纳。
- A3：fork 的构建标识、预设 `hidden` 过滤、模型徽章与快捷切换（含 Grok Build）、自动审查模型同步、连通性测试、六个字段的跨应用导入、双官网、供应商菜单与排序、左键自定义且只应用一次、侧栏显隐、托盘左键契约均保留，并有回归用例或源码证据。
- A4：updater 与 `stream_check` 可达链路仍不可达。fork CI、tunecc repository、`createUpdaterArtifacts: false` 和 `codegen-units = 1` 保持。上游更新按钮修复不得恢复已关闭的更新器。当前没有未决的直接功能重叠。
- A5：桌面端一键重启、Apps 折叠安装待更新数、工具升级弹窗对齐、Antigravity 用量轮询停止、AGY 网关校验与栈模型、OpenClaw 实时会话、CSP blob 图片、Node 版本检查、MCP 超时换算、Codex TOML 数字分隔符与说明示例、代理 `tool_choice` 与请求压缩、预设更新（Anthropic API / Gemini API、APIKEY.FUN 端点、Gemini 4 Argon 替换）、文档刷新（含删除两条不可达前端路径），按上游行为落地，且不覆盖 A3 的 fork 行为。
- A6：八个 locale 保留 fork 专属键并合入上游新增和改写键，按对象作用域重复键为零。`forkOnlyLocaleKeys.ts` 与实测差集一致。
- A7：四处版本字段为 `4.0.60-1`。CHANGELOG 同时保留上游 4.0.60 与 fork release 段落。release notes 和 `src/whats-new/4.0.60.json` 存在且来自目标 tag。
- A8：`scripts/fidelity-v460.py` 对四个参照给出可复算归因，无未归因残余。
- A9：前端 `pnpm typecheck`、`pnpm format:check`、`pnpm knip`，以及分批低并发的单元测试；后端 `cargo fmt --check`、先无锁后锁定的 `cargo check`、`cargo clippy` 和分线程测试。失败或环境阻塞如实记录，不算通过。检查报告写明是分批执行，而不是一次整跑 `pnpm test:unit`。
- A10：Build 与 Verify 不推送、不打 tag、不合并、不删除 worktree。主工作区的 `scripts/clean-target.sh` 不被纳入或修改。
