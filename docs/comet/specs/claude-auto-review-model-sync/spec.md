# Capability: claude-auto-review-model-sync

## Purpose

Claude 供应商的两条模型同步入口——供应商编辑表单的「一键设置」与主页模型快捷切换的「应用到所有角色」——在写入原有角色模型字段之外，同步写入 `env.CLAUDE_CODE_AUTO_MODE_MODEL`；该字段同时作为供应商关键模型字段参与 backend live 投影与供应商切换清理。此能力只准备 auto 模式所需的客户端分类器模型配置，不改变权限模式、hooks、ask/deny、MCP、凭据与地址。

## Requirements

### Requirement: 一键设置同步审查模型

Claude 供应商编辑表单的「一键设置」SHALL 按 `ANTHROPIC_MODEL` → Sonnet → Opus → Fable → Haiku → Subagent 的顺序取第一个非空白模型值，忽略全空白值。没有任何有效值时，按钮 MUST 不可执行，且 MUST NOT 写入空的审查模型。

点击「一键设置」时，原有角色模型与显示名写入行为 MUST 保持不变；系统 SHALL 在同一次用户动作中额外写入 `env.CLAUDE_CODE_AUTO_MODE_MODEL = selectedModel.trim()`。写入 MUST 基于当前最新配置 JSON 合并，MUST NOT 覆盖其他表单或 JSON 编辑器刚写入的键；同一次点击 SHOULD 只产生一次配置更新。审查模型 MUST 使用模型 ID（不使用 `*_MODEL_NAME` 展示名），保留供应商前缀与大小写；`[1m]` 标记沿用项目已有的规范化与路由，不自行追加或扩展窗口。

显式点击「一键设置」SHALL 覆盖已有审查模型；仅打开表单、保存其他字段或只修改一个角色时，MUST NOT 隐式覆盖已有审查模型。

#### Scenario: 兜底模型为一键设置源

- **WHEN** 兜底模型 `ANTHROPIC_MODEL` 为 M，用户点击「一键设置」
- **THEN** 原有角色按现有规则更新，且 `env.CLAUDE_CODE_AUTO_MODE_MODEL` 写入 M

#### Scenario: 兜底为空时使用 Sonnet

- **WHEN** `ANTHROPIC_MODEL` 为空、Sonnet 角色模型为 M，用户点击「一键设置」
- **THEN** 选择 M，审查模型同步为 M

#### Scenario: 忽略空白值

- **WHEN** 优先级靠前的字段值全为空白，后一字段有有效模型
- **THEN** 忽略空白，选择第一个有效模型值

#### Scenario: 全部为空

- **WHEN** 所有模型字段为空或仅空白
- **THEN** 按钮不可执行，不生成空的审查模型字段

#### Scenario: 显式覆盖已有审查模型

- **WHEN** 原审查模型为 C，用户显式点击「一键设置」且选中模型为 M
- **THEN** 审查模型变为 M

#### Scenario: 保存其他字段不覆盖

- **WHEN** 用户仅打开表单、修改备注或保存地址，未点击「一键设置」或应用模型
- **THEN** 已有审查模型保持不变

### Requirement: 快捷切换使用同一契约

主页模型快捷切换的「应用到所有角色」MUST 与表单一键设置遵守相同的审查模型契约。`applyModelToSettings` 在 claude 分支写入角色模型字段时 SHALL 同步写入 `env.CLAUDE_CODE_AUTO_MODE_MODEL`，取值为规范化后的主模型值（与角色模型字段相同的 `[1M]` 语义）。

「仅翻转 1M 标记」路径 MUST NOT 写入或改变审查模型。非 claude app 的快捷切换 MUST NOT 增加审查模型字段。

#### Scenario: 快捷弹窗应用模型

- **WHEN** 用户在快捷弹窗选择模型并保存
- **THEN** 角色模型字段与 `env.CLAUDE_CODE_AUTO_MODE_MODEL` 同步为规范化后的所选模型

#### Scenario: 仅翻转 1M

- **WHEN** 用户未选择新模型、仅翻转 1M 标记
- **THEN** 审查模型保持不变

### Requirement: 持久化、投影与切换清理

