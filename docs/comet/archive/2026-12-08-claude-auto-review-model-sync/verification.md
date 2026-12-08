---
generated_from_state_version: 10
---

# 验证

## 当前结果

- 结果: **验收通过，需要你确认**
- 验证情况: **已完成检查，但需要你确认验证结果**
- 目标周期: 1
- 迭代: 2
- 验证器尝试次数: 1
- 完成时间: 2026-12-08T11:25:36.960Z
- 摘要: 独立只读复验修订版：前端一键设置优先级/空白/单次合并/失败不提示成功、快捷切换同契约、后端关键字段投影与切走清理、mapper 显式审查模型保留、镜像/格式。目标前端 6 文件 568 测试通过；全量前端套件排除环境阻塞的 ciWorkflow 后 383 suites / 5260 tests 通过；tsc 用同一 compilerOptions 排除该文件后通过（含 991 文件）；Rust live::floor 5、live::project::claude 20、proxy::model_mapper 10、聚合解析 1、cargo fmt 与 prettier 均通过。上轮 A10 blocked 的两个实现风险已修复并有测试覆盖：mapper 对审查模型≠ANTHROPIC_MODEL 的请求不再改写；一键设置失败不再显示成功。A1–A11 全部通过，verdict=pass；直连真实请求证据按 Q1=A 留待后续并记录为风险。

## 验收

