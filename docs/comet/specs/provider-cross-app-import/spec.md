# Capability: provider-cross-app-import

供应商表单中「从其他应用导入已有供应商配置」的完整目标行为。导入只负责迁移供应商身份与连接凭据；模型和上游 API 格式由目标应用自行获取、选择或填写。

## 背景与行为不变量

- 导入范围收窄为名称、备注、官网链接 1、官网链接 2、API Key 和 API 请求地址六个字段。
- 导入不得覆盖目标应用的默认模型，不得制造或修改模型目录，不得把来源应用的模型映射、后缀或 API 格式错误地写入目标应用。
- 特别地，Codex 的 `config.toml` 顶层 `model` 与供应商行 `modelCatalog.models` 必须保持原有对应关系；编辑导入不能只改其中一个。
- 导入动作只影响当前表单；用户保存供应商时仍按目标应用既有的保存、切换和 live 配置流程生效。
- 不自动拉取模型列表，不自动调用 `/v1/models`，不修改来源应用或当前 live 配置文件。

## 改动范围

- `src/utils/providerImport.ts`：读取六个导入字段；删除默认模型与上游格式的读取和映射；新增模式只写地址、Key 与目标应用必需的最小模板骨架；编辑模式只覆盖地址和 Key。
- `src/components/providers/forms/hooks/useProviderImportApply.ts`：移除默认模型与 `apiFormat` 传递；同步 `websiteUrl2`；保留认证字段名同步与 `syncAppState` 机制。
- `src/components/providers/forms/ProviderImportEntry.tsx`：预览只展示六个字段；删除默认模型与上游格式提示；更新说明文案且不渲染 API Key 明文。
- 所有使用 `useProviderImportApply` 的表单：移除 `applyApiFormat` 回调和不再适用的模型同步逻辑。
- `src/i18n/locales/en.json`、`zh.json`、`zh-TW.json`、`ja.json`：更新 `providerImport` 文案和字段键，删除不再渲染的 `apiFormat*` 键。
- `src/config/forkOnlyLocaleKeys.ts`：按更新后的 locale 差集同步 `providerImport.*` 键清单与统计。
- 更新 `tests/utils/providerImport.test.ts`、`tests/components/ProviderForm.crossAppImport.test.tsx`、`tests/components/ProviderImportEntry.test.tsx` 及相关受影响表单测试。

## 导入入口与副作用边界

### 导入入口

- 入口在 `ProviderForm` 内提供，新建模式与编辑模式都渲染：
  - 新建模式：作为 `ProviderPresetSelector` 的可选插槽，渲染在预设按钮区的上方；
  - 编辑模式：由表单在顶部独立渲染同一按钮行。
- 每个可用来源应用渲染一个按钮，内容为应用图标和应用显示名。
- 来源应用必须同时满足：该应用在 `settings.visibleApps` 中启用、该应用至少有一个供应商、该应用不是当前正在编辑或新建的应用。全部不满足时整个入口行不渲染。
- 既有应用覆盖保持不变：
  - AGY 作为来源与目标都可用，按 Gemini 形状读写；
  - Kimi 只作为导入来源，不作为导入目标；
  - OMP 作为来源与目标都可用，与 Pi 对齐；
  - Claude Desktop、Grok Build、Mcode 等使用独立表单的应用继续提供各自的导入入口。

### 来源选择弹窗

- 点击来源应用按钮后弹出该应用的供应商列表。
- 列表每一行展示供应商名称、备注（为空时显示「无备注」占位）和请求地址摘要（为空时显示「未配置请求地址」）。
- 选中供应商后展示「本次将写入」字段清单；字段清单只包含六个可迁移字段中实际有值的项，空字段不进入清单。
- 编辑模式下额外展示覆盖警示，说明导入会覆盖当前表单中导入范围内的身份与连接字段。
- 弹窗内不展示 API Key 的任何片段，也不渲染 API Key 明文。
- 取消或关闭弹窗不改变表单任何字段。

### 副作用边界

- 导入确认只修改当前表单状态，不直接写数据库、不触发 live 配置同步、不改其他供应商。
- 不要求来源应用启用代理或路由。
- 导入确认后同步以下表单字段：
  - `name`
  - `notes`
  - `websiteUrl`
  - `websiteUrl2`
  - API Key（按目标应用的字段名同步）
  - API 请求地址（按目标应用的字段名同步）
