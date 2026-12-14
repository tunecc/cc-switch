# 目标

将 fork `tunecc/cc-switch` 的 `main` 从上游已发布 tag `v4.0.53` 同步到 `v4.0.54`，最终基线为 peeled commit `89ba960397b01acb848b6727bc355e8a015c27a0`。按项目既有同步流程重放当前 fork 的全部 265 个提交，保留 fork 的全部用户可见功能和约束，并完整落地 `v4.0.54` 的上游功能与修复。

用户要求（原话）：继续同步上游更新，保留我们自己的修改。如果我们做的功能上游有增加了，我们你就询问一下，分析一下，看一下保留上游的还是我们自己的更好。

# 范围

## 同步区间与基线

- 上游仓库：`farion1231/cc-switch`，远端名 `upstream`。
- 目标只锁定已发布 tag `v4.0.54`，peeled commit 为 `89ba960397b01acb848b6727bc355e8a015c27a0`。
- 当前上游引用在 `v4.0.54` 之后另有 2 个未发布提交（`06f197cf6`、`f89bd58e6`），本轮不纳入；它们涉及 ZCode 深链配置与文档，留待下一次已发布版本同步。
- 当前 fork 基线为 `main` 的 `aef442200`，相对 `v4.0.53^{}` 有 265 个 fork 提交；同步前建立本地安全参照 `pre-sync-v454` 指向该提交，不推送。
- 使用完整 `git rebase v4.0.54` 重放 fork 提交，不使用 merge 或 cherry-pick。Build/Verify 不推送、不打 tag。
- 未跟踪的 `scripts/clean-target.sh` 属于主工作区既有改动，不纳入本 change，也不修改或删除。

## 功能交集调查

