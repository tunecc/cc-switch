# 完整目标规格：upstream-sync

本规格描述本 change 归档后的 upstream-sync 能力状态：fork 仓库以 `v4.0.58^{}` 为新基线，全部 fork 魔改以可追溯方式叠加在完整上游功能之上。

## Requirement: 同步基线与重放

同步目标为已发布 tag `v4.0.58^{}`，不纳入 tag 后的未发布提交。同步前以本地 `pre-sync-v458` 记录 fork 基线。基线切换通过 `git rebase v4.0.58^{}` 完成，`v4.0.54..main` 的 267 个 fork 提交按原顺序重放，禁止 merge 或 cherry-pick。`replay-map.tsv` 对每个提交的 patch-id 相同、差异、被上游消化或判空丢弃给出逐条归因。

## Requirement: 上游功能完整落地

`v4.0.54..v4.0.58` 的 130 个提交所引入的功能与修复完整进入候选，包括应用安装渠道与版本探测、额度节奏提示及开关、用量与定价数据源、Codex 模型目录与协议、Gemini 工具枚举与流式处理、Skills 复制、Sessions 导出、预设更新、UI/i18n 修复及四个版本的发布物料。仅上游改动的文件取上游内容；与 fork 共同改动的文件保留双方有效行为。

## Requirement: fork 行为保真

fork 的构建标识、DevPanel、README 差异清单、模型徽章与快捷切换（含 Grok Build 原生格式）、Claude 自动审查模型同步、供应商连通性测试、跨应用导入、双官网链接、供应商右键完整菜单与置顶置底、添加供应商左键自定义/右键预设、侧栏面板显隐、托盘左键切换主窗口及原生菜单左键契约均保持。预设过滤终态为白名单文件删除、表单只过滤 `hidden`。updater 与 `stream_check` 可达链路、fork CI 裁剪、tunecc repository、`createUpdaterArtifacts: false` 和 `codegen-units = 1` 不恢复或改变。

## Requirement: 功能重叠决策

对上游与 fork 的用户可见行为逐项比对；没有直接重叠时并存落地。发现直接重叠时暂停实现，给出上游、fork 与混合方案在输入、输出、兼容性和回归面上的影响及推荐，取得用户明确选择后写入正式产物并继续。

## Requirement: 物料与地域化

四个版本字段统一为 `4.0.58-1`。CHANGELOG 保留上游 4.0.55–4.0.58 段落并保留 fork release 段落；release notes 和 `src/whats-new/4.0.55.json`–`4.0.58.json` 来自目标 tag。八个 locale 合入上游新增和改写键并保留 fork 专属键，按对象作用域重复键为零；`forkOnlyLocaleKeys.ts` 与实测 fork-only 差集一致。

## Requirement: 保真核对与验证

`scripts/fidelity-v458.py` 以上游目标/前版、同步前 fork 和候选四个参照，逐文件核对增删行多重集、共同差异文件集、fork 差异面与 locale 键序，所有残差逐行归因。前端执行 typecheck、format、knip 与低并发分批测试；后端执行 fmt、无锁与锁定 check、clippy 与分线程测试；结果按实际命令、目录、状态和日志引用记录，失败或环境阻塞不作为通过。

## Requirement: 交付边界

Build 与 Verify 只形成候选和验收结论，不执行 push、force push、tag、PR、merge 或工作区删除。主工作区未跟踪的 `scripts/clean-target.sh` 不在本 change 范围内，不被纳入或修改。Git 交付需要单独授权。