- `icon`、`iconColor`、新建模式下的预设选中态、以及 `meta` 中不属于导入范围的字段保持不变；编辑模式下不改变被编辑供应商的 `id`、`category`、`sortIndex`、`inFailoverQueue`。
- 保存供应商后的持久化、live 配置切换和软校验确认流程沿用既有实现，不因导入新增旁路。

## 导入字段与来源规则

### 六个导入字段

| 字段 | 来源 | 说明 |
| --- | --- | --- |
| `name` | `provider.name` | 供应商名称 |
| `notes` | `provider.notes` | 备注 |
| `websiteUrl` | `provider.websiteUrl` | 官网链接 1 |
| `websiteUrl2` | `provider.websiteUrl2` | 官网链接 2 |
| `baseUrl` | 按来源应用解析 | API 请求地址 |
| `apiKey` | 按来源应用解析 | API Key |

`readImportableProviderFields` 只返回这六个字段，不返回 `defaultModel`、`apiFormat` 或其他模型配置。读取时只去除首尾空白；请求地址不做 origin 推断、不去尾斜杠、不补 `/v1`。

### 来源地址与 Key 解析

各来源应用的 `baseUrl` / `apiKey` 读取规则保持现状，不扩大范围：

| 来源应用 | 请求地址 | API Key |
| --- | --- | --- |
| Claude | `env.ANTHROPIC_BASE_URL` | `env.ANTHROPIC_AUTH_TOKEN` 优先，其次 `env.ANTHROPIC_API_KEY` |
| Claude Desktop | `env.ANTHROPIC_BASE_URL` | `env.ANTHROPIC_AUTH_TOKEN` 优先，其次 `env.ANTHROPIC_API_KEY` |
| Codex | `config` 中的路由 `base_url` | `auth.OPENAI_API_KEY` 优先，其次 `experimental_bearer_token` |
| Grok Build | 模型表中的 `base_url` | 模型表中的 `api_key`，缺失时 `auth.OPENAI_API_KEY` |
| Gemini / Agy | `env.GOOGLE_GEMINI_BASE_URL` | `env.GEMINI_API_KEY` |
| OpenCode / Mcode | `options.baseURL` | `options.apiKey` |
| OpenClaw | 顶层 `baseUrl` | 顶层 `apiKey` |
| Hermes | 顶层 `base_url` | 顶层 `api_key` |
| Pi / OMP | 顶层 `baseUrl` | 顶层 `apiKey` |
| Kimi（仅来源） | `provider.base_url` | `provider.api_key` |

## 非迁移字段

以下内容全部不导入、不读取、不覆盖，也不做自动推导：

- 默认模型：Claude 的 `ANTHROPIC_MODEL`、Codex 的 `model`、Gemini/Agy 的 `GEMINI_MODEL` 等；
- 模型列表、模型目录和模型映射表：`modelCatalog`、各应用的 `models` 数组/对象、Grok Build 的模型表（Grok Build 仅保留目标自己的最小骨架，见下节）；
- 上游 API 格式：来源的 `meta.apiFormat`；不再调用 `applyApiFormat`；
- Claude/Codex 的其他默认配置：`[agents]`、`model_reasoning_effort` 之外的用户配置、`model_context_window`、`web_search`、`CLAUDE_CODE_*`、`ANTHROPIC_DEFAULT_*_MODEL` 等；
- 认证登录态：`auth.json` 中除 API Key 外的键；
- 不自动拉取模型列表，不自动调用 `/v1/models`。

## 新增模式

### 通用规则

- 新增模式使用目标应用既有的「自定义」模板作为骨架，只写入导入的请求地址和 API Key；不把来源的 `settingsConfig` 原样搬过去。
- 不把来源默认模型写进目标配置，不生成、不写入 `modelCatalog`，不写来源的 `meta.apiFormat`。
- 不因为来源没有模型而保留模板里的占位模型：Codex 模板中的 `model = "gpt-5.6-sol"` 必须移除，避免留下假模型。
- 目标应用模板自身的非模型默认值可以保留，例如 Codex 的 `model_provider = "custom"`、`wire_api = "responses"`、`requires_openai_auth = true`、`model_reasoning_effort = "high"`，但不得包含来源模型名称。
- 空值处理沿用目标应用现有表单/模板语义；不得为了“占位”写入来源模型或模型目录。
- 目标表单本身若要求至少一个模型才能保存（如 OpenCode/Mcode/Pi 新建，或 OMP 未启用模型发现时），导入不预填模型；用户需要在目标表单中自行获取或填写模型后再保存。

