# provider-add-left-right-click Specification

## Purpose

把「添加供应商」分成两种进入方式：左键直接进入自定义供应商表单，右键进入与上游一致的完整预设选择页。同时移除 fork 的预设白名单，预设列表在所有入口都不再被过滤。

## Requirements

### Requirement: 左键直接进入自定义供应商表单

系统 SHALL 在用户左键单击供应商页页头的「添加供应商」时，直接打开添加面板的第 2 步（填写表单），当前预设为自定义配置，不经过预设选择页。该表单 SHALL 与用户在预设选择页点击「自定义配置」后得到的表单一致：顶部预设条显示「自定义配置」，其上方照常显示跨应用导入入口，各字段初值相同。该行为 SHALL 对全部 19 个应用一致（claude、claude-desktop、codex、gemini、grokbuild、opencode、openclaw、hermes、pi、kimi、dsh、mcode、agy、omp、copilot、workbuddy、codebuddy、zcode、qoder）。

#### Scenario: 左键跳过预设选择页（验收：A1）

- **WHEN** 用户在任一应用的供应商页左键单击页头「添加供应商」
- **THEN** 添加面板直接显示填写表单，预设条为「自定义配置」，字段值与「先打开预设选择页、再点击自定义配置」的结果相同

### Requirement: 右键进入完整预设选择页

系统 SHALL 在用户右键单击页头「添加供应商」时打开添加面板的第 1 步（预设选择页），界面与上游一致：搜索框、左侧分类、两列预设卡片，最上面固定一行「自定义配置」；Claude / Codex / Gemini 另有「统一供应商」分区。该操作 SHALL NOT 弹出系统右键菜单，SHALL NOT 进入自定义表单。

#### Scenario: 右键停在预设选择页（验收：A2）

- **WHEN** 用户在供应商页右键单击页头「添加供应商」
- **THEN** 添加面板停在预设选择页，没有弹出系统右键菜单，也没有进入自定义表单

### Requirement: 预设选择页显示完整上游预设

预设选择页 SHALL 在所有应用显示与上游一致的完整预设，不按 fork 白名单过滤。官方登录卡、本机推理预设、第三方厂商预设和「自定义配置」行都 SHALL 显示。预设 id SHALL 继续使用上游原数组下标；标记 `hidden: true` 的预设 SHALL 继续不显示。

#### Scenario: 此前被隐藏的预设可见（验收：A3）

- **WHEN** 用户打开任一应用的预设选择页
- **THEN** 此前被白名单隐藏的预设可见：ZCode 的全部预设、CodeBuddy 的 DeepSeek / Xiaomi MiMo / LongCat、Kimi 的 Ollama / LM Studio / vLLM、Claude 与 Codex 的第三方厂商预设、Gemini 与 Grok Build 的非官方预设、Pi 的非本机推理预设；官方登录卡和「自定义配置」行照旧显示

### Requirement: 选中预设后按预设填写

在预设选择页选中任一预设（包括此前被白名单隐藏的）SHALL 进入同一个填写表单，表单按该预设填充：名称、官网、图标、请求地址、默认模型与预设一致。提交后保存的供应商 SHALL 与所选预设一致。

#### Scenario: 选中此前被隐藏的预设（验收：A4）

- **WHEN** 用户在预设选择页选中一个此前被白名单隐藏的预设并提交
- **THEN** 表单按该预设填充，保存的供应商与所选预设一致

### Requirement: 表单内回到预设选择页

从左键进入的表单点预设条上的「更换」或面板左上角的「返回选择预设」，SHALL 回到预设选择页，列表与右键进入时相同。

#### Scenario: 更换与返回显示完整列表（验收：A5）

- **WHEN** 用户左键进入表单后点「更换」或「返回选择预设」
- **THEN** 回到预设选择页，列表与右键进入时相同

### Requirement: 其他添加入口

列表为空时的「添加供应商」按钮 SHALL 与页头按钮行为一致：左键直接进入自定义表单，右键进入预设选择页。托盘菜单的「添加供应商」SHALL 切到对应应用并直接进入自定义表单。

#### Scenario: 空列表按钮（验收：A6）

- **WHEN** 某应用没有供应商，用户左键 / 右键单击空列表里的「添加供应商」
- **THEN** 左键直接进入自定义表单，右键进入预设选择页

#### Scenario: 托盘入口（验收：A7）

- **WHEN** 用户在托盘菜单点某应用的「添加供应商」
- **THEN** 切到该应用并直接进入自定义表单

### Requirement: 悬停提示

鼠标悬停页头「添加供应商」时 SHALL 显示「左键：自定义供应商 · 右键：选择预设」。该文案为 fork 专属键，维护 en 和 zh，其他语言回退到 en。

#### Scenario: 悬停显示两种进入方式（验收：A8）

- **WHEN** 用户把鼠标悬停在页头「添加供应商」上
- **THEN** 显示「左键：自定义供应商 · 右键：选择预设」

### Requirement: 新手引导文案与行为一致

新手引导「添加供应商」一步的说明 SHALL 说明左键直接添加自定义供应商、右键从全部预设中选择。8 个语言文件的该文案 SHALL 同步修改。

#### Scenario: 引导文案说明左右键（验收：A9）

- **WHEN** 用户查看任一语言下新手引导的「添加供应商」说明
- **THEN** 文案说明左键直接添加自定义供应商、右键从全部预设中选择

### Requirement: 移除预设白名单

fork SHALL NOT 再包含预设白名单机制：`src/config/forkOfficialAllowlist.ts`、`src/config/forkPresetFilter.ts` 及其测试 SHALL 删除，`src`、`tests` 中 SHALL NOT 再引用它们。各表单构造预设列表时 SHALL 只做「按上游原数组下标编号 → 过滤 `hidden`」。

#### Scenario: 白名单代码不存在（验收：A10）

- **WHEN** 在 `src`、`tests` 中查找 `filterForkPresets`、`forkOfficialAllowlist`
- **THEN** 没有引用；预设 id 仍按原数组下标编号，`hidden` 预设仍不显示

### Requirement: 文档与行为一致

`README.md` 第 2 节 SHALL 描述新的左 / 右键行为，不再把预设精简或白名单描述为现状。`docs/HOW_TO_REBASE_UPSTREAM.md` §4 SHALL 不再列出已删除的两个文件，相关表单条目 SHALL 不再要求叠加白名单过滤，§4.1 的编号规则 SHALL 与代码一致。

#### Scenario: 文档更新（验收：A11）

- **WHEN** 阅读 `README.md` 第 2 节与 `docs/HOW_TO_REBASE_UPSTREAM.md` §4
- **THEN** 描述的是左 / 右键两种进入方式和不过滤的预设列表，没有白名单的现状描述

### Requirement: 既有行为不变

编辑供应商的流程和表单、供应商卡片的右键菜单、预设数据本身 SHALL 保持不变。`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit` SHALL 全部通过。

#### Scenario: 回归检查通过（验收：A12）

- **WHEN** 在改动后的仓库运行四项检查并操作编辑供应商与卡片右键菜单
- **THEN** 四项检查全部通过，编辑流程和卡片右键菜单与改动前一致
