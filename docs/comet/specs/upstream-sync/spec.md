# 完整目标规格：upstream-sync

本规格描述本 change 归档后的 upstream-sync 能力状态：fork 仓库以 `v4.0.62^{}` 为新基线，全部 fork 魔改以可追溯方式叠加在完整上游功能之上。

## Requirement: 同步基线与重放

同步目标为已发布 annotated tag `v4.0.62^{}`（`bca0bb63986be5d99b1de4229e5a1ae3f73fe8ba`）；该 tag 之后 `upstream/main` 的 7 个未发布提交不纳入。同步前以本地 `pre-sync-v462` 记录 fork 基线（`19f26a1efd985a6afdb552831b47daf18f1a97e1`）。基线切换通过 `git rebase --onto v4.0.62^{} v4.0.61^{}` 完成，被重放的是已在 `v4.0.61^{}` 上重放过的 281 个 fork 提交（取消的 v461 轮成果 `8c4c7e0cd`，其 fork 差异面与同步前 `main` 一致），等价于 `v4.0.60..main` 的 281 个非 merge fork 提交按原顺序重放到 `v4.0.62^{}`，禁止 merge 或 cherry-pick。v461 轮的额外版本提交不单独重放，内容并入本轮收尾提交。`replay-map.tsv` 对每个提交的 patch-id 相同、差异、被上游消化或判空丢弃给出逐条归因。

## Requirement: 同步方式与配置护栏

同步上游只允许 rebase/重放，禁止用 merge 或 cherry-pick 把上游提交并入 fork 历史；任何触碰上游内容的提交（含空提交/判空丢弃）都必须产出对应轮次的 `replay-map.tsv` 与保真证据，否则不得提交。每轮同步必须运行 `python3 scripts/sync-invariants.py`（先 `git fetch upstream --tags`；默认 target 由 `package.json` 版本去 `-N` 推导、previous 取前一 semver tag，可用参数覆盖）：校验 `src-tauri/Cargo.toml`、`.github/workflows/ci.yml`、`.github/workflows/release.yml` 相对上游目标的差异行数与 `scripts/sync-invariants.json` 基线一致、变化即报；校验 `Cargo.toml` 的 `codegen-units = 1` 与 tunecc repository、无 updater、CI 保留 `macos-15-intel` / 5 处 `continue-on-error`、release 保留 fork 仓库与 `-N` tag 守卫、历史无 merge 提交；非零退出阻断交付。经评估不恢复 `ci.yml` 的 `schedule:` / `workflow_dispatch:` 旧裁剪，保留上游触发配置，README:115/116 与 HOW_TO §4.33 记录该结论；`v4.0.51-1` 因带外 merge 发布 `codegen-units = 16` 作为历史发布异常记录，不重写历史，当前及后续发布必须保持 1。

## Requirement: 上游功能完整落地

`v4.0.60..v4.0.62` 的 75 个非 merge 提交所引入的功能与修复完整进入候选。v4.0.61 部分：Claude 聚合模式 Haiku / Sonnet / Opus / Fable 四档独立绑定与档位实际模型展示；Codex 从聚合切回直连后 GPT 会话可用；Codex 自定义工具在 namespace 内保留；DeepSeek 思考内容保留；Gemini 历史回复按文本校验；Claude Opus 5.6 / Sonnet 5.6 价格与自适应思考；AGY 账号切换、额度查询与 Windows 升级修复；OpenCode Desktop 识别；Codex npm 升级平台包检查；DSH 安装脚本放行；Scoop 全局升级；请求日志思考强度列；OpenRouter Key 额度；MiniMax Code 顾问用量；MiMo / Volcengine 计费周期；Copilot 已用次数悬停；系统时间调快后的用量导入；Skill 记录清理；skills.sh 200 条；模型列表分页；腾讯 Token Plan 新端点；统一供应商空模型名；SOCKS5 远程 DNS；macOS 托盘面板全屏与焦点。v4.0.62 部分：Kimi 官方卡额度；保存卡片时保留 Codex 已选模型与思考强度；Ultrafast 用量标签与计价；速度估计排除首 token 等待；Qoder 并入授权中心共享账号组；NVM for Windows 2.x 代理安装定位；Gemini CLI 流错误日志；Antigravity 与 DeepSeek Harness 思考强度；路由模式 Opus / Sonnet 5.6 目录 ID；AGY 额度查询提示安装 CLI；历史迁移期间的 Codex 轮次保留；模型切换压缩重路由；Gemini Native 函数声明限制与按需工具搜索；官方镜像 WebSocket 偏好；OpenCode 预设新端点；Kimi K3.2 Flash 定价；统一供应商管理页恢复添加按钮与保存处理修正；关闭 Tauri asset protocol；删除未使用的 Rust 代码与 665 条文案；依赖与图标裁剪；CI 调整；八语文案与文档刷新；以及 v4.0.61、v4.0.62 发布物料。仅上游改动的文件取上游内容；与 fork 共同改动的文件保留双方有效行为。

