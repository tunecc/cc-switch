# 目标

收窄 fork 自有的「从其他应用导入供应商」功能：导入只迁移名称、备注、官网链接 1、官网链接 2、API Key 和 API 请求地址，不再导入默认模型、模型列表/模型目录或上游 API 格式，避免跨应用导入覆盖 Codex 的默认模型、破坏 `modelCatalog` 一致性或踢掉目标应用已有模型配置。

需求来源：`/Users/tune/Downloads/cc-switch-cross-app-import-minimal-spec.md`（2026-12-19，完整覆盖第 1–7 节）。

# 背景与约束

- 当前实现位于 `src/utils/providerImport.ts`，读侧仍读取默认模型和 `meta.apiFormat`，写侧仍写入模型或模型容器，编辑侧会覆盖/删除目标模型字段。
- 实际问题是 Claude 的 `ANTHROPIC_MODEL` 导入 Codex 后覆盖顶层 `model`，但 Codex 供应商行的 `modelCatalog.models` 不含该模型，导致配置与模型目录不一致；编辑已有供应商时还会保留旧目录、制造同样问题。
- 本次只改前端导入映射、表单状态同步、导入弹窗文案和测试；不改后端模型目录生成逻辑、来源发现逻辑或 live 配置文件。
- 主工作区未跟踪文件 `scripts/clean-target.sh` 不属于本 change，必须保持不动。
- 当前工作区隔离方式为用户选择的 `current`，分支为 `main`；本 change 未获授权执行 commit、merge、push、tag 或清理 worktree。
- 结果输出按用户偏好只给摘要，不生成 HTML 讲解。
- 用户已确认 Q1 选择 A：Grok Build 自定义供应商保存时必须包含 `[models].default` 和对应 `[model.<name>]` 模型表，因此 Grok Build 保留目标应用的最小模型骨架；新增使用目标默认 `grok-4.7` 骨架，编辑保留原有 `profile` / `upstreamModel`，只覆盖请求地址和 API Key，绝不导入来源模型。其他目标应用仍严格不写模型字段。

# 范围

## 目录结构

### 修改

- `src/utils/providerImport.ts`：只读取 6 个导入字段；删除默认模型与上游格式读取/映射；新增模式只写地址和 Key，并移除 Codex 模板占位模型；编辑模式只覆盖地址和 Key，保留目标模型与扩展配置。
- `src/components/providers/forms/hooks/useProviderImportApply.ts`：不再传递默认模型和 `apiFormat`；同步 `websiteUrl2`；保留认证字段名与 `syncAppState` 机制。
- `src/components/providers/forms/ProviderImportEntry.tsx`：预览只列 6 个字段，增加官网链接 2，删除默认模型与上游格式提示，更新说明文案且不渲染 API Key 明文。
- `src/components/providers/forms/ProviderForm.tsx`、`GrokBuildProviderForm.tsx`、`PiProviderForm.tsx`、`ClaudeDesktopProviderForm.tsx`、`McodeProviderForm.tsx` 及实际使用 `useProviderImportApply` 的其他表单：清理 `applyApiFormat` 回调和相关模型同步逻辑。
- `src/i18n/locales/en.json`、`zh.json`、`zh-TW.json`、`ja.json`：更新 `providerImport.dialogDescription`、`providerImport.field.*`，删除不再渲染的 `providerImport.apiFormat*` 文案。
- `src/config/forkOnlyLocaleKeys.ts`：按更新后的 locale 差集同步 `providerImport.*` 键清单与统计注释。
- `tests/utils/providerImport.test.ts`、`tests/components/ProviderForm.crossAppImport.test.tsx`、`tests/components/ProviderImportEntry.test.tsx`：更新并补充本轮行为测试。
- `docs/comet/changes/cross-app-import-minimal-fields/specs/provider-cross-app-import/spec.md`：写入归档后的完整目标规格。

### 明确不建

- 不新增后端命令、数据库迁移或模型目录生成逻辑。
- 不新增来源应用发现配置或自动模型拉取逻辑。
- 不修改 `scripts/clean-target.sh`。

## Source coverage

