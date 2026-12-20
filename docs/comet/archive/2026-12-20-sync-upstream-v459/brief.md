# 目标

把 fork `tunecc/cc-switch` 的 `main` 从当前上游基线 `v4.0.58` 同步到最新已发布 tag `v4.0.59`，完整保留 fork 自己的功能和约束，并让全部 fork 提交在新基线上按原顺序重放。若上游新增能力与 fork 功能发生用户可见的直接重叠，先给出事实和取舍，再由用户决定保留上游、保留 fork 或混合合并。

用户原始请求：继续同步上游更新，保留我们自己的修改。如果我们做的功能上游有增加了，我们你就询问一下，分析一下，看一下保留上游的还是我们自己的更好。

# 范围

## 同步区间与基线

- 上游仓库 `farion1231/cc-switch`（远端 `upstream`）。目标只锁定已发布 tag `v4.0.59^{}` = `f9b7253b182adb89e7e8196918e0faa25df4bc74`。依据是当前 `upstream-sync` 规格：同步已发布 tag，不纳入 tag 后未发布提交；用户要求「继续」沿用该规则。
- `v4.0.58..v4.0.59` 共 16 个非 merge 提交。`main` 与 `v4.0.59` 的 merge-base 为 `9c4ed616eda5ae72d5274e5ac3cde224c4b87f6e`（即 `v4.0.58^{}`）。`v4.0.58..main` 与 `v4.0.59..main` 是同一组 272 个非 merge fork 提交，全部按原顺序重放。
- `upstream/main` 在 `v4.0.59` 之后还有 3 个未发布提交，本轮不纳入：`4badb5c2e`（AGY 网关列出每个栈成员的模型）、`3930b0d92`（测试隔离）、`8cb37ad54`（自动下载期间禁用更新按钮）。
- 同步前建立本地安全 ref `pre-sync-v459` 指向同步前 `main`，不推送。使用 `git rebase v4.0.59^{}` 重放 fork 提交，不使用 merge 或 cherry-pick。
- 工作区由用户选择为独立 worktree `.worktrees/sync-upstream-v459`，分支 `comet/sync-upstream-v459`，目标分支 `main`。主工作区未跟踪的 `scripts/clean-target.sh` 不属于本 change，不修改、不删除。

## 功能交集调查与决策规则

已核对 `v4.0.58..v4.0.59` 的 16 个提交，以及与 fork 相对 `v4.0.58` 共同改动的 30 个文件。没有发现需要二选一的用户可见功能重叠，因此本轮不另设阻塞问题。共同改动按下面方式并存：

- 版本与发布文件（`package.json`、`Cargo.toml`、`Cargo.lock`、`tauri.conf.json`、`CHANGELOG.md`）以及八个 locale：合入上游发布内容，版本号按 fork 惯例改为 `4.0.59-1`，locale 保留 fork 专属键。
- `src-tauri/src/app_update.rs`、`src-tauri/src/commands/settings.rs`、`src-tauri/src/lib.rs`：上游只修 Linux RPM 6 的应用内更新。fork 已关闭应用内更新器，本轮不恢复该链路，不把 RPM 修复重新打开更新器。
- `src-tauri/src/provider.rs`、`src/types.ts`、供应商表单：fork 侧是第二官网、侧栏显隐、跨应用导入和自动审查模型；上游新增的是 DeepSeek 峰谷计价 `peakPricing`。字段不同，两边都保留。
- 预设文件（hermes、openclaw、opencode、pi、zcode）：fork 只增加 `hidden` 字段；上游更新模型目录（GLM-5.4、Step 5、Qwen4 Max、OpenDesign、Vercel Token Pass、1M 上下文和 GPT-6.3 Astra）。保留 `hidden`，目录取上游。
- `src-tauri/src/database/schema.rs` 与测试：fork 侧是既有迁移和列；上游新增 Gemini Helium 定价 seed。两边都保留。

上游本轮新能力直接落地，fork 尚未实现、也不冲突：DeepSeek 峰谷计价及更多供应商可手动打开、请求日志里的长上下文计价图标、上述预设更新、Gemini Helium 定价、Codex 原生压缩透传上游 compaction、隐藏 DeepSeek Harness 子会话、CodeBuddy 缺少 CLI 时的说明、POSIX 工具路径加引号、Linux 终端不再依赖外部 `which`。

fork 既有能力上游本轮没有做同功能：添加供应商左键直达自定义且只应用一次、Grok Build 原生模型格式、跨应用导入只写六个字段、模型徽章与快捷切换、Claude 自动审查模型同步、连通性测试、双官网、供应商右键菜单与置顶置底、侧栏显隐、托盘左键切换主窗口。这些保持 fork 行为。

上游「恢复 1M 上下文窗口」是预设目录里的上下文长度；fork 的 `[1M]` 是 Claude 模型徽章标记。两者不是同一功能，都保留。

实施时再用实际三方 diff 复核。若那时出现会改变用户可见结果的直接重叠，暂停实现，给出保留 fork、采用上游、混合合并的输入输出影响和推荐，取得明确选择后再继续。没有直接重叠时不为每个上游新功能逐项发问。

## 上游能力落地

- 完整落地上述 16 个已发布提交中的功能和修复。仅上游改动的文件取上游内容；共同改动的文件保留双方有效行为。
- 八个 locale 合入上游新增与改写键，保留 fork 专属键；按对象作用域核对重复键为零。
- CHANGELOG 保留上游 4.0.59 段落并保留 fork release 段落；release notes 与 `src/whats-new/4.0.59.json` 取自目标 tag。
- 四个版本字段统一为 `4.0.59-1`：`package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json`。

## fork 保留域

