# 完整目标规格：upstream-sync

本规格描述本 change 归档后的 upstream-sync 能力状态：fork 仓库以 `v4.0.62^{}` 为新基线，全部 fork 魔改以可追溯方式叠加在完整上游功能之上。

## Requirement: 同步基线与重放

同步目标为已发布 annotated tag `v4.0.62^{}`（`bca0bb63986be5d99b1de4229e5a1ae3f73fe8ba`）；该 tag 之后 `upstream/main` 的 7 个未发布提交不纳入。同步前以本地 `pre-sync-v462` 记录 fork 基线（`19f26a1efd985a6afdb552831b47daf18f1a97e1`）。基线切换通过 `git rebase --onto v4.0.62^{} v4.0.61^{}` 完成，被重放的是已在 `v4.0.61^{}` 上重放过的 281 个 fork 提交（取消的 v461 轮成果 `8c4c7e0cd`，其 fork 差异面与同步前 `main` 一致），等价于 `v4.0.60..main` 的 281 个非 merge fork 提交按原顺序重放到 `v4.0.62^{}`，禁止 merge 或 cherry-pick。v461 轮的额外版本提交不单独重放，内容并入本轮收尾提交。`replay-map.tsv` 对每个提交的 patch-id 相同、差异、被上游消化或判空丢弃给出逐条归因。

## Requirement: 上游功能完整落地

`v4.0.60..v4.0.62` 的 75 个非 merge 提交所引入的功能与修复完整进入候选。v4.0.61 部分：Claude 聚合模式 Haiku / Sonnet / Opus / Fable 四档独立绑定与档位实际模型展示；Codex 从聚合切回直连后 GPT 会话可用；Codex 自定义工具在 namespace 内保留；DeepSeek 思考内容保留；Gemini 历史回复按文本校验；Claude Opus 5.6 / Sonnet 5.6 价格与自适应思考；AGY 账号切换、额度查询与 Windows 升级修复；OpenCode Desktop 识别；Codex npm 升级平台包检查；DSH 安装脚本放行；Scoop 全局升级；请求日志思考强度列；OpenRouter Key 额度；MiniMax Code 顾问用量；MiMo / Volcengine 计费周期；Copilot 已用次数悬停；系统时间调快后的用量导入；Skill 记录清理；skills.sh 200 条；模型列表分页；腾讯 Token Plan 新端点；统一供应商空模型名；SOCKS5 远程 DNS；macOS 托盘面板全屏与焦点。v4.0.62 部分：Kimi 官方卡额度；保存卡片时保留 Codex 已选模型与思考强度；Ultrafast 用量标签与计价；速度估计排除首 token 等待；Qoder 并入授权中心共享账号组；NVM for Windows 2.x 代理安装定位；Gemini CLI 流错误日志；Antigravity 与 DeepSeek Harness 思考强度；路由模式 Opus / Sonnet 5.6 目录 ID；AGY 额度查询提示安装 CLI；历史迁移期间的 Codex 轮次保留；模型切换压缩重路由；Gemini Native 函数声明限制与按需工具搜索；官方镜像 WebSocket 偏好；OpenCode 预设新端点；Kimi K3.2 Flash 定价；统一供应商管理页恢复添加按钮与保存处理修正；关闭 Tauri asset protocol；删除未使用的 Rust 代码与 665 条文案；依赖与图标裁剪；CI 调整；八语文案与文档刷新；以及 v4.0.61、v4.0.62 发布物料。仅上游改动的文件取上游内容；与 fork 共同改动的文件保留双方有效行为。

## Requirement: fork 行为保真