覆盖边界：用户指定文档 `/Users/tune/Downloads/cc-switch-cross-app-import-minimal-spec.md` 全文第 1–7 节；文档中的目标版本 `a1ab26a15` 作为背景记录，当前实现以本工作区实际文件为准。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：§1 结论第 1–3 段、6 字段清单 | complete | 导入只迁移名称、备注、官网链接 1/2、API Key、请求地址；不再导入默认模型和上游格式；模型与格式由目标应用自行管理 | `spec.md`「导入字段与来源规则」「非迁移字段」 | A1、A2、A5 | covered | 当前有效需求 |
| S2：§1 风险列表、§2 背景与问题、实际案例 | complete | 解释为何不能覆盖模型/目录/格式，以及 Codex `model` 与 `modelCatalog` 不一致的根因 | `spec.md`「背景与行为不变量」 | A2、A3 | covered | 当前有效需求与问题定义 |
| S3：§2 当前实现位置 | complete | 记录 `providerImport.ts`、`useProviderImportApply`、`ProviderImportEntry` 的现状和改动边界 | `spec.md`「改动范围」 | A1、A2、A3、A4 | covered | 当前有效需求 |
| S4：§3.1 六字段表 | complete | `name`、`notes`、`websiteUrl`、`websiteUrl2`、`baseUrl`、`apiKey` 必须迁移，且 `websiteUrl2` 纳入导入 | `spec.md`「导入字段与来源规则」 | A1 | covered | 当前有效需求 |
| S5：§3.1 各来源应用 baseUrl/apiKey 规则 | complete | Claude、Codex 及其他应用沿用现有地址/Key 解析规则，不扩大来源范围 | `spec.md`「导入字段与来源规则」 | A1 | covered | 当前有效需求 |
| S6：§3.2 不迁移字段与禁止事项 | complete | 不导入默认模型、模型列表/目录、`meta.apiFormat`、其他默认配置和认证登录态；不自动拉取模型列表、不调用 `/v1/models` | `spec.md`「非迁移字段」「行为不变量」 | A2、A3、A5 | covered | 当前有效需求 |
| S7：§4.1 新增模式通用规则 | complete | 只写地址与 Key；使用目标自定义模板骨架；不写来源模型、不生成 `modelCatalog`、不写 `meta.apiFormat`；Codex 删除模板占位 `model` | `spec.md`「新增模式」 | A2 | covered | 当前有效需求 |
| S8：§4.1 各目标应用新增形状 | complete | Claude、Claude Desktop、Codex、Gemini/Agy、OpenCode/Mcode、OpenClaw/Hermes/Pi/OMP 各自只写地址/Key，不写模型 | `spec.md`「各目标应用新增形状」 | A2 | covered | 当前有效需求 |
| S9：§4.1 未列出的 Grok Build 目标 | complete | 文档未明确 Grok Build 在「不写任何模型字段」与后端必填模型表之间的取舍 | `spec.md`「Grok Build 例外」 | A2、A3 | covered | 用户已确认 Q1 选择 A：Grok Build 保留目标最小模型骨架，不导入来源模型 |
| S10：§4.2 编辑模式 | complete | 只覆盖 6 个字段中的配置部分；保留目标模型字段、模型目录/表、`meta.apiFormat`、其他 env/config/auth 键；来源无模型时不得删除目标模型 | `spec.md`「编辑模式」 | A3 | covered | 当前有效需求 |
| S11：§4.3 UI 预览与文案 | complete | 「本次将写入」只列 6 个字段；删除默认模型与上游格式提示；使用指定说明文案；不渲染 API Key 明文 | `spec.md`「导入弹窗」 | A4 | covered | 当前有效需求 |
| S12：§4.4 来源与入口不变 | complete | 来源筛选、无需代理/路由、不写 live 配置、导入后同步 6 字段等既有约束保持不变 | `spec.md`「导入入口与副作用边界」 | A5 | covered | 当前有效需求 |
| S13：§5.1 `providerImport.ts` 修改点 | complete | 类型、读取函数、删除导出、新增构建、编辑补丁、Codex 清空模板模型 | `spec.md`「映射与配置写入」 | A1、A2、A3 | covered | 当前有效需求 |
| S14：§5.2 `useProviderImportApply.ts` 修改点 | complete | 移除默认模型/`apiFormat` 传递，加入 `websiteUrl2`，保留认证字段与 `syncAppState` | `spec.md`「表单应用」 | A1、A3、A5 | covered | 当前有效需求 |
| S15：§5.3 `ProviderImportEntry.tsx` 修改点 | complete | `FieldKey` 改为 6 字段，删除 `apiFormatNote`/支持判断及 UI，更新预览 | `spec.md`「导入弹窗」 | A4 | covered | 当前有效需求 |
| S16：§5.4 各表单调用方 | complete | 移除 `applyApiFormat`；Codex 新增使用空目录、编辑保留 `codexCatalogModels`；不改 `codexAutoReviewModel` | `spec.md`「表单应用」「Codex 状态边界」 | A3、A5 | covered | 当前有效需求 |
| S17：§5.5 i18n 与 fork-only key | complete | 更新四种 locale 的说明和字段键，删除 `apiFormat*` 渲染，并同步 `forkOnlyLocaleKeys.ts` | `spec.md`「文案与本地化」 | A4 | covered | 当前有效需求 |
| S18：§5.6 测试更新 | complete | 更新三个指定测试文件，覆盖六字段、`websiteUrl2`、不导入模型/格式、编辑保留和 Key 不泄露 | `spec.md`「验证要求」 | A6 | covered | 当前有效需求 |
| S19：§6 验收 1（Claude → Codex 新增） | complete | 六字段正确写入表单；不写来源模型、不生成 `modelCatalog`、不跟随来源 `meta.apiFormat` | `spec.md`「验收场景 1」 | A1、A2 | covered | 当前有效需求 |
| S20：§6 验收 2（Claude → Codex 编辑） | complete | 只覆盖六字段中的配置；保留 `model`、`modelCatalog`、`[agents]`、其他 auth 键 | `spec.md`「验收场景 2」 | A3 | covered | 当前有效需求 |
| S21：§6 验收 3（任意来源到任意目标） | complete | 不写任何模型字段、模型目录或来源 API 格式；不写 live 配置；预览只显示六字段 | `spec.md`「验收场景 3」 | A2、A3、A4、A5 | covered | 当前有效需求；Grok Build 按 Q1 A 保留目标最小模型骨架，其余目标严格不写模型字段 |
| S22：§6 验收 4（检查命令） | complete | `pnpm typecheck`、指定 `pnpm test:unit` 命令、`pnpm format:check` 全部通过 | `spec.md`「验证要求」 | A6 | covered | 当前有效需求 |
| S23：§7 非目标全部条目 | complete | 不做完整 Claude→Codex 迁移、不自动拉取模型、不改后端模型目录、不改来源发现、不修历史数据 | `spec.md`「非目标」 | — | non-goal | 当前明确排除范围 |