- `IS_FORK_BUILD` / `__CCS_FORK_BUILD__`、DevPanel、fork 标识与 tunecc 仓库地址；README 的 fork 差异清单按既有惯例更新。
- 模型徽章与快捷切换（含 Grok Build 原生配置）、Claude 自动审查模型同步、供应商连通性测试、跨应用导入六个字段、双官网链接、供应商右键完整菜单与置顶置底、添加供应商左键自定义/右键预设且自定义只应用一次、侧栏面板显隐、托盘左键切换主窗口与原生菜单左键契约。
- 预设过滤终态：白名单文件保持删除，表单只过滤 `hidden`；`forkOnlyLocaleKeys.ts` 与实测 fork-only 差集一致。
- updater、`stream_check` 可达链路、fork CI 约束、`createUpdaterArtifacts: false`、tunecc repository 与 `codegen-units = 1` 保持既有裁剪。

## 目录结构

### 新建或更新

- `docs/comet/changes/sync-upstream-v459/brief.md`：本轮范围、决定、非目标和验收。
- `docs/comet/changes/sync-upstream-v459/specs/upstream-sync/spec.md`：归档后的完整 upstream-sync 目标状态。
- `scripts/fidelity-v459.py`：四参照保真核对（上游目标、上一版 tag、同步前 fork、候选），沿用逐文件增删行多重集、共同差异文件集、fork 差异面和 locale 键序。
- `docs/HOW_TO_REBASE_UPSTREAM.md`：登记 v4.0.59 的叠加要点、冲突处理和验证数据。
- `docs/comet/changes/sync-upstream-v459/replay-map.tsv`：272 个 fork 提交的逐条重放归因。
- `README.md`、`CHANGELOG.md`、release notes、`src/whats-new/4.0.59.json` 与八个 locale：按上游发布内容和 fork 惯例更新。
- 上述之外的源码与测试：按 rebase 与冲突解决结果更新，确保上游改动与 fork 行为叠加。

### 明确不建

- 不纳入 `v4.0.59` 之后的 3 个未发布提交。
- 不新增或扩展 fork 功能。
- 不恢复 updater 或 `stream_check` 可达链路，不修改 `scripts/clean-target.sh`。
- 不执行 push、force push、tag、PR、merge 或删除 worktree。这些交付需要本轮单独授权；用户既有偏好是交付后清理分支和工作树，但授权不能沿用上一轮。

## 不做 Supervisor 拆分

这次是一次共享历史上的顺序 rebase，冲突解决和保真核对都依赖同一候选。拆成并行子任务会抢同一 Git 历史，没有独立交付收益，因此保持单个 change。

# 非目标

- 不把本轮同步改成普通功能开发。
- 不把上游每个新功能都当作与 fork 冲突。
- 不把 Build 或 Verify 的检查结果当作 Git 交付授权。
- 不对本地安全 ref、未跟踪文件或主工作区做破坏性操作。
- 不整跑一次全量 `pnpm test:unit`。这台机器按既有要求分批、低并发跑测试。

# Open questions

无。功能交集已调查，没有需要用户现在选择的直接重叠。同步目标沿用已发布 tag，不纳入 tag 后未发布提交。若实施中的实际 diff 出现新的直接重叠，按决策规则暂停并提问。

# 验收示例

- A1：候选以 `v4.0.59^{}` 为 merge-base。`v4.0.58..main` 的 272 个非 merge fork 提交按原顺序重放；判空、被上游消化或 patch-id 差异都在 `replay-map.tsv` 逐条归因。
- A2：`v4.0.58..v4.0.59` 的 16 个上游提交已落地。只被上游改动的文件与 tag 一致，共同改动文件保留双方有效行为。`v4.0.59` 之后的 3 个未发布提交不在候选中。
- A3：fork 的构建标识、预设 `hidden` 过滤、模型徽章与快捷切换（含 Grok Build）、自动审查模型同步、连通性测试、六个字段的跨应用导入、双官网、供应商菜单与排序、左键自定义且只应用一次、侧栏显隐、托盘左键契约均保留，并有回归用例或源码证据。
- A4：updater 与 `stream_check` 可达链路仍不可达。fork CI、tunecc repository、`createUpdaterArtifacts: false` 和 `codegen-units = 1` 保持。当前没有未决的直接功能重叠。
- A5：DeepSeek 峰谷计价、长上下文计价图标、预设目录更新、Gemini Helium 定价、Codex compaction 透传、DeepSeek Harness 子会话隐藏、CodeBuddy 缺少 CLI 的说明、POSIX 路径加引号、Linux 终端 PATH 查找，按上游行为落地，且不覆盖 A3 的 fork 行为。
- A6：八个 locale 保留 fork 专属键并合入上游新增和改写键，按对象作用域重复键为零。`forkOnlyLocaleKeys.ts` 与实测差集一致。
- A7：四处版本字段为 `4.0.59-1`。CHANGELOG 同时保留上游 4.0.59 与 fork release 段落。release notes 和 `src/whats-new/4.0.59.json` 存在且来自目标 tag。
- A8：`scripts/fidelity-v459.py` 对四个参照给出可复算归因，无未归因残余。
- A9：前端 `pnpm typecheck`、`pnpm format:check`、`pnpm knip`，以及分批低并发的单元测试；后端 `cargo fmt --check`、先无锁后锁定的 `cargo check`、`cargo clippy` 和分线程测试。失败或环境阻塞如实记录，不算通过。检查报告写明是分批执行，而不是一次整跑 `pnpm test:unit`。
- A10：Build 与 Verify 不推送、不打 tag、不合并、不删除 worktree。主工作区的 `scripts/clean-target.sh` 不被纳入或修改。