## Requirement: fork 行为保真

fork 的构建标识、DevPanel、README 差异清单、模型徽章与快捷切换（含 Grok Build 原生格式）、Claude 自动审查模型同步、供应商连通性测试、跨应用导入六个字段、双官网链接、供应商右键完整菜单与置顶置底、添加供应商左键自定义/右键预设且自定义只应用一次、侧栏面板显隐、批量测试面板、托盘左键切换主窗口及原生菜单左键契约均保持。预设白名单与 `hidden` 字段/过滤均已删除，预设 id 仍按原数组下标编号。应用内更新链路（`UpdateContext`/`updater`/检查更新 UI）与 `stream_check` 可达性探测链路保持移除（`stream_check_logs` 仅保留兼容表结构与旧行清理），不恢复；`table.tsx` 由 fork 自维护（见 `docs/HOW_TO_REBASE_UPSTREAM.md` §4）。`tunecc` repository、`createUpdaterArtifacts: false` 和 `codegen-units = 1` 当前保持；`Cargo.toml` 相对上游只保留版本、repository、移除 `tauri-plugin-updater` 和 `codegen-units = 1` 四处差异。上游对更新按钮或其他更新器链路的修复不得把已关闭的更新器重新打开。v4.0.59 同步后删除的 Linux RPM 更新模块保持删除。

## Requirement: 功能重叠决策

对上游与 fork 的用户可见行为逐项比对；没有直接重叠时并存落地。v4.0.62 这一轮已核对 35 个上游提交、fork 关键词零命中和共同改动文件，没有发现直接重叠：上游删除的 665 条文案不被 fork 代码引用，按上游删除；上游删除的无调用 Rust 代码不被 fork 新增代码引用，按上游删除；上游恢复的统一供应商页内「添加统一供应商」按钮与 fork 页头「添加供应商」左右键分流并存；上游保存卡片保留 Codex 已选模型与 fork 模型快捷切换并存；上游托盘 Kimi 额度与 fork 托盘左键契约并存。v4.0.61 这一轮已核对的共同改动同样没有直接重叠：上游 Claude 聚合四档绑定与 fork 的 `CLAUDE_CODE_AUTO_MODE_MODEL` 自动审查模型同步处于不同层级（档位模型 vs auto 模式分类器模型），并存落地。发现新的直接重叠时暂停实现，给出上游、fork 与混合方案在输入、输出、兼容性和回归面上的影响及推荐，取得用户明确选择后写入正式产物并继续。

## Requirement: 物料与地域化

四个版本字段统一为 `4.0.62-1`。CHANGELOG 保留上游 4.0.61、4.0.62 段落并保留 fork release 段落；release notes 和 `src/whats-new/4.0.61.json`、`4.0.62.json` 来自目标 tag。八个 locale 合入上游新增、改写与删除键并保留 fork 专属键，按对象作用域重复键为零，fork 代码引用的键在英文中全部存在；`forkOnlyLocaleKeys.ts` 与常驻脚本重算的 fork-only 候选集精确相等且键均有源码引用（见 fork-only 键来历）。

## Requirement: 上游删除文件去向与 fork 测试守卫

