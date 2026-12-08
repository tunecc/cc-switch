# 目标

在 Claude 供应商的两条模型同步入口（供应商编辑表单「一键设置」、主页模型快捷切换的「应用到所有角色」）中，除原有角色模型字段外，同步写入 `env.CLAUDE_CODE_AUTO_MODE_MODEL`；并把该字段登记为后端关键模型字段，使其参与 live 投影与供应商切换清理。该功能只准备 auto 模式所需的客户端分类器模型配置，不改变权限模式、hooks、ask/deny、MCP、凭据与地址。

# 范围

## 目录结构

### 修改

- `src/utils/providerModelUtils.ts` — `applyModelToSettings` 的 claude 分支同步写审查模型；新增「一键设置」单次合并写入函数（全部角色 + 显示名 + 审查模型 + 删除旧 `ANTHROPIC_SMALL_FAST_MODEL`），供表单按钮调用。
- `src/components/providers/forms/ClaudeFormFields.tsx` — 「一键设置」按非空白优先级选值并调用统一写入函数；成功文案更新；全空时禁用。
- `src/components/providers/forms/hooks/useModelState.ts` — `ClaudeModelEnvField` 增加 `CLAUDE_CODE_AUTO_MODE_MODEL`；写回逻辑支持该字段（不新增可见输入框）。
- `src/components/providers/ModelQuickSwitch/ModelQuickSwitchDialog.tsx` — 保存链路经 `applyModelToSettings` 即获得同契约；预计仅确认或调整文案。
- `src-tauri/src/live/floor.rs` — `CLAUDE_FLOOR_ENV_KEYS` 增加 `CLAUDE_CODE_AUTO_MODE_MODEL`。
- `src-tauri/src/live/project/claude.rs` — 投影/切换/墓碑约束测试补充新键（实现由 floor 登记生效）。
- `tests/config/claudeKeyFields.json` — `envKeys` 镜像同步。
- `src/utils/providerModelUtils.test.ts`、`tests/components/ClaudeFormFields.test.tsx`、`tests/hooks/useModelState.test.tsx`、`tests/utils/claudeEditorOverlay.test.ts` — 新增或更新用例。
- `src/i18n/locales/{en,zh}.json`（及需要时 ja/zh-TW）与 `src/config/forkOnlyLocaleKeys.ts` — 新增成功文案键并按 fork-only 键登记。

### 明确不建

- 不新增表单可见的审查模型输入框。
- 不预先新增 mapper 映射代码（仅在复现重映射错误后追加）。
- 不修改 `permissions.defaultMode`、hooks、ask/deny、MCP、凭据、地址。
- 不引入 CometixSpace / y-cruce 运行时分支，不使用 `CLAUDE_CLASSIFIER_MODEL`。
- 不修改项目文档（README、CHANGELOG、HOW_TO_REBASE_UPSTREAM），除非用户另行要求；变更记录由本 change 正式产物承载。

## Source coverage

覆盖边界：用户指定 `/Users/tune/Downloads/ccs/cc-switch-auto-review-model-adaptation.md` 整份文档（146 行）作为需求来源。背景、非目标与已废止内容只登记分类。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：目标（第 7 行） | complete | 两个入口在原有角色同步之外写 `env.CLAUDE_CODE_AUTO_MODE_MODEL`，使用同一契约 | specs/claude-auto-review-model-sync/spec.md「一键设置」「快捷切换」 | A1,A2,A5 | covered | 当前有效需求 |
| S2：边界（第 9 行） | complete | 保持权限模式；不把 bypassPermissions 改成 auto；不改 hooks、ask/deny、MCP、凭据、地址 | 同 Spec「保持权限与既有配置不变」 | A8 | covered | 当前有效需求 |
| S3：边界（第 11 行） | complete | 不安装运行时分支、不使用旧补丁变量、不伪装 Claude 模型名、不自动调用付费模型 | — | — | non-goal | 明确排除项与验证约束 |
| S4：已确认的官方能力（15–21 行） | complete | 2.1.302+ 支持该变量；SERVER=0 为客户端分类器；服务端审查可覆盖；第三方兼容不保证；ask/hook 仍生效 | 同 Spec「版本前提」「保持权限与既有配置不变」 | A8,A11 | covered | 能力事实与前置条件 |
| S5：当前代码依据（27–39 行） | complete | 入口、字段类型、applyModelToSettings、overlay、floor、projection、hot-unset、mapper；只改按钮不够 | 同 Spec「一键设置」「快捷切换」「持久化、投影与切换清理」「代理与聚合请求级验证」 | A1–A7,A10 | covered | 当前有效实现约束 |
| S6：配置契约「一键设置」1–8（45–52 行） | complete | 优先级、空白忽略、禁用、显式覆盖、单次合并、模型 ID、[1m] 复用、别名不宣称 | 同 Spec「一键设置」 | A1–A4,A10 | covered | 当前有效需求 |
| S7：示例配置片段（56–67 行） | complete | env 三键与 permissions 片段仅作设置示意，不覆盖完整配置 | 同 Spec「一键设置」「保持权限与既有配置不变」 | A2,A8 | covered | 契约示例 |
| S8：SERVER=0 说明（69 行） | complete | 缺省按供应商类型；已有 0/1/自定义值不被一键模型改写；不为模型相同关闭服务端审查 | 同 Spec「保持权限与既有配置不变」 | A8 | covered | 当前有效约束 |
| S9：持久化与供应商切换（73–78 行） | complete | 登记为关键模型字段；镜像同步；A/B 切换清理并要求新会话；直连/代理/聚合分别检查；mapper 复现后才修；保存失败与成功文案 | 同 Spec「持久化、投影与切换清理」「保存、失败与文案」「代理与聚合请求级验证」 | A6,A7,A9,A10 | covered | 当前有效需求 |
| S10：实施顺序（82–87 行） | complete | 同步上游后重新确认链路，再补失败用例、统一写入、后端登记、请求级测试 | — | — | background | 实施过程约定 |
| S11：验收矩阵（91–107 行） | complete | 15 行场景与预期 | 同 Spec 全部 Requirement | A1–A11 | covered | 验收场景来源 |
| S12：建议测试命令（112–116 行） | complete | pnpm test:unit / typecheck / cargo test live::floor / live::project::claude | — | — | background | 检查计划，按实际模块名执行 |
| S13：真实 auto 审查验证（122–132 行） | complete | 临时目录与凭据、版本门槛、只读请求、classifier_request_started、SERVER=0、失败保留 | — | — | non-goal | Q1=A：本轮不执行真实模型调用，留作后续独立授权步骤 |
| S14：回滚（136 行） | complete | 记录改动前旧值、沿用取消/保存回滚、只恢复本次字段、切换后恢复配置并开新会话 | 同 Spec「保存、失败与文案」 | A9 | covered | 实现与回滚约束 |
| S15：来源与证据边界（140–146 行） | complete | 外部来源与“第三方未实测”的边界 | — | — | background | 证据说明 |