### 各目标应用新增形状

| 目标应用 | 新增模式写入结果 |
| --- | --- |
| Claude | `env` 只写 `ANTHROPIC_BASE_URL` 和 `ANTHROPIC_AUTH_TOKEN`，不写 `ANTHROPIC_MODEL` |
| Claude Desktop | `env` 只写地址和 token，不写模型 |
| Codex | `auth` 写 `OPENAI_API_KEY`；`config` 写 `base_url`，删除模板占位 `model`，不写 `modelCatalog` |
| Gemini / Agy | `env` 只写 `GOOGLE_GEMINI_BASE_URL` 和 `GEMINI_API_KEY`，不写 `GEMINI_MODEL` |
| OpenCode / Mcode | `options` 只写 `baseURL`、`apiKey`，不写 `models` 或模型目录 |
| OpenClaw | 只写顶层 `baseUrl`、`apiKey`，不写 `models` |
| Hermes | 只写顶层 `base_url`、`api_key` |
| Pi / OMP | 只写各自形状的 `baseUrl`、`apiKey`，不写 `models`；保留目标模板允许的非模型键 |
| Grok Build | 按下方「Grok Build 例外」保留目标最小模型骨架，只写请求地址和 API Key，不写来源模型 |

### Grok Build 例外

用户已确认 Q1 选择 A。Grok Build 自定义供应商的后端校验要求配置包含 `[models].default` 和对应 `[model.<name>]`（含 `model`、`base_url`、`name`、凭据、`api_backend`、`context_window`），因此无法在完全不写模型表的情况下保存可用配置。

- 新增模式使用目标应用的最小默认骨架：`[models].default = "grok-4.7"`，并创建对应的 `[model."grok-4.7"]`；模型表中的 `model` 为目标默认 `grok-4.7`，不使用来源的 `upstreamModel` 或来源默认模型。
- 请求地址和 API Key 写入该目标模型表；`api_backend = "responses"`、`context_window = 500000` 使用 Grok Build 既有目标默认值；模型表 `name` 在保存时由目标表单的供应商名称补全。
- 编辑模式保留目标已有的 `profile`、`upstreamModel`、`env_key` 和其他模型表，只更新地址与 API Key。
- 该例外只适用于 Grok Build；其他目标应用仍按上表严格不写模型字段。

## 编辑模式

编辑已有供应商时，导入只覆盖导入范围内的字段：

- 表单层覆盖 `name`、`notes`、`websiteUrl`、`websiteUrl2`；
- 配置层只覆盖 API Key 和 API 请求地址，不触碰目标已有模型字段、模型目录、模型表、`meta.apiFormat`、其他环境变量/配置键或认证登录态；
- 不再因为来源没有默认模型而删除目标已有的 `ANTHROPIC_MODEL`、`GEMINI_MODEL` 或 Codex `model`；
- API Key 的字段名沿用目标配置已有的认证键：Claude/Claude Desktop 存在 `ANTHROPIC_AUTH_TOKEN` 时写该键，仅存在 `ANTHROPIC_API_KEY` 时写该键，两者都没有时落到 `ANTHROPIC_AUTH_TOKEN`；表单上的认证字段选择与最终落键保持一致；
- `patchImportedSettingsConfig` 不得整份重建配置，必须保留：
  - `providerKey`；
  - OpenCode/Mcode 的 `models`、`npm`、`api`、`kind`、`enabled`、`headers` 等；
  - Codex 的 `modelCatalog`、`[agents]` 及其他 `config.toml` 配置，以及 `auth` 中除 `OPENAI_API_KEY` 外的键；
  - Gemini/Agy 的 `GEMINI_MODEL`、顶层 `config` 和其他 `env` 键；
  - Claude/Claude Desktop 的 `ANTHROPIC_MODEL`、`CLAUDE_CODE_*`、`ANTHROPIC_DEFAULT_*_MODEL` 和其他 `env` 键；
  - OpenClaw 的 `api`、`models`、`headers` 等；
  - Hermes 的 `name` 等非导入键；
  - Pi/OMP 的 `models`、`api`、`headers`、`compat`、`passthrough` 等；
  - Grok Build 的 `profile`、`upstreamModel`、`env_key` 和其他模型表。
