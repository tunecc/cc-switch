# 目标

把「添加供应商」按钮改成两种进入方式，所有应用一致：

- **左键单击**：不经过预设选择页，直接进入自定义供应商表单。
- **右键单击**：进入预设选择页，列表和上游一样（完整预设）。

同时删除 fork 的预设白名单机制（`forkOfficialAllowlist` + `filterForkPresets`）：预设不再被过滤，两条线里的「更换」「返回选择预设」都显示完整列表。

# 原始请求

> 现在我们要改一个东西，就是我们的这个添加供应商，我们现在是把一些给隐藏了吧，我们现在做的是，左键单击，直接进入自定义供应商，右键点击是直接和上游的一样了，所有应用都是这样，这个能做吧

# 用户决定

| 问题 | 用户回答（原话） |
| ---- | ---------------- |
| Q1 右键点「添加供应商」后怎么呈现 | 完整预设选择页 |
| Q2 左键进入后「更换」/「返回选择预设」显示哪份列表 | 完整的上游列表，白名单有关的东西可以全部删掉了 |
| Q3 要不要提示用户右键可以选预设 | 悬停提示 + 引导文案 |

# 现状（已查明的事实）

- 「添加供应商」按钮（`src/App.tsx` 页头，`data-tour="add-provider"`）与上游 v4.0.53 相同：左键调用 `openAddProvider(...)` 打开全屏面板 `AddProviderDialog`。面板分两步，第 1 步是预设选择页（搜索框 + 左侧分类 + 两列预设卡片，最上面固定一行「自定义配置」），第 2 步是填写表单。
- fork 没有改按钮和选择页本身。隐藏发生在各表单构造预设列表时：`filterForkPresets(appId, presets)` 按 `forkOfficialAllowlist` 白名单只保留官方预设和本机推理预设。
- 入口共 3 个：页头「添加供应商」按钮；空列表状态的「添加供应商」按钮（`ProviderEmptyState`，非 piFamily 应用且列表为空时）；托盘菜单的「添加供应商」（`useTrayNavigation` 的 `intent: "add"`，没有鼠标按键信息）。
- 第 2 步表单顶部有预设条，带「更换」按钮；面板左上角的返回按钮在第 2 步显示「返回选择预设」。两者都回到第 1 步。
- 预设 id 使用上游原数组下标。`useProviderCategory`、`AddProviderDialog.handleSubmit` 等按 id 里的下标回查原数组，所以白名单外的预设在提交链路上本来就能正确处理。
- 10 张表单覆盖 19 个应用，构造预设列表的写法各不相同：

  | 表单 | 应用 | 现在的过滤 |
  | ---- | ---- | ---------- |
  | `ProviderForm`（`ProviderFormFull`） | claude、codex、gemini、agy、opencode、openclaw、hermes、zcode | 组件内 `useMemo` + 白名单 |
  | `ClaudeDesktopProviderForm` | claude-desktop | 组件内 `useMemo` + 白名单 |
  | `GrokBuildProviderForm` | grokbuild | 模块级常量 + 白名单 |
  | `PiProviderForm` | pi、omp | 组件内 `useMemo` + 白名单 |
  | `McodeProviderForm` | mcode、dsh | 组件内；只有 dsh 套白名单，mcode 不过滤 |
  | `KimiProviderForm` | kimi | 模块级常量 + `IS_FORK_BUILD` 判断白名单 |
  | `QoderProviderForm` | qoder | 未套白名单 |
  | `CopilotProviderForm` | copilot | 模块级常量 + 白名单 |
  | `WorkBuddyProviderForm` | workbuddy | 模块级常量 + 白名单 |
  | `CodebuddyProviderForm` | codebuddy | 模块级常量 + 白名单（官方登录卡始终保留） |