# 非目标

- 不改 `permissions.defaultMode`（尤其不把 `bypassPermissions` 自动改成 `auto`），不改 hooks、ask/deny、MCP、凭据、地址。
- 不安装 CometixSpace / y-cruce 运行时分支，不使用旧 `CLAUDE_CLASSIFIER_MODEL`，不伪装 Claude 模型名绕过资格检查。
- 不自动调用付费模型做兼容测试。
- 不新增表单可见的审查模型输入框；只做同步写入。
- 不在没有复现重映射错误的情况下新增 mapper 映射或整套协议；验证已复现“审查模型与 `ANTHROPIC_MODEL` 不同时回退默认模型”，因此加入「显式审查模型原样保留」这一条必要规则，不扩展其他映射。
- 不修改项目文档（README、CHANGELOG、HOW_TO_REBASE_UPSTREAM）。
- 本轮不执行真实 auto 审查验证（Q1=A）：不启动临时 Claude 会话、不发起真实分类器请求、不自动调用付费模型；该验证留作后续独立授权步骤，本轮不宣称“审查已生效”。

# 关键决定

- Q1=A：真实 auto 审查验证不纳入本轮；本轮以配置写入、投影/切换清理、mapper 请求级测试与单元/组件测试验收。
- Q2=A：不新增版本检测 UI；低于 2.1.302 时配置保留、界面不声称“审查已生效”，老客户端会忽略未知变量。
- 审查模型在 `applyModelToSettings` 中与角色模型字段同值写入（含 `[1M]` 语义）；表单「一键设置」保留被选中的原值。
- 新键登记为 `CLAUDE_FLOOR_ENV_KEYS` 关键字段，不登记 `CLAUDE_HOT_UNSET_ENV`；初版要求新会话验证，不宣称热撤销。
- `SERVER` 维持既有 `withClaudeGatewayDefaults` 缺省与用户显式值，两个入口都不改写。
- 代理映射保留显式审查模型：验证复现了“未匹配名称回退 `default_model`”的改写，`map_model` 对与 `CLAUDE_CODE_AUTO_MODE_MODEL` 相等的请求模型原样返回。
- 一键设置只有在配置实际写入成功时才显示成功文案；JSON 解析失败沿用错误日志且不提示成功。

# Open questions

（无未决问题；Q1、Q2 已确认。）

# 验收示例

- A1 一键设置按 `ANTHROPIC_MODEL` → Sonnet → Opus → Fable → Haiku → Subagent 取第一个非空白值；全空白时按钮禁用且不写审查模型字段。
- A2 点击一键设置后 `env.CLAUDE_CODE_AUTO_MODE_MODEL` 等于选中值 trim（保留供应商前缀、大小写与 `[1M]`），原有角色写入不变。
- A3 显式点击一键设置覆盖已有审查模型；仅打开表单、保存其他字段或只改一个角色不覆盖已有审查模型。
- A4 一键设置基于最新 JSON 一次合并更新；JSON 编辑器刚写的其他 env 键与未知键全部保留。
- A5 快捷切换应用模型时同步写审查模型（与主模型规范化值一致）；仅翻转 1M 时不改审查模型；非 claude app 不受影响。
- A6 后端把新键登记为关键字段：`ClaudeProjection::of` 投影、切换写入、切走清除；A 有 B 无时 B 的 live 文件不残留 A 的值（运行中进程要求新会话）。
- A7 `tests/config/claudeKeyFields.json` 与 floor 定义一致，preset 扫描与 floor 一致性测试通过。
- A8 权限模式（含 bypassPermissions）、hooks、ask/deny、MCP、凭据、地址逐项不变；两个入口不改 SERVER（缺省/0/1 保留）。
- A9 保存失败不显示成功并沿用现有回滚；成功文案为「已同步模型设置，包含自动审查模型」，不出现「已开启安全审查」。
- A10 直连/代理/聚合请求级测试证明分类器模型最终值正确，mapper 不错误改写审查模型（复现后才加映射）。
- A11 不新增版本检测 UI；Claude Code 低于 2.1.302 时配置照常保留，界面文案不声称“审查已生效”。