系统 MUST 把 `CLAUDE_CODE_AUTO_MODE_MODEL` 登记为 Claude 供应商关键模型字段（`CLAUDE_FLOOR_ENV_KEYS`），与 Subagent 模型同等级参与 `ClaudeProjection::of` 与切换补丁（`direct_patch`）：切入时写入目标供应商的值，切走时清除。A 供应商有值、B 未写时，切到 B 后 live 文件 MUST NOT 残留 A 的模型值。

该键 MUST NOT 登记进 `CLAUDE_HOT_UNSET_ENV`，除非完成运行中热撤销实测；初版 MUST 要求重新启动 Claude 会话后验证，MUST NOT 宣称支持热更新。`tests/config/claudeKeyFields.json` MUST 与后端定义保持镜像一致。

#### Scenario: 供应商切换清理

- **WHEN** 供应商 A 配置了审查模型，供应商 B 未配置，用户从 A 切到 B
- **THEN** B 的 live 文件中不含 A 的审查模型值；运行中会话需新会话验证

#### Scenario: 重新打开可读回

- **WHEN** 保存供应商并重新打开编辑表单
- **THEN** 实际配置包含已写入的审查模型

### Requirement: 保持权限与既有配置不变

系统 MUST NOT 修改 `permissions.defaultMode`，包括把 `bypassPermissions` 自动改成 `auto`；MUST NOT 修改 hooks、ask/deny、MCP、凭据或地址。

两个模型同步入口 MUST NOT 写入或改写 `CLAUDE_CODE_AUTO_MODE_SERVER`：缺省值继续由既有 `withClaudeGatewayDefaults` 规则决定，已有 `0`、`1` 或自定义值 MUST 保留。系统 MUST NOT 为达成“模型相同”而关闭用户的服务端审查。

#### Scenario: bypassPermissions 与既有规则保持

- **WHEN** 供应商现有 `permissions.defaultMode` 为 `bypassPermissions`，并带有 hooks 与 deny 规则
- **THEN** 一键设置或快捷切换后，这些值逐项保持，不自动进入 auto

#### Scenario: SERVER 显式值保留

- **WHEN** 供应商已有 `CLAUDE_CODE_AUTO_MODE_SERVER` 为 `1` 或自定义值
- **THEN** 两个入口都不得覆盖该值

### Requirement: 保存、失败与文案

保存失败 MUST 沿用现有错误与回滚路径，MUST NOT 提前显示“设置成功”。成功文案 SHALL 为「已同步模型设置，包含自动审查模型」；MUST NOT 显示「已开启安全审查」。

#### Scenario: 保存失败

- **WHEN** 供应商保存失败
- **THEN** 显示实际失败并沿用现有回滚，不显示成功文案

### Requirement: 代理与聚合请求级验证

直接连接、代理接管与聚合模式 MUST 分别有请求级验证：分类器请求最终发往上游的模型值与配置一致，既有 `ModelMapping::map_model` 行为不错误改写审查模型。

`ModelMapping::map_model` MUST 原样保留显式配置的审查模型：请求模型与 `CLAUDE_CODE_AUTO_MODE_MODEL` 相等（允许项目既有的 `[1m]` 标记差异）时，不得再按档位或默认模型改写。该规则用于已复现的“未匹配名称回退 `default_model`”场景；MUST NOT 新增其他映射或整套协议。

#### Scenario: 代理模式保持审查模型

- **WHEN** 代理接管模式转发分类器请求，且审查模型与 `ANTHROPIC_MODEL` 不同
- **THEN** 最终上游模型仍是配置的审查模型，不被默认模型改写

#### Scenario: 聚合模式不接管审查模型

- **WHEN** 聚合模式解析普通模型名的分类器请求
- **THEN** 返回 `Resolved::Plain`，交给代理映射，不按 Stack ID 处理

### Requirement: 版本前提

Claude Code 低于 2.1.302 时，系统 MUST 保留已写入的配置，且 MUST NOT 声称审查功能已生效。系统 MUST NOT 新增版本检测 UI 或依赖本机 Claude Code 版本分支；老客户端忽略未知环境变量即可。

#### Scenario: 低版本保留配置

- **WHEN** 本机 Claude Code 版本低于 2.1.302
- **THEN** 审查模型配置照常写入并保留，界面不显示“审查已生效”之类的结论