对上游本轮删除或重命名的文件逐个给出处置（跟删 / fork 自用并登记 / 迁移），并把处置表写入当轮验证报告；knip 保持在门禁中。`src/components/ui/table.tsx` 为上游删除、fork 自用保留并在 `scripts/sync-invariants.json` 的 `upstream_deleted_kept` 登记；常驻脚本对 `previous..target` 逐个核对去向，fork 仍存在但未登记或清单陈旧即失败。fork 自己的测试文件（相对上游目标独立的文件，当前 23 个）与关键 fork 测试段（当前含 `gemini_auth.rs` 的 3 个 Packycode 测试与 `tray/tests.rs` 左键契约测试）必须登记在脚本清单中，缺失、新增未登记或上游同路径回归都会失败；每轮冲突解决前后逐段对照，不得被上游重写静默冲掉。

## Requirement: fork-only locale 键来历

常驻脚本按「当前 `en.json` 叶键 − 上游目标 tag 的 `en.json` 叶键」重算 fork-only 候选集，并与 `FORK_ONLY_LOCALE_KEYS` 精确相等（当前 105 个）；清单中的键必须在 `src` 有精确字面量引用，或属于清单登记的 5 个 `connectivityTest.*` 动态拼接键；`de` / `ko` / `ru` / `tr` 不得包含 fork-only 键。禁止用差集自动生成清单，也禁止用同义反复的测试豁免替代来历校验。

## Requirement: 历史冲突标记已知欠账与计数

`v4.0.62` 基线保留的旧中间态提交中有文件内容含 `<<<<<<<` / `=======`（审计快照 146/287 个非 merge 提交，HEAD 树干净），属于不可改写历史的已知欠账，不追溯重写。任何新同步重放不得再引入冲突标记，HEAD 代码路径必须零标记；每轮验收报告必须固定引用 `python3 scripts/sync-invariants.py` 输出的历史冲突标记提交准确分子/分母，不得只报引入提交数或省略。

## Requirement: 验收独立性与负向检查

Verify 必须独立执行每轮同步或流程 change 的构建、测试与只读检查，不得自审或仅采信 Builder 证据；报告把每条检查标记为 `new` / `rerun` / `reused` 并分别统计数量，`reused` 必须注明对应 Builder 检查索引与不重跑理由，失败、超时、被排除或未执行的检查只能记为 failed / blocked / not-run 并保留日志，不得记为通过。验收必须包含三类负向检查：上游本轮删除/重命名文件去向、fork 测试文件与测试段完整性、fork-only locale 键来历；对上游本轮改动的交集文件逐个审阅并给出结论。每轮固定输出历史冲突标记提交数与 HEAD 树零标记；验收表数字由命令输出生成而非手工填写；上一轮「已知限制 / 跳过项」列入下一轮必查清单；发 tag 前必须运行一次 Windows CI 并记录结果。

## Requirement: 保真核对与验证

每轮同步必须运行 `python3 scripts/sync-invariants.py` 并收入其输出与退出码，常驻脚本不替代当轮 `scripts/fidelity-v462.py` 等保真证据。`scripts/fidelity-v462.py` 以上游目标、上一版 tag、同步前 fork 和候选四个参照，逐文件核对增删行多重集、共同差异文件集、fork 差异面与 locale 键序，所有残差逐行归因。前端执行 typecheck、format、knip 与低并发分批测试；后端执行 fmt、无锁与锁定 check、clippy 与分线程测试；结果按实际命令、目录、状态和日志引用记录，失败或环境阻塞不作为通过。不得把分批测试写成一次整跑 `pnpm test:unit`。

## Requirement: 归档提交只放文档

Comet 归档提交（`chore(native): archive ...` / `chore: archive ...`）只包含 `docs/comet/archive/<date>-<change>/` 下的文档与流程产物，不得混入源码、测试、配置、locale 或普通文档修复；这些改动必须在归档前单独提交。历史提交 `fda5ccced`（2026-08-21）曾把源码改动混入归档提交，属于不可改写历史的已知欠账，不追溯重写；自本规格起所有新归档提交遵守本要求。

## Requirement: 交付边界

Build 与 Verify 只形成候选和验收结论，不执行 push、force push、tag、PR、merge 或工作区删除。主工作区未跟踪的 `scripts/clean-target.sh` 不在本 change 范围内，不被纳入或修改；已取消的 v461 工作树与分支本轮只读取。验收通过并归档后的 Git 交付（推送 `origin/main`、创建并推送 `v4.0.62-1` tag 触发 Release CI、清理本轮与 v461 轮遗留的工作树、分支和安全 ref）需要本轮单独授权。
