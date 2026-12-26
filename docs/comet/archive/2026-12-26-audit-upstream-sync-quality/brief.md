# 目标

审查本 fork（tunecc/cc-switch）历次上游同步（上游 farion1231/cc-switch）的质量：同步结果是否完整保留上游改动与 fork 魔改、历轮验收结论是否属实、有哪些没做好的地方，并形成带证据的问题清单与修复建议。本 change 只产出审查报告，不修改实现代码。

# 背景

- fork 采用「把 fork 提交重放到上游已发布 tag 之上」的同步方式（早期为 `git rebase upstream/main`，见 `docs/HOW_TO_REBASE_UPSTREAM.md`；v4.0.40 起每轮附 `replay-map.tsv`）。每轮由模型解决冲突、跑检查、写验收报告。
- 现状：`main` = `19326c3ab`，基线上游 tag 为 `v4.0.62^{}`（`bca0bb639`），fork 版本 `4.0.62-1`。
- 历史规模：Comet 归档的上游同步 change 共 43 个（2026-09-09 `sync-upstream` 至 2026-12-26 `sync-upstream-v462`，目标版本 v3.20.2 → v4.0.62），验收报告合计约 4100 行；另有 Comet 之前的 fork 版本 `v3.9.0-1/-2/-3`、`v3.20.0-1`、`v3.20.1-1`（5 个）。
- 当前 fork 相对 `v4.0.62^{}` 的差异面：src 85 个文件（+9512/−1331）、src-tauri 51 个（+3868/−1414）、tests 48 个（+7110/−327）、scripts 20 个（保真脚本）、.github 3 个（+174/−811）、CHANGELOG / README / package.json / pnpm-lock / knip / vite·vitest 配置各 1 个，另有 docs 下 468 个归档文档文件。
- 最新一轮（v462）验收报告里已有若干自述的遗留项，例如：验收「已在实现会话中完成」、24 项检查中 21 项复用 Builder 自述；历史中 5 个旧提交的中间态带冲突标记；`FORK_REMOVED_LOCALE_KEYS` 列出的 5 个 `streamCheck.*` 键实际仍在 `en.json`（在检查里做了豁免）；`services/stream_check.rs` 是未声明孤儿文件；fork 专属 locale 键在 ja / zh-TW 各少 2 个、在 de / ko / ru / tr 全部缺失。这些都需要独立核实并定级。

# 范围

用户选择：**全量审查**（Q1 = A），**只出报告、不修复**（Q2 = A）。

1. **终态审查**：对 `git diff v4.0.62^{}..19326c3ab` 中 src、src-tauri、tests、构建 / CI / 依赖配置、README 与 CHANGELOG 的每一处差异逐文件逐块归类：fork 有意改动 / 上游应改未改 / 冲突残留或重复实现 / 死代码或孤儿文件 / 可疑项；非「有意改动」的条目给出 `文件:行号` 证据。
2. **历史漂移审查**：对每一轮同步（以 fork 发布 tag 为锚点，覆盖 43 轮 Comet 同步与 Comet 之前的 5 个 fork 版本），用三方重合并（上一轮 fork 结果 + 上游旧 / 新 tag 的机械合并结果）与实际结果比对，偏差逐条归因为「fork 同期功能提交」「有记录的决策」或「未解释」；未解释偏差逐条复核是否造成 fork 功能或上游改动的静默丢失，并定位发生轮次。
3. **门禁复核**：在 `HEAD`（`19326c3ab`）上按分批低并发方式实际执行前端 typecheck / format:check / knip、分批 vitest，后端 cargo fmt --check / check --locked / clippy / test；如实记录命令、目录、状态与日志，并与历轮「全部通过」的声明对照。
4. **取证质量审查**：逐份核对 43 份 `verification.md` 与对应 brief / replay-map：验收是否独立、哪些检查只是复用自述、关键数字（patch-id 计数、locale 键数、差异面文件数、用例数）抽样重算、声明的「已知限制」是否被后续轮次处理；对保真脚本（`scripts/fidelity-*.py`）的核对逻辑做可靠性评估。
5. **专项核对**：八个 locale 的 fork 专属键覆盖与孤儿键；测试是否被跳过、弱化或过滤为 0 条却被记为通过；CI 工作流与 fork 约定（仅在 tunecc 仓库、tag 含 `-` 才发布）是否仍然成立；README 差异清单与实际功能是否一致。

## 目录结构

### 新建

- `docs/comet/changes/audit-upstream-sync-quality/report.md`：审查报告（覆盖清单、问题清单、证据、严重级别、修复建议与优先顺序）。
- `docs/comet/changes/audit-upstream-sync-quality/evidence/`：漂移比对与重算的原始数据、审计脚本（随 change 一并归档）。

