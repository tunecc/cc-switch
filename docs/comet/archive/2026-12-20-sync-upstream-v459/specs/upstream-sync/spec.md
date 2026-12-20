# 完整目标规格：upstream-sync

本规格描述本 change 归档后的 upstream-sync 能力状态：fork 仓库以 `v4.0.59^{}` 为新基线，全部 fork 魔改以可追溯方式叠加在完整上游功能之上。

## Requirement: 同步基线与重放

同步目标为已发布 tag `v4.0.59^{}`（`f9b7253b182adb89e7e8196918e0faa25df4bc74`），不纳入该 tag 之后的未发布提交。同步前以本地 `pre-sync-v459` 记录 fork 基线。基线切换通过 `git rebase v4.0.59^{}` 完成，`v4.0.58..main` 的 272 个非 merge fork 提交按原顺序重放，禁止 merge 或 cherry-pick。`replay-map.tsv` 对每个提交的 patch-id 相同、差异、被上游消化或判空丢弃给出逐条归因。

## Requirement: 上游功能完整落地

`v4.0.58..v4.0.59` 的 16 个非 merge 提交所引入的功能与修复完整进入候选，包括 DeepSeek 峰谷计价、长上下文计价图标、预设目录更新、Gemini Helium 定价、Codex 原生压缩透传、DeepSeek Harness 子会话隐藏、CodeBuddy 缺少 CLI 的说明、POSIX 工具路径加引号、Linux 终端 PATH 查找，以及 v4.0.59 发布物料。仅上游改动的文件取上游内容；与 fork 共同改动的文件保留双方有效行为。

## Requirement: fork 行为保真

fork 的构建标识、DevPanel、README 差异清单、模型徽章与快捷切换（含 Grok Build 原生格式）、Claude 自动审查模型同步、供应商连通性测试、跨应用导入六个字段、双官网链接、供应商右键完整菜单与置顶置底、添加供应商左键自定义/右键预设且自定义只应用一次、侧栏面板显隐、托盘左键切换主窗口及原生菜单左键契约均保持。预设过滤终态为白名单文件删除、表单只过滤 `hidden`。updater 与 `stream_check` 可达链路、fork CI 裁剪、tunecc repository、`createUpdaterArtifacts: false` 和 `codegen-units = 1` 不恢复或改变。上游对应用内更新器的 RPM 6 修复不得把已关闭的更新器重新打开。

## Requirement: 功能重叠决策

对上游与 fork 的用户可见行为逐项比对；没有直接重叠时并存落地。v4.0.59 这一轮已核对的共同改动没有直接重叠：峰谷计价与第二官网、侧栏、导入和审查模型并存；预设目录更新保留 `hidden`；Gemini Helium 定价与 fork 既有数据库迁移并存；1M 预设上下文与 fork 的 Claude `[1M]` 徽章不是同一功能。发现新的直接重叠时暂停实现，给出上游、fork 与混合方案在输入、输出、兼容性和回归面上的影响及推荐，取得用户明确选择后写入正式产物并继续。

## Requirement: 物料与地域化

四个版本字段统一为 `4.0.59-1`。CHANGELOG 保留上游 4.0.59 段落并保留 fork release 段落；release notes 和 `src/whats-new/4.0.59.json` 来自目标 tag。八个 locale 合入上游新增和改写键并保留 fork 专属键，按对象作用域重复键为零；`forkOnlyLocaleKeys.ts` 与实测 fork-only 差集一致。

## Requirement: 保真核对与验证

`scripts/fidelity-v459.py` 以上游目标、上一版 tag、同步前 fork 和候选四个参照，逐文件核对增删行多重集、共同差异文件集、fork 差异面与 locale 键序，所有残差逐行归因。前端执行 typecheck、format、knip 与低并发分批测试；后端执行 fmt、无锁与锁定 check、clippy 与分线程测试；结果按实际命令、目录、状态和日志引用记录，失败或环境阻塞不作为通过。不得把分批测试写成一次整跑 `pnpm test:unit`。

## Requirement: 交付边界

Build 与 Verify 只形成候选和验收结论，不执行 push、force push、tag、PR、merge 或工作区删除。主工作区未跟踪的 `scripts/clean-target.sh` 不在本 change 范围内，不被纳入或修改。Git 交付需要单独授权。
