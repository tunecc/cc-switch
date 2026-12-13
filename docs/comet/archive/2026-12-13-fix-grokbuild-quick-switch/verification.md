---
generated_from_state_version: 8
---

# 验证

## 当前结果

- 结果: **已归档**
- 验证情况: **已在实现会话中完成验收**
- 目标周期: 1
- 迭代: 1
- 验证器尝试次数: 1
- 完成时间: 2026-12-13T06:07:56.512Z
- 摘要: 候选 bf6136402 满足 A1–A10。验收在已提交的候选上重跑了全部测试与静态检查（定向 81、全量 5540、typecheck、format:check、knip 均通过），并新增两项独立证据：用另一个 TOML 解析器（tomllib）按规格核对 223 条断言全部通过；用候选提交里的真实后端校验器源码（只读方式编译）核对 18 份写回样本，15 接受、3 按预期拒绝、0 不符，对照样本复现了原始故障。未发现需要修改实现的问题，验收过程没有改动工作树。

## 验收

| 编号 | 结果 | 来源 | 验收项 | 原因 |
| --- | --- | --- | --- | --- |
| A1 | passed | brief.md | 徽章读取：Grok Build 供应商的 config 为合法 TOML 且 `[models] default` 指向存在的表时，`getCurrentModel("grokbuild")` 返回该表的 `model`（去首尾空白）；该值为空或不是字符串时回退为别名。徽章 label 为该值，别名与它不同时 title 为「别名 → 模型」，否则为模型本身。 | 候选上定向用例通过：providerModelUtils.test.ts「reads the grokbuild model from the table selected by [models] default」；grokBuildModelConfig.test.ts「reads the real model of the table selected by [models] default」「keeps the profile when it differs from the real model」「falls back to the profile when the table has no usable model」；徽章用例显示 grok-4.7，别名为 fast 时 title 为「fast → grok-4.7」。tomllib 独立核对 17 组样本的读取结果与所选模型一致。 |
| A2 | passed | brief.md | 不编造、不读顶层：config 缺失或为空白、不可解析、没有 `[models] default`、所指表不存在，或只有顶层 `model = "…"` 时，读取结果为空字符串，徽章提取结果为 `null`。 | 「returns empty for grokbuild config without a selectable model table」「returns null when no model table is selectable」覆盖缺失、非字符串、空白、不可解析、无 default、default 悬空、只有顶层 model 的旧载体；徽章用例「renders a placeholder for grokbuild providers without a selectable model」说明徽章提取为 null。独立核对 reads：空白、不可解析、无 default、default 悬空、default 非字符串、旧载体、非字符串 7 种输入全部 null。 |
| A3 | passed | brief.md | 已有同模型的表：应用模型 M 时，若存在 `model` 为 M 的表，只把 `[models] default` 改为该表的键，所有表的内容与 `[models]` 下的其他键保持不变；有多张候选时优先当前所选表，否则取文档顺序的第一张。 | 「only switches default when a table already has the model」「prefers the currently selected table among several with the same model」通过。tomllib 核对 v2（多张同模型表时 default 仍为 a）、v3（当前表不在候选中时取文档顺序第一张 a）、v6（切回已有模型复用原表）、v13（default 悬空而已有同模型表时只改 default）：输入里的表逐一相等、[models] 其他键不变；后端校验器接受这 4 份输出。 |
| A4 | passed | brief.md | 新建表：若没有 `model` 为 M 的表，则新建一张，键为 M（已被占用时依次用 `M-2`、`M-3`…）。模板为当前 `default` 所指的表，没有则取文档顺序的第一张，再没有则为空表；复制模板的全部字段后把 `model` 设为 M，并让 `default` 指向新表。其他表、`[models]` 下的其他键（如 `web_search`）和根下的其他键（如 `mcp_servers`）原样保留。 | 「creates a new table from the current table and keeps everything else」「copies the template's credential kind as it is」「uses a numeric suffix when the table key is taken」「creates a bare table when there is no table to copy from」通过。tomllib 核对 13 组新建表样本：恰好新增一张且 default 指向它、字段集合 = 模板字段 + model/name、其余值相等、键为模型名或最小空闲后缀（m-3）、web_search / custom_key / mcp_servers / model_providers 保留；其中 11 份输出被后端校验器接受，另 2 份的模板本身缺字段或是空模板（见 A8）。 |
| A5 | passed | brief.md | 新建表的 `name`：模板的 `name` 为空、等于模板的旧 `model` 或等于模板的键名时写为 M，其余情况保留用户自定义的名称。 | 「lets the new table name follow the model or keep a custom name」通过。tomllib 核对 v9a–e：模板 name 为旧模型、键名、空白、缺失时写为 m，自定义名「我的中转」保留；v1 与 v10 的自定义名 Relay、M 保留；这 5 份输出后端校验器均接受。 |
| A6 | passed | brief.md | 合法且不可变：写回结果不含顶层 `model` 键，能被 smol-toml 解析，`getCurrentModel` 读回 M；入参 `settingsConfig` 不被修改。`config` 不是字符串、为空白或不可解析时，返回内容相同的深拷贝。 | 「writes valid TOML without a top-level model scalar and round-trips」（含带空格、引号、斜杠、__proto__ 的模型名）与「returns the input unchanged when it cannot be applied」通过；applyModelToSettings (grokbuild) 分组的「keeps other settingsConfig keys alongside config」（断言 next.config 是新字符串、入参 config 仍是原字符串）与「returns the config unchanged when it is missing, blank or unparsable」（缺失、空白、不可解析时 toEqual 内容相同的拷贝）通过；代码走查：函数先 deepClone 入参，grokbuild 分支只给拷贝的 config 赋新字符串。tomllib 解析全部 17 组输出成功、顶层 model 均为表、读回值等于所选模型；17 组输出也都被后端的 toml 解析器解析成功（其中 2 份因字段缺失被拒，不是语法问题）。 |
| A7 | passed | brief.md | 官方卡与入口：`category` 为 `official` 的 Grok Build 卡片不渲染模型徽章、占位按钮，也不挂载快捷切换弹窗；非官方的 Grok Build 卡片照常显示徽章或占位并能打开弹窗；claude / codex / gemini 的入口行为不变（现有用例继续通过）。 | 「excludes only the official Grok Build card」「follows MODEL_CAPABLE_APPS for non-official providers」通过；徽章用例「renders no badge, placeholder or dialog for the official grokbuild card」覆盖 config 带模型表与 config 为空两种官方卡；非官方卡「shows the grokbuild model from the selected table and opens the dialog」「renders a placeholder for grokbuild providers without a selectable model」通过；同文件既有 10 个用例（claude / codex / gemini / openclaw）与前端全量 5540 个用例通过；代码走查确认入口与弹窗挂载用同一个守卫。 |
| A8 | passed | brief.md | 后端接受写回结果：对字段齐全的真实 Grok Build 配置应用新模型后，结果通过后端保存时的校验规则（`grok_config::validate_config_toml`：合法 TOML，`[models] default` 指向存在的表，表含 `model` / `base_url` / `name` / `api_backend` / `context_window` 以及 `api_key` 或 `env_key` 之一）。证据为以后端校验函数实测前端写回结果，加上前端用例。弹窗的「当前模型」显示与「拉取模型」沿用现有逻辑。 | 真实后端校验器（候选提交的 grok_config.rs，按 #[path] 引入 /tmp 临时 crate，源码未改）核对候选模块的 18 份输出：15 接受、3 按预期拒绝、0 不符（日志 /tmp/ccs-v453-tools/verify/backend.log）。接受的 15 份覆盖 api_key 与 env_key 两种凭据、只切 default 与新建表两类路径、键冲突后缀、无 default、default 悬空；对照样本（修复前写法）被拒，报错与原始故障一致（TOML parse error … dotted key `model` attempted to extend non-table type）。前端用例「keeps every field the backend requires」通过；代码走查确认弹窗读 getCurrentModel、「拉取模型」走 providerCredentials → parseGrokBuildConfig，均为现有逻辑。 |
| A9 | passed | brief.md | 检查通过：改动的 vitest 用例与前端全量 vitest、`pnpm typecheck`、`pnpm format:check`、`pnpm knip` 全部通过。 | 候选提交上重跑全部通过：定向 3 files / 81 tests、全量 398 files / 5540 tests、pnpm typecheck、pnpm format:check、pnpm knip，退出码均为 0。日志在 /tmp/ccs-v453-tools/verify/。 |
| A10 | passed | brief.md | 文档与规格：README 第 5 节写明 Grok Build 的读写口径，第 20 节与 HOW_TO §4.25 的「已知差异（未处理）」改为已修复；能力规格更新为本 change 的完整目标规格。 | README §5 L63–64 写明 Grok Build 的读写口径，§20 L212 与 HOW_TO §4.25 L660 改为「已修复」（「已知差异（未处理）」剩余 0 处），HOW_TO §3 L149–150 登记两个模块；能力规格 specs/provider-model-quick-view-switch/spec.md 随提交更新为完整目标规格（含 Requirement「Grok Build 按原生配置格式读写」及 6 个场景）。 |