# 非目标

- 不做 Claude → Codex 的完整配置迁移。
- 不自动拉取模型列表。
- 不修改后端模型目录生成逻辑（`src-tauri/src/codex_config.rs`）。
- 不修改跨应用导入的来源发现逻辑。
- 不处理已有历史供应商行的模型目录修复。
- 不写 live 配置文件；导入只改当前表单和保存后的供应商行。

# Open questions

- [resolved] Q1: Grok Build 自定义供应商的后端校验要求配置包含 `[models].default` 和对应 `[model.<name>]`。用户选择 A：Grok Build 保留目标最小模型骨架（新增目标默认 `grok-4.7`，编辑保留原有 `profile` / `upstreamModel`），只覆盖地址和 Key，不导入来源模型；其他目标应用不写模型字段。

# 验收示例

- A1: 导入读取与表单同步仅覆盖名称、备注、官网链接 1、官网链接 2、API Key、请求地址；`readImportableProviderFields` 不返回默认模型或 `apiFormat`，来源地址/Key 解析规则保持不变。
- A2: 新增模式只写目标应用的请求地址和 API Key，并使用可保存的目标模板骨架；不写来源默认模型、不写模型目录、不写 `meta.apiFormat`；Codex 清除模板占位 `model` 且不生成 `modelCatalog`；Grok Build 按 Q1 A 保留目标默认 `grok-4.7` 最小模型骨架，其他目标应用不写模型字段。
- A3: 编辑模式只覆盖导入范围内的字段；保留目标已有模型字段、模型表/模型目录、`meta.apiFormat`、其他环境变量/配置键/认证登录态；来源无模型时不删除目标模型；Codex 编辑保留 `modelCatalog` 且不改 `codexAutoReviewModel`；Grok Build 编辑保留原有 `profile` / `upstreamModel`，只更新地址和 Key。
- A4: 导入弹窗「本次将写入」只列出 6 个字段；不显示默认模型和上游格式提示；说明文案改为“仅迁移名称、备注、官网链接 1、官网链接 2、API Key 和请求地址。模型列表与上游 API 格式请在当前应用中自行获取或填写。”；不渲染 API Key 明文。
- A5: 来源发现与导入副作用保持不变：只列出已启用、有供应商且非当前应用的来源；不要求来源启用代理或路由；不写 live 配置文件；不自动拉取模型列表；不再调用 `applyApiFormat`。
- A6: 所有变更通过 `pnpm typecheck`、指定三个测试文件的 `pnpm test:unit` 命令和 `pnpm format:check`；测试覆盖六字段、`websiteUrl2`、不导入模型/格式、编辑保留目标配置和弹窗不泄露 API Key。
