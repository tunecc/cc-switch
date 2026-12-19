# 目标

把 fork `tunecc/cc-switch` 的 `main` 从当前上游基线 `v4.0.54` 同步到最新已发布 tag `v4.0.58`，完整保留 fork 自己的功能和约束，并让全部 fork 提交在新基线上按原顺序重放。同步过程中若发现上游新增能力会与 fork 功能发生用户可见的直接重叠，先列出事实和取舍分析并询问用户，再决定保留上游、保留 fork 或混合合并。

用户原始请求：继续同步上游更新，保留我们自己的修改。如果我们做的功能上游有增加了，我们你就询问一下，分析一下，看一下保留上游的还是我们自己的更好。

# 范围

## 同步区间与基线

- 上游仓库 `farion1231/cc-switch`（远端 `upstream`），目标只锁定已发布 annotated tag `v4.0.58^{}` = `9c4ed616eda5ae72d5274e5ac3cde224c4b87f6e`。
- `v4.0.54..v4.0.58` 共 130 个非 merge 提交；`v4.0.58` 与当前 `main` 的 merge-base 为 `89ba960397b01acb848b6727bc355e8a015c27a0`（即 `v4.0.54^{}`）。`v4.0.54..main` 当前 fork 侧共 267 个非 merge 提交，全部按原顺序重放。
- `upstream/main` 在 `v4.0.58` 之后还有 1 个未发布提交 `0b7e5cba5`（Gemini Helium 定价 seed），本轮不纳入。
- 同步前建立本地安全 ref `pre-sync-v458` 指向同步前 `main`，不推送。使用 `git rebase v4.0.58^{}` 重放 fork 提交，不使用 merge 或 cherry-pick。
- 主工作区未跟踪的 `scripts/clean-target.sh` 不属于本 change；本次在独立 worktree `.worktrees/sync-upstream-latest-minor` 中实施，不修改、不删除该文件。

## 功能交集调查与决策规则

- 已核对 `v4.0.54..v4.0.58` 的提交主题及 AddProviderDialog、ProviderPresetSelector、ProviderCard、ProviderList、App、tray.rs 等 fork 高频文件：上游新增/修改集中在应用安装渠道、额度节奏、模型目录与定价、代理协议、Codex/Gemini 支持、预设更新、Sessions 与 UI 修复；暂未发现上游新增「左键直达自定义/右键完整预设」「模型徽章快捷切换」「托盘左键切换主窗口」「供应商右键菜单/置顶置底」「跨应用导入」「连通性测试」「侧栏显隐」「双官网链接」等同功能。
- 实施前以实际三方 diff 再核对一次，包括 fork 专属标识符与上游 diff 的命中、两侧同文件改动和冲突模拟。
- 若出现会改变用户可见结果的直接功能重叠：暂停实现，输出「保留 fork / 采用上游 / 混合合并」的输入输出影响和推荐，取得用户明确选择后继续；没有直接重叠时不为每个上游新功能逐项发问。

## 上游能力落地

- 完整落地 `v4.0.55`、`v4.0.56`、`v4.0.57`、`v4.0.58` 的已发布功能和修复，包括应用安装渠道与版本探测、额度节奏提示与开关、用量/定价数据源与模型信息、Codex 模型目录及协议修复、Gemini 工具枚举与流式修复、Skills 复制、Sessions 导出、预设变更、UI/i18n 修复和发布物料。
- 八个 locale 合入上游新增与改写键，保留 fork 专属键；按对象作用域核对重复键为零，键序可复算。
- CHANGELOG 保留上游 4.0.55–4.0.58 段落并插回 fork 版本段落；release notes 与 `src/whats-new/4.0.55.json`–`4.0.58.json` 取自目标 tag。
- 四个版本字段按 fork 惯例统一为 `4.0.58-1`：package.json、src-tauri/Cargo.toml、src-tauri/Cargo.lock、src-tauri/tauri.conf.json。

## fork 保留域

- `IS_FORK_BUILD` / `__CCS_FORK_BUILD__`、DevPanel、fork 标识与仓库地址；README 中的 fork 差异清单按既有惯例更新。
- 模型徽章与快捷切换（含 Grok Build 原生配置）、Claude 自动审查模型同步、供应商连通性测试、跨应用供应商导入、双官网链接、供应商右键完整菜单与置顶置底、添加供应商左键自定义/右键预设且自定义只应用一次、侧栏面板显隐、托盘左键切换主窗口与原生菜单左键契约。
- fork 预设过滤删除后的终态（白名单文件保持删除、表单只过滤 `hidden`）、`forkOnlyLocaleKeys.ts` 实测清单。
- updater、`stream_check` 可达链路、fork CI 约束、`createUpdaterArtifacts: false`、tunecc repository 与 `codegen-units = 1` 保持既有裁剪状态。