fork 的构建标识、DevPanel、README 差异清单、模型徽章与快捷切换（含 Grok Build 原生格式）、Claude 自动审查模型同步、供应商连通性测试、跨应用导入六个字段、双官网链接、供应商右键完整菜单与置顶置底、添加供应商左键自定义/右键预设且自定义只应用一次、侧栏面板显隐、批量测试面板、托盘左键切换主窗口及原生菜单左键契约均保持。预设白名单与 `hidden` 字段/过滤均已删除，预设 id 仍按原数组下标编号。应用内更新链路（`UpdateContext`/`updater`/检查更新 UI）与 `stream_check` 可达性探测链路保持移除（`stream_check_logs` 仅保留兼容表结构与旧行清理），不恢复；`table.tsx` 由 fork 自维护（见 `docs/HOW_TO_REBASE_UPSTREAM.md` §4）。`tunecc` repository、`createUpdaterArtifacts: false` 和 `codegen-units = 1` 当前保持；`Cargo.toml` 相对上游只保留版本、repository、移除 `tauri-plugin-updater` 和 `codegen-units = 1` 四处差异。上游对更新按钮或其他更新器链路的修复不得把已关闭的更新器重新打开。v4.0.59 同步后删除的 Linux RPM 更新模块保持删除。

## Requirement: 功能重叠决策

对上游与 fork 的用户可见行为逐项比对；没有直接重叠时并存落地。v4.0.62 这一轮已核对 35 个上游提交、fork 关键词零命中和共同改动文件，没有发现直接重叠：上游删除的 665 条文案不被 fork 代码引用，按上游删除；上游删除的无调用 Rust 代码不被 fork 新增代码引用，按上游删除；上游恢复的统一供应商页内「添加统一供应商」按钮与 fork 页头「添加供应商」左右键分流并存；上游保存卡片保留 Codex 已选模型与 fork 模型快捷切换并存；上游托盘 Kimi 额度与 fork 托盘左键契约并存。v4.0.61 这一轮已核对的共同改动同样没有直接重叠：上游 Claude 聚合四档绑定与 fork 的 `CLAUDE_CODE_AUTO_MODE_MODEL` 自动审查模型同步处于不同层级（档位模型 vs auto 模式分类器模型），并存落地。发现新的直接重叠时暂停实现，给出上游、fork 与混合方案在输入、输出、兼容性和回归面上的影响及推荐，取得用户明确选择后写入正式产物并继续。

## Requirement: 物料与地域化

四个版本字段统一为 `4.0.62-1`。CHANGELOG 保留上游 4.0.61、4.0.62 段落并保留 fork release 段落；release notes 和 `src/whats-new/4.0.61.json`、`4.0.62.json` 来自目标 tag。八个 locale 合入上游新增、改写与删除键并保留 fork 专属键，按对象作用域重复键为零，fork 代码引用的键在英文中全部存在；`forkOnlyLocaleKeys.ts` 与实测 fork-only 差集一致。

## Requirement: 保真核对与验证

`scripts/fidelity-v462.py` 以上游目标、上一版 tag、同步前 fork 和候选四个参照，逐文件核对增删行多重集、共同差异文件集、fork 差异面与 locale 键序，所有残差逐行归因。前端执行 typecheck、format、knip 与低并发分批测试；后端执行 fmt、无锁与锁定 check、clippy 与分线程测试；结果按实际命令、目录、状态和日志引用记录，失败或环境阻塞不作为通过。不得把分批测试写成一次整跑 `pnpm test:unit`。

## Requirement: 归档提交只放文档

Comet 归档提交（`chore(native): archive ...` / `chore: archive ...`）只包含 `docs/comet/archive/<date>-<change>/` 下的文档与流程产物，不得混入源码、测试、配置、locale 或普通文档修复；这些改动必须在归档前单独提交。历史提交 `fda5ccced`（2026-08-21）曾把源码改动混入归档提交，属于不可改写历史的已知欠账，不追溯重写；自本规格起所有新归档提交遵守本要求。

## Requirement: 交付边界

Build 与 Verify 只形成候选和验收结论，不执行 push、force push、tag、PR、merge 或工作区删除。主工作区未跟踪的 `scripts/clean-target.sh` 不在本 change 范围内，不被纳入或修改；已取消的 v461 工作树与分支本轮只读取。验收通过并归档后的 Git 交付（推送 `origin/main`、创建并推送 `v4.0.62-1` tag 触发 Release CI、清理本轮与 v461 轮遗留的工作树、分支和安全 ref）需要本轮单独授权。