- 预设数据本身与上游一致（`src/config/*ProviderPresets.ts` 相对上游只多了 `family`、`hidden` 等字段）。`hidden: true` 目前没有任何预设使用。
- 白名单相关的其他文件：`tests/components/ForkPresetFiltering.test.tsx`、`tests/config/forkOfficialAllowlist.test.ts`；`tests/setupTests.ts` 的 `IS_FORK_BUILD` mock 注释；`README.md` 第 2 节「预设供应商精简」及 5 处现状说明；`docs/HOW_TO_REBASE_UPSTREAM.md` §4 两张表与 §4.1 的编号规则。
- `IS_FORK_BUILD` 还用于窗口标题（`App.tsx`）和 DevPanel 开关（`SettingsPage.tsx`），保留。
- 新手引导 `tutorial.add.body` 是上游自带的文案键，8 个语言文件都有；现在写的是「常见服务商都准备好了预设，选中后只需填入 API Key」。
- fork 专属文案键只维护 en / zh，登记在 `src/config/forkOnlyLocaleKeys.ts`（`localeParity` 测试据此豁免）。

# 范围

## 进入方式

| 触发 | 结果 |
| ---- | ---- |
| 页头「添加供应商」左键 | 直接进入第 2 步自定义表单 |
| 页头「添加供应商」右键 | 进入第 1 步预设选择页（完整预设）；不弹出系统右键菜单，不触发左键行为 |
| 空列表「添加供应商」左键 / 右键 | 与页头按钮相同 |
| 托盘「添加供应商」 | 与左键相同，直接进入自定义表单 |

## 预设列表

- 预设选择页在所有入口都显示完整预设，与上游一致：第三方厂商预设、官方登录卡、本机推理预设和「自定义配置」行；Claude / Codex / Gemini 的「统一供应商」分区照旧。
- 因此此前被白名单隐藏的预设重新可见，包括 ZCode 的全部预设、CodeBuddy 的 DeepSeek / Xiaomi MiMo / LongCat、Kimi 的 Ollama / LM Studio / vLLM，以及 Claude / Codex / Gemini / Grok Build / Pi 等的第三方预设。
- 左键进入后点「更换」或「返回选择预设」，回到的是同一份完整预设选择页。
- 预设 id 继续按上游原数组下标编号；`hidden: true` 的预设继续不显示。

## 提示与引导文案

- 鼠标悬停页头「添加供应商」时显示「左键：自定义供应商 · 右键：选择预设」。文案键为 fork 专属，维护 en / zh，其他语言回退 en。
- 新手引导 `tutorial.add.body` 改为说明左键直接添加自定义、右键从全部预设中选，8 个语言文件同步修改。

## 白名单删除

- 删除 `src/config/forkOfficialAllowlist.ts`、`src/config/forkPresetFilter.ts` 及两个测试文件。
- 10 张表单去掉白名单过滤，只保留「按原数组下标编号 → 过滤 `hidden`」。
- `README.md` 第 2 节改写为新的左 / 右键行为，其余提到白名单的现状说明同步更正。
- `docs/HOW_TO_REBASE_UPSTREAM.md` §4 两张表现状条目与 §4.1 编号规则同步更新，使下一轮同步不会把过滤接线叠加回来。

## 目录结构

### 修改

- `src/App.tsx`：页头按钮按左键 / 右键分流并加悬停提示；空状态入口和托盘入口传入对应的进入方式。
- `src/components/providers/AddProviderDialog.tsx`：接收进入方式，决定打开时停在第 1 步还是直接进第 2 步。
- `src/components/providers/ProviderList.tsx`、`src/components/providers/ProviderEmptyState.tsx`：空状态按钮支持右键。
- `src/components/providers/forms/ProviderPresetSelector.tsx`：左键直接进表单时按「自定义配置」初始化表单。
- `src/components/providers/forms/` 下 10 张表单（上表所列）：去掉白名单过滤。
- `src/i18n/locales/*.json`（8 个）：`tutorial.add.body` 改文案；`en.json`、`zh.json` 新增悬停提示键。
- `src/config/forkOnlyLocaleKeys.ts`：登记新增的 fork 专属文案键。
- `tests/setupTests.ts`：更正 `IS_FORK_BUILD` mock 的注释（mock 本身保留）。
- `tests/components/AddProviderDialog*.test.tsx`、`tests/integration/App.test.tsx` 等：按新行为调整并新增用例。
- `README.md`、`docs/HOW_TO_REBASE_UPSTREAM.md`：见上。