- 上游 `v4.0.53..v4.0.54` 共 16 个提交，主要新增或修复：Antigravity 官方卡与额度查询缓存、Sessions 全应用入口、同仓库同名 Skills 路径、Codex 登录与模型缓存、DeepSeek reasoning / GPT-6.3 Astra / Claude URL / nested tools 代理修复、Tern OMP 过滤、SQLite/FTS5/Codex 缓存回收，以及 v4.0.54 发布物料。
- fork 与目标上游 diff 的文件交集为 20 个文件；合并模拟实际文本冲突仅有 `CHANGELOG.md`、`package.json`、`src-tauri/Cargo.lock`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json` 5 个文件，均属于版本、发布段落或构建物料合并。
- 已核对上游功能入口、数据对象和 fork 关键边界：上游账号卡、额度缓存、Sessions、Skills 与代理修复不重复实现 fork 的模型徽章/快捷切换、连通性测试、跨应用供应商导入、托盘左键契约、供应商右键菜单/置顶置底、侧栏显隐、双官网链接、预设过滤和自动审查模型同步。
- 处理原则：上游新增能力与 fork 能力并存；版本和发布物料保留双方有效内容；locale 合并上游新增/改写键与 fork 专属键；如果实际 rebase 发现未覆盖的直接功能重叠，立即停车，列出“保留 fork / 采用上游 / 混合合并”及输入输出影响，取得用户选择后再继续。

## 上游能力落地

- Antigravity：官方本机登录卡兜底、网关卡刷新提示、额度查询低延迟和缓存/React Query 更新、启动与账号切换的卡片同步。
- Sessions 与 Skills：侧栏和恢复入口打开全部应用的 Sessions；同一仓库同名 Skill 显示仓库内相对路径。
- Codex：按 access token `exp` 判断登录过期、复用同账号缓存官方模型列表、兼容 0.177 终端参数和新模型目录；同步对应八种 locale 文案。
- 代理与协议：DeepSeek plaintext reasoning、GPT-6.3 Astra prompt cache、Claude 完整 endpoint 后缀清理、只扫描直接 `input[]` 项的工具发现。
- 运行时与平台：SQLite/FTS5/Codex replay cache 空闲回收、Windows Tern 管理的 OMP 排除。
- 发布物料：上游 CHANGELOG、三语 release notes、`src/whats-new/4.0.54.json` 和版本字段落地；fork 版本按既有惯例推进为 `4.0.54-1`。

## fork 保留域

- `IS_FORK_BUILD` / `__CCS_FORK_BUILD__`、DevPanel 与 fork 标识。
- fork 预设过滤、模型徽章与快捷切换（包括 Grok Build 原生配置格式）、Claude 自动审查模型同步。
- 供应商连通性探针/逐模型测试、跨应用供应商导入、双官网链接、右键完整菜单与顶部/底部移动、左键直达自定义/右键完整预设、侧栏面板显隐。
- 托盘左键切换主窗口、原生菜单左键契约和面板分支行为。
- updater、`stream_check` 及已明确裁剪的发布域保持不可达；fork CI、仓库标识、`codegen-units = 1` 与发布范围保持。

## 目录结构

### 新建或更新

- `docs/comet/changes/sync-upstream-v454/brief.md`：本轮范围、决定、非目标与验收。
- `docs/comet/changes/sync-upstream-v454/specs/upstream-sync/spec.md`：归档后的完整 upstream-sync 目标状态。
- `scripts/fidelity-v454.py`：四 ref 保真核对脚本，沿用历史逐文件增删行多重集与 locale 键序口径。
- `docs/HOW_TO_REBASE_UPSTREAM.md`：登记 v4.0.54 本轮同步规则、取舍与验证数据。
- `README.md`：仅在上游应用名、版本或 fork 差异清单需要同步时更新。

### 修改

- 重放当前 fork 的 265 个提交并解决 rebase 冲突。
- 合并 20 个共同改动文件；5 个物料冲突保留上游 v4.0.54 发布内容与 fork 版本/发布段落，源码交集保留双方可组合行为。
- 八个 locale 合入上游 Codex/Antigravity 文案与新增键，保留 fork 专属键并核对键序、重复键和版本差异。
- 版本字段统一为 `4.0.54-1`；Cargo.lock 按 fork 依赖图先无锁检查后锁定检查。

### 明确不建

- 不纳入 `upstream/main` 在 `v4.0.54` 之后的 2 个未发布 deep link 提交。
- 不新增或扩展 fork 功能，不将 fork 入口扩展到上游新增官方账号卡。
- 不恢复 updater 或 `stream_check`，不修改 `scripts/clean-target.sh`。
- 不执行 push、force push、tag、PR、merge 或工作区清理。

# 非目标

- 不把本轮同步改造成普通功能开发或另一个独立需求。
- 不在未发现直接重复功能时要求用户在上游和 fork 之间二选一；只有实际出现会改变用户可见结果的重叠才暂停询问。
- 不使用 `upstream/main` 的未发布提交作为验收基线。
- 不把 Build/Verify 检查结果当作 Git 交付授权。

# Open questions

无。当前调查没有发现上游新增功能与 fork 功能发生直接重复；若 rebase 过程产生新的直接重叠，按上述暂停规则重新提问。

# 验收示例

- A1：候选分支以 `v4.0.54^{}` 为 merge-base，重放全部 265 个 fork 提交；每个判空、跳过或 patch-id 差异都有 `replay-map.tsv` 逐条归因。
- A2：`v4.0.54` 的 16 个上游提交已落地，且目标文件与上游一致或按 fork 规则完成可解释叠加；tag 后的 2 个未发布提交不在候选分支中。
- A3：fork 的构建标识、预设过滤、模型徽章/快捷切换、自动审查模型同步、连通性测试、跨应用导入、双官网链接、供应商菜单/排序、添加供应商左右键、侧栏显隐和托盘左键契约均保留。
- A4：updater 与 `stream_check` 仍不可达，fork 的发布范围、CI 约束、仓库标识和 `codegen-units` 保持。
- A5：账号卡、额度缓存、Sessions、Skills、Codex、代理协议、内存回收与 Tern OMP 过滤的上游行为均通过对应源码/测试验收。
- A6：八个 locale 保留 fork 专属键、合入上游新增和改写键，重复键为零，fork-only 统计按当前 `en.json` 与目标 tag 差集复算。
- A7：版本字段为 `4.0.54-1`，CHANGELOG 同时保留上游 `4.0.54` 与 fork release 段落，release notes 和 whats-new 文件存在且内容来自目标 tag。
- A8：`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、分批运行的单元测试、`cargo fmt --check`、先无锁后锁定的 `cargo check`、`cargo clippy` 和分线程 Rust 测试按实际结果记录；失败或环境阻塞如实报告。
- A9：运行 `scripts/fidelity-v454.py`，对上游新增行、fork 新增行、共同差异文件集、逐文件增删行多重集和 locale 键序给出可复算归因，无未归因残余。
- A10：Build/Verify 期间不推送、不打 tag，主工作区既有未跟踪的 `scripts/clean-target.sh` 未被纳入或修改。