## 检查

| Agent 报告的检查 | 结果 | 执行与证据 | 验收项 | 执行原因 |
| --- | --- | --- | --- | --- |
| 验收：候选确认（提交与工作树一致） | passed | HEAD bf6136402（父提交 76714d2fd = main）；git status 只有 Runtime 管理的 comet-state.yaml 有改动；git diff --quiet HEAD -- src/utils/grokBuildModelConfig.ts src/utils/providerModelUtils.ts src/components/providers/ProviderCard.tsx src-tauri → 一致。即下列检查都落在候选提交的内容上，验收过程未改动工作树。 | A1, A2, A3, A4, A5, A6, A7, A8, A9, A10 | 新增：验收开始时先确认被验收对象。 |
| 验收重跑：vitest 改动相关三份测试 | passed | 候选提交上 pnpm exec vitest run src/utils/grokBuildModelConfig.test.ts src/utils/providerModelUtils.test.ts tests/components/ProviderCard.modelBadge.test.tsx → 3 files / 81 tests passed（15 + 52 + 14）。日志 /tmp/ccs-v453-tools/verify/vitest-targeted.log | A1, A2, A3, A4, A5, A6, A7, A9 | 重跑：Build 的定向日志（13:47:53）早于最后一次格式化（13:48:21），在已提交内容上重新执行。 |
| 验收重跑：前端全量 vitest | passed | 候选提交上 pnpm run test:unit → 398 files / 5540 tests passed，Duration 88.89s，Start at 13:58:31。日志 /tmp/ccs-v453-tools/verify/vitest-full.log | A7, A9 | 重跑：在已提交的候选上独立确认，不沿用 Builder 结论。 |
| 验收重跑：pnpm typecheck / format:check / knip | passed | 三者退出码均 0（tsc --noEmit 无报错；All matched files use Prettier code style!；knip 无报告）。日志 /tmp/ccs-v453-tools/verify/typecheck.log、format.log、knip.log | A9 | 重跑：在已提交的候选上独立确认。 |
| 新增：独立解析器（Python tomllib）按规格核对写回样本 | passed | 用 node --experimental-strip-types 按绝对路径导入候选提交里的 grokBuildModelConfig.ts（不写项目文件），生成 17 组输入/输出样本与读取、原样返回清单；python3 -I 用 tomllib 逐条断言 → 223 PASS / 0 FAIL。覆盖：已有同模型表只切 default（优先当前表，否则文档顺序第一张）；新建表恰好一张、字段集合 = 模板字段 + model/name、其余值不变（含未知键 custom_key 与 env_key 模板）；键冲突取最小空闲后缀（m-3）；name 五种情形；其他表、[models] 其他键（web_search）、根下其他键（mcp_servers、model_providers）保留；无 default 或 default 悬空时读取不编造；输出无顶层 model 标量；空白、不可解析、空模型名原样返回。日志 /tmp/ccs-v453-tools/verify/crosscheck.log，脚本 gen_samples2.mjs / crosscheck.py 同目录 | A1, A2, A3, A4, A5, A6 | 新增：用与实现（smol-toml）不同的解析器确认写回结果，并补足前端用例没有直接断言的组合（多张同模型表、无 default、default 悬空、带引号键、真键冲突）。 |
| 新增：真实后端校验器 validate_config_toml 核对候选写回结果（不改工作树） | passed | 在 /tmp 的临时 crate 里用 #[path] 引入候选提交的 src-tauri/src/grok_config.rs 原文件（只为它依赖的 get_home_dir、get_override_dir、AppError 提供桩，校验逻辑未改），cargo build --release --offline 成功后对 18 份样本运行 → 15 接受、3 按预期拒绝、0 不符。接受：字段齐全模板下的 15 份（含真键冲突 m-3、env_key 模板、带引号键、保留 mcp_servers、无 default、default 悬空、name 五种情形）。拒绝：模板本身缺字段 → 「Grok Build 配置缺少有效的 api_backend 字段」；旧 Codex 风格载体 → 「Grok Build 配置缺少有效的 base_url 字段」；对照（修复前写法的输出）→ 「Grok Build config.toml 格式错误: TOML parse error at line 5, column 1 … dotted key `model` attempted to extend non-table type (string)」。验收后 git status 无新增改动。日志 /tmp/ccs-v453-tools/verify/backend.log | A8, A4, A5, A6 | 新增：Build 的后端实测靠临时改 Rust 文件再还原，且其中「键冲突」样本实际没走到后缀分支；这里改为只读方式，并对已提交模块的输出重新实测。 |
| 新增：代码走查（读写入口与调用链） | passed | 阅读候选 diff：ProviderCard.tsx 用 supportsModelQuickSwitch(appId, provider) 同时守卫徽章/占位按钮（L658）与 ModelQuickSwitchDialog 挂载（L995）；providerModelUtils.ts 的 getCurrentModel、extractModelBadgeForProvider、applyModelToSettings 中 grokbuild 分支改走 readGrokBuildModel / applyGrokBuildModel，codex 与 gemini 分支逻辑未变；ModelQuickSwitchDialog.tsx L96–97 读 getCurrentModel、L161 写 applyModelToSettings，「拉取模型」经 providerCredentials.ts L59 → parseGrokBuildConfig（上游文件未改）。 | A7, A8, A1, A6 | 新增：确认前端用例之外的实际调用链与规格一致。 |
| 验收复核：上游文件与 Rust 后端未改动 | passed | git diff --quiet HEAD~1 HEAD -- src/utils/grokBuildConfig.ts src-tauri package.json pnpm-lock.yaml src/locales src/lib/api.ts src/components/providers/ModelQuickSwitch → 无差异；候选共改动 11 个文件（+1356 / −40）。 | A7, A8, A9 | 复核：在已提交的候选上确认改动范围。 |
| 验收复核：文档与规格在提交内 | passed | README §5 L63–64（读写口径与 fork 专属模块）、§20 L212（改为已修复并指向第 5 节）；HOW_TO §3 L149（providerModelUtils 行追加说明）与 L150（grokBuildModelConfig 新行）、§4.25 L660（已知差异（已修复））；README 与 HOW_TO 中「已知差异（未处理）」剩余 0 处；specs/provider-model-quick-view-switch/spec.md 在提交内，含 Requirement「Grok Build 按原生配置格式读写」及 6 个场景；brief 记录 Open questions：无待决问题。 | A10 | 复核：确认文档与规格改动已随候选提交。 |
| 沿用 Build：基线反向验证（新测试能抓住原缺陷） | passed | Builder 在 Build 阶段 stash 掉实现后跑同一批测试 → 11 failed / 55 passed，恢复后 81 passed；日志 /tmp/ccs-v453-tools/fix-vitest-red.log。验收阶段未重做，只确认日志存在且当前 81 passed。 | A1, A2, A3, A4, A5, A6, A7 | 沿用：该检查需要临时改动工作树，与只读验收冲突；日志仍在，候选自那以后只有格式化改动。 |