- 编辑模式下不重置预设选择、不改变 `category` / `presetId`，不改变被编辑供应商的 `id`、`sortIndex`、`inFailoverQueue`。
- Codex 编辑模式的 `syncAppState` 必须把既有 `modelCatalog` 原样传回 `resetCodexConfig(auth, config, codexCatalogModels)`；不修改 `codexAutoReviewModel`。

## 导入弹窗

- 「本次将写入」只列出六个字段：
  - 供应商名称
  - 备注
  - 官网链接 1
  - 官网链接 2
  - API Key
  - 请求地址
- 删除「默认模型」字段项和所有上游格式提示；不再渲染 `apiFormatWillImport`、`apiFormatUnsupported`、`apiFormatNotMappable`、`apiFormatMissing`。
- 弹窗说明文案改为：

  > 仅迁移名称、备注、官网链接 1、官网链接 2、API Key 和请求地址。模型列表与上游 API 格式请在当前应用中自行获取或填写。

- 其他语言 locale 使用同一语义的本地化文案。
- 弹窗仍不得渲染 API Key 明文；预览只展示字段标签，不展示 Key 的值或片段。
- 编辑模式的覆盖警示与六字段范围保持一致，不提示会覆盖默认模型或上游格式。

## 映射与配置写入

- `ImportableProviderFields` 包含 `name`、`notes`、`websiteUrl`、`websiteUrl2`、`baseUrl`、`apiKey`，不包含 `defaultModel` 或 `apiFormat`。
- `ImportableConfigFields` 只包含 `baseUrl`、`apiKey`。
- 删除 `API_FORMAT_SUPPORT`、`targetSupportsApiFormat`、`DEFAULT_MODEL_SUPPORT`、`targetSupportsDefaultModel`、`resolveImportedApiFormat` 等默认模型/上游格式导出。
- `buildImportedSettingsConfig` 只接收并使用 `baseUrl`、`apiKey`，按目标应用形状生成配置；Codex 保持 `setCodexBaseUrl` 的原地编辑，并调用 `setCodexModelName(config, "")` 清掉模板占位模型；不生成 `modelCatalog`；Grok Build 按「Grok Build 例外」生成目标最小骨架。
- `patchImportedSettingsConfig` 只覆盖地址和 Key；不触碰 `ANTHROPIC_MODEL`、`GEMINI_MODEL`、Codex `model`；保留 `modelCatalog`、其他 `auth` 键和目标配置的其他键；Grok Build 保留 `profile` / `upstreamModel`，只更新地址和 Key。
- `useProviderImportApply` 不再传递 `defaultModel`、不调用 `resolveImportedApiFormat` 或 `applyApiFormat`；在 `form.reset` 中同步 `websiteUrl2`；保留 `applyAuthField` 和 `syncAppState(settingsConfig, mode)`。
- 各表单调用方移除 `applyApiFormat` 回调；Codex 新增分支保持 `resetCodexConfig(auth, config, [])`，编辑分支保持 `resetCodexConfig(auth, config, codexCatalogModels)`，不修改 `codexAutoReviewModel`。

## 表单应用

- Claude / Codex / Gemini / Agy：新增模式按目标模板重建配置；编辑模式通过 `patchImportedSettingsConfig` 就地合并，`syncAppState` 只同步地址、Key 及必要的认证字段。
- Claude Desktop：提交时按地址、Key 和认证字段重建 `env`；导入只同步地址、Key 和认证字段，不写入模型。
- OpenCode / Mcode：新增模式按目标自定义形状写入 `options.baseUrl`/`options.apiKey`；编辑模式只合并 `options` 中的地址和 Key，保留 `models` 等其余结构。
- OpenClaw / Hermes / Pi / OMP：新增模式按各自配置形状写入地址和 Key；编辑模式只就地覆盖对应字段，保留模型、headers、compat、passthrough 等非导入配置。
- Grok Build：新增模式生成目标最小骨架，编辑模式保留现有模型表和 profile；导入后只更新地址和 Key，不改变 `meta.apiFormat`。
- 任何表单都不得因导入而自动拉取模型列表、自动调用 `/v1/models` 或写入 live 配置。

