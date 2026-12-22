# 完整目标规格：upstream-sync

本规格描述本 change 归档后的 upstream-sync 能力状态：fork 仓库以 `v4.0.60^{}` 为新基线，全部 fork 魔改以可追溯方式叠加在完整上游功能之上。

## Requirement: 同步基线与重放

同步目标为已发布 tag `v4.0.60^{}`（`4e9fb3075fa6bd495bbe9da040d85c5f4272f38b`）；该 tag 之后当前没有未发布提交，不纳入任何 tag 后提交。同步前以本地 `pre-sync-v460` 记录 fork 基线（`cb174b248735ff698692198a7b1ea1ceaa1f4210`）。基线切换通过 `git rebase v4.0.60^{}` 完成，`v4.0.59..main` 的 275 个非 merge fork 提交按原顺序重放，禁止 merge 或 cherry-pick。`replay-map.tsv` 对每个提交的 patch-id 相同、差异、被上游消化或判空丢弃给出逐条归因。

## Requirement: 上游功能完整落地

`v4.0.59..v4.0.60` 的 24 个非 merge 提交所引入的功能与修复完整进入候选，包括桌面端一键重启 Codex / Claude Desktop / Antigravity、Apps 页折叠安装的待更新数量、工具升级确认弹窗设计对齐、保存用量设置后停止官方 Antigravity 卡片轮询、AGY 网关地址与模型校验及每个栈成员模型列表、OpenClaw 按 agent SQLite 读取实时会话、打包应用 CSP 允许 blob 图片、npm/pnpm 安装的 Node 版本检查、MCP `toolCallTimeoutMs` 转 Codex 原生秒数、Codex TOML 数字分隔符、Codex 上下文限制编辑保留说明示例、代理无工具时去掉 `tool_choice`、大请求压缩、预设更新（Anthropic API / Gemini API、APIKEY.FUN 新端点、Gemini 4 Argon 替换），以及八语界面文案与文档刷新（含删除两条不可达前端路径），还有 v4.0.60 发布物料。上一轮未发布的 3 个提交随本 tag 发布，本轮一并落地。仅上游改动的文件取上游内容；与 fork 共同改动的文件保留双方有效行为。

## Requirement: fork 行为保真

fork 的构建标识、DevPanel、README 差异清单、模型徽章与快捷切换（含 Grok Build 原生格式）、Claude 自动审查模型同步、供应商连通性测试、跨应用导入六个字段、双官网链接、供应商右键完整菜单与置顶置底、添加供应商左键自定义/右键预设且自定义只应用一次、侧栏面板显隐、托盘左键切换主窗口及原生菜单左键契约均保持。预设过滤终态为白名单文件删除、表单只过滤 `hidden`。updater 与 `stream_check` 可达链路、fork CI 裁剪、tunecc repository、`createUpdaterArtifacts: false` 和 `codegen-units = 1` 不恢复或改变。上游对自动下载期间更新按钮的修复不得把已关闭的更新器重新打开。v4.0.59 同步后删除的 Linux RPM 更新模块保持删除。

## Requirement: 功能重叠决策

对上游与 fork 的用户可见行为逐项比对；没有直接重叠时并存落地。v4.0.60 这一轮已核对的共同改动没有直接重叠：更新按钮修复与 fork 关闭的应用内更新器并存（保留 fork 裁剪）；预设目录更新保留 `hidden` 接口与过滤；八语文案与文档刷新合入后保留 fork 专属键与差异清单；删除的两条不可达前端路径不影响 fork 的供应商列表与菜单行为；CI 路径过滤新增 `desktop_app` 不改变 fork CI 约束。发现新的直接重叠时暂停实现，给出上游、fork 与混合方案在输入、输出、兼容性和回归面上的影响及推荐，取得用户明确选择后写入正式产物并继续。

## Requirement: 物料与地域化

四个版本字段统一为 `4.0.60-1`。CHANGELOG 保留上游 4.0.60 段落并保留 fork release 段落；release notes 和 `src/whats-new/4.0.60.json` 来自目标 tag。八个 locale 合入上游新增和改写键并保留 fork 专属键，按对象作用域重复键为零；`forkOnlyLocaleKeys.ts` 与实测 fork-only 差集一致。

## Requirement: 保真核对与验证

`scripts/fidelity-v460.py` 以上游目标、上一版 tag、同步前 fork 和候选四个参照，逐文件核对增删行多重集、共同差异文件集、fork 差异面与 locale 键序，所有残差逐行归因。前端执行 typecheck、format、knip 与低并发分批测试；后端执行 fmt、无锁与锁定 check、clippy 与分线程测试；结果按实际命令、目录、状态和日志引用记录，失败或环境阻塞不作为通过。不得把分批测试写成一次整跑 `pnpm test:unit`。

## Requirement: 交付边界

Build 与 Verify 只形成候选和验收结论，不执行 push、force push、tag、PR、merge 或工作区删除。主工作区未跟踪的 `scripts/clean-target.sh` 不在本 change 范围内，不被纳入或修改。验收通过并归档后的 Git 交付（推送 `origin/main`、创建并推送 `v4.0.60-1` tag 触发 Release CI、清理工作树与分支）需要本轮单独授权。