### Builder 报告的证据

以下为 Builder 报告，不等同于 Runtime 检查凭据或独立验收结果。

- vitest：改动相关三份测试: passed — cwd=.worktrees/fix-grokbuild-quick-switch；pnpm exec vitest run src/utils/grokBuildModelConfig.test.ts src/utils/providerModelUtils.test.ts tests/components/ProviderCard.modelBadge.test.tsx → 3 files / 81 tests passed；日志 /tmp/ccs-v453-tools/fix-vitest-targeted.log
- vitest：基线反向验证（新测试能抓住原缺陷）: passed — 临时 git stash 掉 providerModelUtils.ts 与 ProviderCard.tsx 的实现后跑同样两份测试 → 11 failed / 55 passed（失败项全部是 grokbuild 新用例），stash pop 恢复后 81 passed；日志 /tmp/ccs-v453-tools/fix-vitest-red.log
- vitest：前端全量: passed — pnpm exec vitest run --maxWorkers=2 --minWorkers=1 → 398 files / 5540 tests passed，Duration 260.52s（基线 397 / 5511）；日志 /tmp/ccs-v453-tools/fix-vitest-full.log
- pnpm typecheck: passed — tsc --noEmit 退出码 0；日志 /tmp/ccs-v453-tools/fix-typecheck.log
- pnpm format:check: passed — 先对 6 个改动文件 prettier --write，再 prettier --check 全量通过；日志 /tmp/ccs-v453-tools/fix-format.log
- pnpm knip: passed — 退出码 0，无未使用导出；日志 /tmp/ccs-v453-tools/fix-knip.log
- cargo test（临时测试，不入库）：后端 validate_config_toml 校验前端写回样本: passed — cwd=src-tauri；用真实 applyGrokBuildModel / applyModelToSettings / 旧路径 setCodexModelName 生成 9 个样本写入 /tmp/ccs-v453-tools/grok-samples，临时在 grok_config.rs tests 模块加一个用例调用 validate_config_toml；cargo test --locked --lib grok_config::tests::scratch_frontend_quick_switch -- --nocapture → 1 passed：7 个新写法样本 ACCEPTED，90-reject-bare-table 报「缺少有效的 base_url 字段」，91-reject-legacy-top-level-model（旧写法）报「config.toml 格式错误: TOML parse error at line 5, column 1」；跑完后 git checkout 还原 grok_config.rs，src-tauri 无差异；日志 /tmp/ccs-v453-tools/fix-cargo-scratch.log
- git diff：上游文件与 Rust 后端未改动: passed — git diff --quiet HEAD~1 HEAD -- src/utils/grokBuildConfig.ts src-tauri → 无差异；Cargo.lock 与 pnpm-lock.yaml 未变
- 已知限制: 弹窗的成功提示对 codex / gemini / grokbuild 也显示「包含自动审查模型」，属既有文案问题，本次按非目标未改。
- 已知限制: 写回采用「解析 → 修改 → 重新序列化」（与上游表单同用 smol-toml 的 stringify）。自定义供应商的 config 由表单生成、没有手写注释；若有人手工写入注释，应用模型后注释会丢失。
- 已知限制: 没有在真实 Grok CLI 里验证它读取 [models] default 的行为；依据是上游表单、后端校验与 live 写入代码。
- 已知限制: fork v3.20 时代以 Codex 风格载体保存的 Grok 供应商读不到模型，只显示占位入口；这类条目后端本来就会拒绝，需要在编辑表单里重新保存。
- 已知限制: 本次没有 Rust 改动，未跑 Rust 全量测试，只跑了上面那一次后端校验实测。