| 编号 | 结果 | 来源 | 验收项 | 原因 |
| --- | --- | --- | --- | --- |
| A1 | passed | brief.md | 一键设置按 ANTHROPIC_MODEL → Sonnet → Opus → Fable → Haiku → Subagent 取第一个非空白模型值；全空白时按钮禁用且不写审查模型字段。 | ClaudeFormFields.tsx 的 quickSetModel 按 claudeModel(ANTHROPIC_MODEL)→Sonnet→Opus→Fable→Haiku→Subagent 调用 pickQuickSetModel，逐项 trim 取第一个非空白值；button disabled={!quickSetModel} 且 onClick 再判空。ClaudeFormFields.test.tsx『忽略空白值…』『所有模型值都是空白时一键设置禁用』与 useModelState pickQuickSetModel 单测通过。 |
| A2 | passed | brief.md | 点击一键设置后 env.CLAUDE_CODE_AUTO_MODE_MODEL 等于选中值 trim（保留供应商前缀、大小写与 [1M]）；原有角色模型与显示名写入行为不变。 | applyQuickSetModelToSettings 以 trim 后的 selected 写 SONNET/OPUS/FABLE/HAIKU/SUBAGENT、四个 *_MODEL_NAME（strip [1M] 后）与 CLAUDE_CODE_AUTO_MODE_MODEL，保留供应商前缀、大小写与 [1M]（测试以 shared-model[1M] 断言）；ANTHROPIC_MODEL 不写，旧 ANTHROPIC_SMALL_FAST_MODEL 删除，与旧按钮逐字段写入等价。 |
| A3 | passed | brief.md | 显式点击一键设置覆盖已有审查模型；仅打开表单、保存其他字段或只改一个角色时，不覆盖已有审查模型。 | 仅显式 handleQuickSetModels（一键设置）与应用模型时的 applyModelToSettings（快捷弹窗）写审查键；handleModelChange 从不触碰。useModelState.test.tsx『changing a single role does not touch an existing review model』保留 existing-review；全仓 grep 无非测试的其他写入点，打开表单/保存其他字段不改写该键。 |
| A4 | passed | brief.md | 一键设置基于最新 JSON 合并并尽量只产生一次配置更新；JSON 编辑器刚写入的其他 env 键与未知键全部保留。 | handleQuickSetModels 用 getSettingsConfig() 读表单最新 JSON，深拷贝合并后只调用一次 onConfigChange；测试注入 JUST_WRITTEN_BY_JSON_EDITOR 断言保留且 onConfigChange 恰好一次；未知 env 键、permissions/hooks/mcpServers 与输入对象不变由测试锁定。 |
| A5 | passed | brief.md | 快捷切换应用模型时同步写 env.CLAUDE_CODE_AUTO_MODE_MODEL（与主模型规范化值一致，含 [1M] 语义）；仅翻转 1M 时不改审查模型；非 claude app 不受影响。 | applyModelToSettings 的 claude 分支写 env.CLAUDE_CODE_AUTO_MODE_MODEL=marked（与角色模型同 [1M] 语义），其他 app 分支不写；仅翻转 1M 走 setClaudeOneMInSettings，其字段表不含该键。测试断言 withOneM→MODEL[1m]、plain→MODEL、仅翻 1M 时 model-a 不变、gemini 无该键，均通过。 |
| A6 | passed | brief.md | 后端把 CLAUDE_CODE_AUTO_MODE_MODEL 登记为关键字段：ClaudeProjection::of 投影、切换写入、切走清除；A 有 B 无时 B 的 live 文件不残留 A 的值（运行中进程要求新会话）。 | CLAUDE_FLOOR_ENV_KEYS 已登记该键；live::project::claude 测试断言 ClaudeProjection::of 投影出值、不在 exclusive、project(live,prev,target 无该键) 时切走清除、CLAUDE_HOT_UNSET_ENV 不含它；20 项通过。未宣称热撤销，注释与 brief 一致要求新会话。 |
| A7 | passed | brief.md | tests/config/claudeKeyFields.json 与 floor 定义一致；preset 扫描测试与 floor 一致性测试通过。 | tests/config/claudeKeyFields.json 的 envKeys 已镜像新增键；cargo live::floor 的 frontend_mirror_matches_the_claude_definitions 通过；preset 扫描（claudePresetKeyFields.test.ts，432 用例）与 localeParity 均通过。 |
| A8 | passed | brief.md | 权限模式（含 bypassPermissions）、hooks、ask/deny、MCP、凭据、地址逐项不变；两个入口不改写 CLAUDE_CODE_AUTO_MODE_SERVER（缺省/0/1/自定义值保留）。 | 两条写入路径都不写 CLAUDE_CODE_AUTO_MODE_SERVER（全仓 grep 仅既有 preset/overlay 常量）；测试断言 applyModelToSettings 与 applyQuickSetModelToSettings 均保留 SERVER='1'，并逐项保留 permissions.defaultMode=bypassPermissions、ask/deny、hooks、mcpServers；claudeEditorOverlay.ts 无改动，凭据/地址/MCP 代码未触碰。 |
| A9 | passed | brief.md | 保存失败不显示成功并沿用现有回滚；成功文案为「已同步模型设置，包含自动审查模型」，不出现「已开启安全审查」。 | ClaudeFormFields 仅当 onQuickSetModels 返回值不为 false 时才 toast.success；handleQuickSetModels 在空值/JSON 解析失败时返回 false 并只记录 console.error；新增 hook 测试（blank→false、{not-json}→false 且 onConfigChange 未调用）与组件测试（回调返回 false 时 toast.success 未调用）通过。成功文案仍为『已同步模型设置，包含自动审查模型』，快捷弹窗失败走 toast.error，无『已开启安全审查』。 |
| A10 | passed | brief.md | 直连、代理接管、聚合模式的请求级测试证明分类器模型最终值正确，既有 ModelMapping::map_model 不错误改写审查模型（仅复现后才加映射）。 | 代理接管：ModelMapping 新增强制保留 CLAUDE_CODE_AUTO_MODE_MODEL；map_model 在请求模型与配置审查模型相等（仅允许 [1m] 差异）时原样返回，不再回退档位/default_model；新增 explicit_auto_mode_review_model_is_never_rewritten 覆盖审查模型≠ANTHROPIC_MODEL 与 [1M] 差异，并断言其他模型仍走默认映射，10 项 mapper 测试通过。聚合：stack 测试断言普通审查模型名解析为 Resolved::Plain 后交给同一代理映射，1 项通过。直连：本仓库无请求拦截代码路径，分类器请求由 Claude Code 直接发出；按 Q1=A 本轮以配置写入/投影（live projection 测试）作为直连侧在库内可得的证据，真实请求证据留待后续独立授权会话并列入 risks。 |
| A11 | passed | brief.md | 不新增版本检测 UI；Claude Code 低于 2.1.302 时配置照常保留，界面不声称「审查已生效」。 | diff 未新增版本检测 UI 或版本分支（仅 useModelState 注释提到 2.1.302+）；成功文案只陈述配置同步，未出现『审查已生效』；配置写入不依赖本机版本，低版本场景配置照常保留。 |

## 检查