### Codex 状态边界

- 新增模式：`syncAppState` 可调用 `resetCodexConfig(auth, config, [])`，因为导入不再携带模型目录；`modelCatalog` 不得写入任何来源内容。
- 编辑模式：`resetCodexConfig(auth, config, codexCatalogModels)` 必须保留已有模型目录；`modelCatalog` 和其他 `auth` 键原样保留。
- `codexAutoReviewModel` 不属于导入范围，导入不得修改它。

## 文案与本地化

- 更新 `en.json`、`zh.json`、`zh-TW.json`、`ja.json` 中的：
  - `providerImport.dialogDescription`：只描述六个迁移字段，并说明模型列表与上游 API 格式由目标应用自行获取或填写；
  - `providerImport.field`：增加 `websiteUrl2`，删除 `model`；
  - 删除不再使用的 `providerImport.apiFormatWillImport`、`apiFormatUnsupported`、`apiFormatNotMappable`、`apiFormatMissing`。
- 同步 `src/config/forkOnlyLocaleKeys.ts`：
  - 增加 `providerImport.field.websiteUrl2`；
  - 移除 `providerImport.field.model` 和已删除的 `providerImport.apiFormat*` 键；
  - 更新头注中的 locale 统计。
- 保留 `providerImport.label`、`button`、`dialogTitle`、`overwriteWarning`、`fieldsTitle`、`fieldsEmpty`、`emptyNotes`、`noAddress`、`confirm` 等既有键的语义。

## 验证要求

- `pnpm typecheck`
- `pnpm test:unit -- tests/utils/providerImport.test.ts tests/components/ProviderForm.crossAppImport.test.tsx tests/components/ProviderImportEntry.test.tsx`
- `pnpm format:check`
- 测试必须覆盖：
  - 只读取六个字段，`websiteUrl2` 正确读取并同步；
  - 不读取 `defaultModel`、`apiFormat`；
  - Codex 新增不写 `model`、不写 `modelCatalog`；
  - Codex 编辑保留现有 `model`、`modelCatalog` 和其他 `auth` 键；
  - Claude / Gemini / Agy 编辑保留既有模型字段；
  - 弹窗只列六字段、不显示默认模型/上游格式、不泄露 API Key；
  - Grok Build 新增使用目标最小骨架、编辑保留 `profile` / `upstreamModel`，不导入来源模型。

## 验收场景 1

从 Claude 导入到 Codex 新增供应商：

- 名称、备注、官网链接 1、官网链接 2、API Key、请求地址正确写入表单；
- `config.toml` 不包含来源 `ANTHROPIC_MODEL`；
- 不生成 `modelCatalog`；
- `meta.apiFormat` 保持目标应用默认值，不跟随来源变化。

验收：A1、A2、A4。

## 验收场景 2

从 Claude 导入到 Codex 已有供应商：

- 只覆盖名称、备注、官网链接 1、官网链接 2、API Key、请求地址；
- 原有 `model`、`modelCatalog`、`[agents]` 等配置不被修改或删除；
- 原有 `auth` 中除 API Key 外的键保留；
- `codexAutoReviewModel` 不变。

验收：A1、A3。

## 验收场景 3

从任意来源导入到任意目标应用：

- 不写任何来源模型字段，不写模型目录，不写来源 API 格式；
- Grok Build 按 Q1 A 保留目标最小模型骨架，但不使用来源模型；
- 不写 live 配置文件，只有保存供应商后按既有切换流程生效；
- 弹窗只显示六个迁移字段，不显示默认模型或上游格式提示，不泄露 API Key 明文。

验收：A2、A3、A4、A5。

## 非目标

- 不做 Claude → Codex 的完整配置迁移；
- 不自动拉取模型列表；
- 不修改后端模型目录生成逻辑（`src-tauri/src/codex_config.rs`）；
- 不修改跨应用导入的来源发现逻辑；
- 不处理已有历史供应商行的模型目录修复；
- 不修改 `scripts/clean-target.sh` 或其他与导入无关的文件。