## 阻塞项

_无。_

## 风险与跳过的工作

- 模板表本身缺后端必填字段时（只可能来自绕过强校验写入的配置，例如导入的语法合法但结构不完整的 live 配置），新表照抄后同样缺字段，保存时被后端以明确错误拒绝（实测：「Grok Build 配置缺少有效的 api_backend 字段」）。不会静默写坏，但这种配置下快捷切换不可用，需先在表单里重新保存。这是规格「复制模板的全部字段」的既定范围，没有扩展为自动补字段。
- 旧版 Codex 风格的 Grok 供应商（只有顶层 model）：读取为空、显示占位；应用后写成只有 model 与 name 的裸表，后端会拒绝（实测：「缺少有效的 base_url 字段」）。与修复前（写出非法 TOML 被拒）相比错误更明确，但同样需要先在表单里重新保存。
- 解析后再序列化会丢失 config 里的手写注释，并可能调整顶层键顺序（标量在前、表在后）；供应商 config 由表单生成，注释本就不保留。
- 没有用真实的 Grok CLI 读取写回后的 config.toml；依据是结构对齐上游表单（grokBuildConfig.ts）与后端校验。
- 应用成功后的提示文案对非 claude 应用仍是「包含自动审查模型」，属于既有问题，不在本次范围。
- Rust 全量测试未运行（本次没有 Rust 改动）；只以临时 crate 编译并运行了候选的 grok_config.rs 校验函数。
- 通用的「never mutates the input settingsConfig (deep immutability)」边界用例原本只覆盖 claude / gemini / codex，本次没有把 grokbuild 加进去（既有覆盖缺口，不影响 A6 的结论）；grokbuild 的入参不被修改由它自己分组的两个用例和代码结构（先深拷贝、只写拷贝的 config）保证，可在后续顺手补上。
- 验收由与 Builder 相同的会话完成，没有独立审查者；所有证据都是验收阶段重新执行或新增的只读检查。

## 之前的迭代

| 目标周期 | 迭代 | 尝试 | 结果 | 未解决项 | 摘要 | 完成时间 |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 1 | 1 | pass | — | 候选 bf6136402 满足 A1–A10。验收在已提交的候选上重跑了全部测试与静态检查（定向 81、全量 5540、typecheck、format:check、knip 均通过），并新增两项独立证据：用另一个 TOML 解析器（tomllib）按规格核对 223 条断言全部通过；用候选提交里的真实后端校验器源码（只读方式编译）核对 18 份写回样本，15 接受、3 按预期拒绝、0 不符，对照样本复现了原始故障。未发现需要修改实现的问题，验收过程没有改动工作树。 | 2026-12-13T06:07:56.512Z |



## 结论

候选 bf6136402 满足 A1–A10。验收在已提交的候选上重跑了全部测试与静态检查（定向 81、全量 5540、typecheck、format:check、knip 均通过），并新增两项独立证据：用另一个 TOML 解析器（tomllib）按规格核对 223 条断言全部通过；用候选提交里的真实后端校验器源码（只读方式编译）核对 18 份写回样本，15 接受、3 按预期拒绝、0 不符，对照样本复现了原始故障。未发现需要修改实现的问题，验收过程没有改动工作树。