| Agent 报告的检查 | 结果 | 执行与证据 |
| --- | --- | --- |
| Frontend targeted unit tests (model state / form / overlay / presets / locale parity) | passed | vitest run 6 files：568 tests passed（含新增的写入失败不提示成功、解析失败返回 false 用例）。Verifier 独立重跑。 |
| Full frontend unit suite (excluding environment-blocked ciWorkflow test) | passed | vitest run --exclude 'tests/config/ciWorkflow.test.ts'：383 suites passed / 5260 tests passed。该排除项仅因共享 node_modules 缺 picomatch，与本改动无关；未排除时唯一失败即此环境缺口。 |
| TypeScript typecheck (excluding environment-blocked ciWorkflow test) | passed | 以 /tmp/verify-tsc/tsconfig.json 复用项目 compilerOptions/baseUrl/paths、排除 tests/config/ciWorkflow.test.ts 后 tsc --noEmit：exit 0，--listFilesOnly 确认包含 991 个项目文件及全部改动文件；未排除时唯一错误为同一 picomatch 环境缺口。 |
| Rust live::floor tests | passed | cargo test live::floor：5 passed，含 frontend_mirror_matches_the_claude_definitions。Verifier 独立重跑。 |
| Rust live::project::claude tests | passed | cargo test live::project::claude：20 passed，含 auto_mode_classifier_model_is_a_key_field_and_clears_on_switch。Verifier 独立重跑。 |
| Rust proxy::model_mapper tests | passed | cargo test proxy::model_mapper：10 passed，含 auto_mode_review_model_survives_model_mapping 与新增 explicit_auto_mode_review_model_is_never_rewritten（审查模型≠ANTHROPIC_MODEL 时原样保留，[1M] 允许差异；其他模型仍回退默认映射）。Verifier 独立重跑。 |
| Rust aggregate stack resolution test | passed | ids_resolve_to_the_member_and_never_fall_back_to_the_route：1 passed；普通审查模型名保持 Resolved::Plain。Verifier 独立重跑。 |
| Rust formatting | passed | cd src-tauri && cargo fmt --check：通过。Verifier 独立重跑。 |
| Prettier formatting | passed | prettier --check 全部改动前端文件：通过。Verifier 独立重跑。 |

### Builder 报告的证据

以下为 Builder 报告，不等同于 Runtime 检查凭据或独立验收结果。

- Frontend targeted unit tests (model state / form / overlay / presets / locale parity): passed — vitest run 6 files：568 tests passed（含新增的写入失败不提示成功、解析失败返回 false 用例）。
- Full frontend unit suite: failed — vitest run：383 suites passed / 1 failed，5260 tests passed。唯一失败 tests/config/ciWorkflow.test.ts 无法解析 picomatch（共享 node_modules 缺 devDependency），主仓库改动前同样失败。
- TypeScript typecheck: failed — tsc --noEmit：唯一错误 tests/config/ciWorkflow.test.ts 缺 picomatch 类型声明；改动文件无类型错误。
- Rust live::floor tests: passed — 5 passed，含 frontend_mirror_matches_the_claude_definitions。
- Rust live::project::claude tests: passed — 20 passed，含 auto_mode_classifier_model_is_a_key_field_and_clears_on_switch。
- Rust proxy::model_mapper tests: passed — 10 passed，含 auto_mode_review_model_survives_model_mapping 与新增 explicit_auto_mode_review_model_is_never_rewritten（审查模型≠ANTHROPIC_MODEL 时不被改写，其他模型仍走默认映射）。
- Rust aggregate stack resolution test: passed — ids_resolve_to_the_member_and_never_fall_back_to_the_route：1 passed；普通审查模型名保持 Resolved::Plain。
- Rust formatting: passed — cargo fmt --check：通过。
- Prettier formatting: passed — prettier --check 全部改动前端文件：通过。
- 已知限制: 按 Q1=A，本轮不执行真实 auto 审查验证（无临时 Claude 会话、无真实 classifier_request_started/网关转发证据），不宣称审查已生效。
- 已知限制: 直连模式没有请求拦截代码路径，分类器请求由 Claude Code 直接发出；A10 的直连证据仍是配置投影/写入级，真实请求验证留待后续独立授权会话。代理接管与聚合模式已有请求级测试。
- 已知限制: CLAUDE_CODE_AUTO_MODE_MODEL 未登记 CLAUDE_HOT_UNSET_ENV：切换供应商后文件层清理，运行中进程需新会话验证。
- 已知限制: typecheck 与完整前端套件的失败仅来自共享 node_modules 缺失 picomatch/@types/picomatch；主仓库改动前可复现，与本次实现无关。