### 删除

- `src/config/forkOfficialAllowlist.ts`
- `src/config/forkPresetFilter.ts`
- `tests/components/ForkPresetFiltering.test.tsx`
- `tests/config/forkOfficialAllowlist.test.ts`

### 新建

- `docs/comet/changes/add-provider-left-custom-right-upstream/specs/provider-add-left-right-click/spec.md`：完整目标规格。

# 关键决定

- 右键进入的是完整预设选择页（上游左键点击后的那个页面），不是右键菜单。
- 左键进入后的表单与现在点击「自定义配置」后完全一致，包括顶部预设条显示「自定义配置」及其上方的跨应用导入入口。
- 选择页里选中预设后进入同一个填写表单，按该预设填充。
- 白名单机制整体删除，不保留精简列表；各表单的差异只剩「先按原数组下标编号、再过滤 `hidden`」。
- `hidden` 标记、`IS_FORK_BUILD`、预设数据本身不动。
- 不拆分 Supervisor：白名单删除和左 / 右键入口改的是同一批表单和同一个对话框，文档又依赖最终行为，拆开只会增加协调成本。

# 非目标

- 不修改预设数据本身（地址、模型、分类），不新增或删除任何预设。
- 不修改编辑供应商的流程和表单。
- 不改动供应商卡片的右键菜单（置顶 / 置底等）。
- 不为按钮增加分裂样式或下拉箭头；按钮外观保持现状。
- 不改历史记录类文档：`CHANGELOG.md` 已发布版本段、`docs/release-notes/`、`docs/comet/specs/upstream-sync/spec.md`（v4.0.53 轮同步记录）、`docs/comet/archive/`、`docs/openspec/`、`docs/superpowers/`。它们描述的是当时的状态。

# 验收示例

- A1：19 个应用各自的供应商页，左键单击页头「添加供应商」，面板直接是第 2 步表单，没有预设选择页；预设条显示「自定义配置」，表单字段值与「先打开选择页、再点自定义配置」的结果相同。
- A2：右键单击页头「添加供应商」，面板停在第 1 步预设选择页；不弹出系统右键菜单，不进入自定义表单。
- A3：预设选择页显示完整上游预设。此前被白名单隐藏的预设可见：ZCode 全部预设、CodeBuddy 的 DeepSeek / Xiaomi MiMo / LongCat、Kimi 的 Ollama / LM Studio / vLLM、Claude 与 Codex 的第三方厂商预设、Gemini 与 Grok Build 的非官方预设、Pi 的非本机推理预设；官方登录卡和「自定义配置」行照旧。
- A4：在选择页选中一个此前被隐藏的预设，进入表单后名称、官网、图标、请求地址、默认模型按该预设填充，提交后保存的供应商与所选预设一致。
- A5：左键进入表单后点「更换」或「返回选择预设」，回到预设选择页，列表与 A3 相同。
- A6：列表为空时的「添加供应商」按钮，左键直接进自定义表单，右键进预设选择页。
- A7：托盘菜单的「添加供应商」切到对应应用并直接进入自定义表单。
- A8：鼠标悬停页头「添加供应商」显示「左键：自定义供应商 · 右键：选择预设」；en、zh 有文案。
- A9：`tutorial.add.body` 在 8 个语言文件中都改为说明左键直接添加自定义、右键从全部预设中选。
- A10：白名单删除后 `src`、`tests` 中没有 `filterForkPresets`、`forkOfficialAllowlist` 引用；预设 id 仍按原数组下标编号，`hidden` 预设仍不显示。
- A11：`README.md` 第 2 节描述新的左 / 右键行为，全文不再把白名单或预设精简当作现状；`docs/HOW_TO_REBASE_UPSTREAM.md` §4 不再列出两个已删文件，相关表单条目不再要求叠加白名单过滤，§4.1 编号规则与代码一致。
- A12：编辑供应商、供应商卡片右键菜单、预设数据不变；`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit` 全部通过。