## 目录结构

### 新建或更新

- `docs/comet/changes/sync-upstream-latest-minor/brief.md`：本轮范围、决定、非目标和验收。
- `docs/comet/changes/sync-upstream-latest-minor/specs/upstream-sync/spec.md`：归档后的完整 upstream-sync 目标状态。
- `scripts/fidelity-v458.py`：四 ref 保真核对脚本（上游目标/前版、同步前 fork、候选），沿用逐文件增删行多重集、locale 键序与 fork 差异面口径。
- `docs/HOW_TO_REBASE_UPSTREAM.md`：登记 v4.0.54–v4.0.58 的叠加要点、冲突处理与验证数据。
- `docs/comet/changes/sync-upstream-latest-minor/replay-map.tsv`：267 个 fork 提交的逐条重放归因。
- `README.md`、`CHANGELOG.md`、release notes、`src/whats-new/` 与八个 locale：按上游发布内容和 fork 惯例更新。
- 上述之外的源码与测试文件：按 `git rebase` 与冲突解决结果更新，确保上游改动与 fork 行为叠加。

### 明确不建

- 不纳入 `upstream/main` 上 `v4.0.58` 之后的未发布提交。
- 不新增或扩展 fork 功能，不为上游新增官方账号卡等能力追加 fork 入口。
- 不恢复 updater 或 `stream_check` 可达链路，不修改 `scripts/clean-target.sh`。
- 不执行 push、force push、tag、PR、merge 或工作区清理；Git 交付另行取得授权。

# 非目标

- 不把本轮同步改成普通功能开发或另一个独立需求。
- 不把上游每个新功能都当作与 fork 冲突；只有实际出现用户可见的直接重叠才暂停询问。
- 不把 Build/Verify 的检查结果当作 Git 交付授权。
- 不对本地安全 ref、未跟踪文件或主工作区做破坏性操作。

# Open questions

无。用户已明确选择锁定已发布 tag `v4.0.58`，不纳入 tag 后的未发布提交。若后续实际 diff 出现新的直接功能重叠，按上述决策规则暂停并重新提问。

# 验收示例

- A1：候选分支以 `v4.0.58^{}` 为 merge-base，`v4.0.54..main` 的 267 个 fork 提交全部按原顺序重放，每个判空、跳过或 patch-id 差异都有 `replay-map.tsv` 逐条归因。
- A2：`v4.0.54..v4.0.58` 的 130 个上游提交已落地，目标文件与上游一致或按 fork 规则完成可解释叠加；`v4.0.58` 后的未发布提交不在候选分支中。
- A3：fork 的构建标识、预设过滤终态、模型徽章/快捷切换（含 Grok Build）、自动审查模型同步、连通性测试、跨应用导入、双官网链接、供应商菜单/排序、左键自定义/右键预设、侧栏显隐和托盘左键契约均保留且有回归用例或源码证据。
- A4：updater 与 `stream_check` 可达链路仍不可达，fork CI、仓库标识、`createUpdaterArtifacts: false` 和 `codegen-units = 1` 保持；未发现直接功能重叠，或重叠已按用户明确选择处理。
- A5：上游 v4.0.55–v4.0.58 的应用/额度/定价/用量/Codex/Gemini/代理/Skills/Sessions/UI 关键功能按上游行为落地，交叉文件保留双方有效改动。
- A6：八个 locale 保留 fork 专属键、合入上游新增和改写键，重复键为零；`forkOnlyLocaleKeys.ts` 与实测差集一致。
- A7：四处版本字段为 `4.0.58-1`；CHANGELOG 同时保留上游 4.0.55–4.0.58 与 fork release 段落，release notes 和 whats-new 文件存在且来自目标 tag。
- A8：`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、按用户要求分批低并发运行的单元测试、`cargo fmt --check`、先无锁后锁定的 `cargo check`、`cargo clippy` 和分线程 Rust 测试按实际结果记录；失败或环境阻塞如实报告。
- A9：运行 `scripts/fidelity-v458.py`，对上游新增行、fork 新增行、共同差异文件集、逐文件增删行多重集和 locale 键序给出可复算归因，无未归因残余。
- A10：Build/Verify 期间不推送、不打 tag，主工作区既有未跟踪的 `scripts/clean-target.sh` 未被纳入或修改。