## 阻塞项

- **user**: Verification passed; user acceptance is required before Archive. — next: `await-user`

## 风险与跳过的工作

- A10 直连模式无请求拦截路径；真实分类器请求/转发级证据仍按 Q1=A 留待后续独立授权会话，本轮直连侧证据为配置写入与 live 投影测试。
- 直接运行 tsc --noEmit 与完整 vitest 时，唯一失败/错误均来自 tests/config/ciWorkflow.test.ts 无法解析 picomatch（共享 node_modules 缺 picomatch/@types/picomatch，worktree 未改 package.json/tsconfig/该测试）；排除该环境阻塞文件后 tsc 与全量前端套件均通过。
- CLAUDE_CODE_AUTO_MODE_MODEL 未登记 CLAUDE_HOT_UNSET_ENV；切换供应商后文件层清理，运行中进程需新会话验证（与 brief 一致）。
- 新 mapper 规则会原样保留显式审查模型，即使该值本身是网关路由别名；这是 spec 要求的模型 ID 语义，上游兼容性未在本轮实测。
- 新成功文案仅加入 en/zh，其他 locale 回退到 defaultValue 中文；brief 范围内允许，属于轻微本地化缺口。

## 之前的迭代

| 目标周期 | 迭代 | 尝试 | 结果 | 未解决项 | 摘要 | 完成时间 |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 1 | 1 | blocked | A10 | 独立只读验收了工作区实现：前端一键设置（优先级/空白/单次合并/审查键/文案）、快捷切换（applyModelToSettings、仅 1M、非 claude）、后端关键字段登记/投影/切走清理、镜像与格式化。目标前端 6 文件 566 测试、Rust live::floor 5、live::project::claude 20、proxy::model_mapper 9、聚合解析 1、cargo fmt 与 prettier 均通过；完整 vitest 唯一失败与 tsc 唯一错误均来自共享 node_modules 缺 picomatch，与本次改动无关。A1–A9、A11 通过；A10 因直连模式无请求拦截代码路径、无直连请求级证据（Q1=A 留待后续真实会话），且 mapper 测试仅覆盖审查模型与主模型同值的情形，判定 blocked，故整体 verdict=blocked。 | 2026-12-08T11:12:43.585Z |
| 1 | 1 | 1 | recovery | — | The user chose to revise the implementation after Verify stopped. | 2026-12-08T11:13:35.989Z |
| 1 | 2 | 1 | pass | — | 独立只读复验修订版：前端一键设置优先级/空白/单次合并/失败不提示成功、快捷切换同契约、后端关键字段投影与切走清理、mapper 显式审查模型保留、镜像/格式。目标前端 6 文件 568 测试通过；全量前端套件排除环境阻塞的 ciWorkflow 后 383 suites / 5260 tests 通过；tsc 用同一 compilerOptions 排除该文件后通过（含 991 文件）；Rust live::floor 5、live::project::claude 20、proxy::model_mapper 10、聚合解析 1、cargo fmt 与 prettier 均通过。上轮 A10 blocked 的两个实现风险已修复并有测试覆盖：mapper 对审查模型≠ANTHROPIC_MODEL 的请求不再改写；一键设置失败不再显示成功。A1–A11 全部通过，verdict=pass；直连真实请求证据按 Q1=A 留待后续并记录为风险。 | 2026-12-08T11:25:36.960Z |



## 结论

独立只读复验修订版：前端一键设置优先级/空白/单次合并/失败不提示成功、快捷切换同契约、后端关键字段投影与切走清理、mapper 显式审查模型保留、镜像/格式。目标前端 6 文件 568 测试通过；全量前端套件排除环境阻塞的 ciWorkflow 后 383 suites / 5260 tests 通过；tsc 用同一 compilerOptions 排除该文件后通过（含 991 文件）；Rust live::floor 5、live::project::claude 20、proxy::model_mapper 10、聚合解析 1、cargo fmt 与 prettier 均通过。上轮 A10 blocked 的两个实现风险已修复并有测试覆盖：mapper 对审查模型≠ANTHROPIC_MODEL 的请求不再改写；一键设置失败不再显示成功。A1–A11 全部通过，verdict=pass；直连真实请求证据按 Q1=A 留待后续并记录为风险。