### 明确不建

- 不新增或修改 `src/`、`src-tauri/`、`tests/` 下的实现与测试代码。
- 不新增 `scripts/fidelity-*.py` 之类的同步保真脚本。
- 不在 `docs/comet/specs/` 新增能力规格：本 change 是一次性审查，不改变任何能力的目标状态。

# 非目标

- 不修复发现的问题：问题只进入报告，修复由后续 change 按优先级处理。
- 不同步上游新版本（`v4.0.62` 之后 `upstream/main` 的 7 个未发布提交不纳入）。
- 不改写、不整理 git 历史（包括中间态带冲突标记的旧提交）；如需整理只在报告中建议。
- 不做发布打包（tauri build）、GUI 手动冒烟、真实安装升级验证。
- 不处理与上游同步无关的 fork 功能缺陷（除非由同步造成）。
- 不逐行审查 `docs/comet`、`docs/openspec` 下的归档文档（取证审查只读同步 change 的 brief / verification / replay-map）。

# 约束

- 调查只读：除本 change 目录下的报告与证据文件外，不改动仓库其他文件；不 push、不 tag、不 merge。
- 检查命令在主工作区（与 HEAD 同一提交，依赖已安装）分批低并发执行，不一次整跑全量单测；检查报告如实写「分批执行」。
- 派发子代理同时不超过 2 个。
- 每条问题必须有可复现的证据（提交号、`文件:行号` 或命令及输出）；没有证据的怀疑不写成结论，只能列为「未核实」。

# 决策

- D1 审查深度 = 全量：终态逐块审查 + 全部轮次漂移比对 + HEAD 门禁复核 + 43 份验收报告逐份核对 + 专项核对。
- D2 只出报告：本 change 不修改实现代码；问题按严重级别与修复优先顺序进入报告。
- D3 不拆分 Supervisor：三类审查（终态、历史、取证）汇出到同一份报告，且并行度受「最多 2 个子代理」约束，在单个 change 内用子代理分批并行调查；不为一次性审查创建多个子 change 与工作树。
- D4 审查锚点：历史漂移以现存 fork 发布 tag（`v*-N`）和上游 tag 为准；tag 若曾被移动，以现存指向为准并在报告中注明。

# Open questions

（无。）

# 验收示例

- A1: 报告的覆盖清单列出全部审查对象——43 个已归档上游同步 change（目录名、目标上游版本、同步前后 fork 提交）与 Comet 之前的 5 个 fork 版本——且每个对象都有审查结论（问题编号，或「未发现问题」）。
- A2: 终态差异面：`git diff v4.0.62^{}..19326c3ab` 中 src、src-tauri、tests、.github、package.json、pnpm-lock.yaml、knip.json、vite.config.ts、vitest.config.ts、vitest.workspace.ts、.gitignore、README.md、CHANGELOG.md 的每个文件都有归类结论（fork 有意改动 / 上游应改未改 / 冲突残留或重复实现 / 死代码或孤儿 / 可疑），每个非「有意改动」条目带 `文件:行号` 与说明；未逐行审查的部分写明排除理由。
- A3: 历史漂移：每个 fork 发布 tag 到下一个 tag 之间都完成比对，报告给出每轮的比对输入（同步前 fork 提交、上游旧 / 新 tag、同步后 fork 提交）、机械合并结果与实际结果的偏差数、逐条归因（fork 同期功能提交 / 有记录的决策 / 未解释）；未解释偏差逐条复核并写明是否造成静默丢失及定位轮次。
- A4: 门禁复核：在 `19326c3ab` 上实际执行并列出命令、目录、状态与日志引用——pnpm typecheck、pnpm format:check、pnpm knip、分批 vitest（批数、文件数、用例数、失败 / 跳过数）、cargo fmt --check、cargo check --locked、cargo clippy --locked -- -D warnings、cargo test；与历轮「全部通过」等声明不一致之处逐条列出。
- A5: 取证质量：43 份 `verification.md` 每份都有核对结论（验收独立性、复用自述的检查数、关键数字重算结果、声明的已知限制及后续处理情况）；发现的不实、夸大或弱化检查的条目逐条列出证据。
- A6: 专项核对：locale（八个 locale 的 fork 专属键覆盖、孤儿键、`FORK_REMOVED_LOCALE_KEYS` 实际情况）、测试跳过 / 弱化 / 过滤为 0 条的情况、CI 工作流的 fork 约定、README 差异清单与实际功能一致性、保真脚本可靠性——每项都有结论与证据。
- A7: 报告可用性与只读约束：所有问题统一编号，按严重级别（高 / 中 / 低）和类别分组，每条含证据、影响、修复建议，并给出修复优先顺序；除本 change 目录外仓库无文件改动，未执行 push / tag / merge。
