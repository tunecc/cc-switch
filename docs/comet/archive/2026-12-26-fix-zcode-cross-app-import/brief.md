# 目标

修复上游同步质量审查报告 H-02：ZCode 表单的跨应用导入入口正常显示，但映射层没有 zcode 分支，导致新建表单导入后已填字段被清空、编辑表单导入静默不生效。修复后 ZCode 能从其他应用正确导入请求地址与密钥，且任何未覆盖的 `ProviderFormFull` 应用都不会再出现“入口可用但静默丢失数据”。

# 背景

- 审查报告：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` §3.1 H-02、§10 第 1 条。
- 现状：`src/components/providers/forms/ProviderForm.tsx` 的 `syncAppState` 只有 codex / gemini / agy / opencode / openclaw / hermes 分支，没有 zcode；`src/utils/providerImport.ts` 的 `buildImportedSettingsConfig` / `patchImportedSettingsConfig` 对未覆盖 appId 走 default 返回 `{}` / 原样；导入入口对所有走 `ProviderFormFull` 的 appId 无条件渲染（`ProviderForm.tsx:2973`、`:3004-3008`）。
- H-02 已用临时 jsdom 用例复现（报告 `evidence/repro-zcode-import.test.tsx.txt`、`repro-zcode-import.out.txt`）：新建表单导入后名称与请求地址被清空且无法提交；编辑表单 ZCode 配置原样不动，只有顶部名称被换成来源供应商名称。

# 范围

## Source coverage

覆盖边界：审查报告 H-02 条目（§3.1 与 §10 第 1 条）及其直接引用的证据描述。报告其余问题不在本 change 范围内。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：报告 §3.1 H-02 标题与复现（`report.md:76-82`） | complete | 新建表单导入后已填名称/请求地址被清空且无法提交；编辑表单导入后地址/密钥不生效但名称被换 | 无独立 Spec，行为见本 brief 验收项 | A1、A2 | covered | 当前有效缺陷 |
| S2：报告 §3.1 H-02 证据与根因（`report.md:79`） | complete | `syncAppState` 无 zcode；`providerImport.ts` default 分支；入口对所有 `ProviderFormFull` appId 渲染；对照 `McodeProviderForm.tsx` 的 dsh 隐藏入口 | 无独立 Spec | A1、A3 | covered | 当前有效缺陷 |
| S3：报告 §3.1 H-02 建议（`report.md:85`） | complete | 补 zcode 映射并在 `syncAppState` 调 `resetZcodeState`；`buildImportedSettingsConfig` 对未覆盖应用返回 `null` 由调用方拒绝；加测试覆盖每个走 `ProviderFormFull` 的 appId | 无独立 Spec | A1、A2、A3 | covered | 具体取舍见 D2 |
| S4：报告 §10 第 1 条（`report.md:553`） | complete | 作为第一批修复，用户可见、已复现、修法明确（补映射或隐藏入口 + 测试） | 无独立 Spec | A1–A4 | covered | 已由用户选定为首批修复 |

## 目录结构

### 修改

- `src/utils/providerImport.ts`：新增 ZCode 的读写与配置映射；对没有显式映射的 appId 返回 `null`（拒绝导入）；提供供入口判断的映射支持集合（或等价 helper）。
- `src/components/providers/forms/ProviderForm.tsx`：`syncAppState` 增加 zcode 分支（新建/编辑分别同步 `useZcodeFormState`）；未覆盖 appId 不渲染导入入口，导入返回 `null` 时不重置名称/字段并给出提示。
- `src/components/providers/forms/hooks/useProviderImportApply.ts`：处理映射拒绝（`null`）时直接返回，不修改表单状态。
- `tests/utils/providerImport.test.ts`：zcode 读写/重建/就地覆盖单测；未覆盖 appId 返回 `null` 的单测。
- `tests/components/ProviderForm*.test.tsx`（或现有导入/表单测试文件）：ZCode 新建与编辑模式导入回归测试；枚举走 `ProviderFormFull` 的 appId 的“有映射 / 无入口”覆盖测试。

### 明确不建

- 不改 `src-tauri/`、不改 ZCode 后端协议与预设数据。
- 不处理报告其余问题（H-01、M-01 等另开 change）。

# 非目标

- 不修复报告里 H-02 以外的条目。
- 不重构 ZCode 表单本身（`useZcodeFormState` / `ZCodeFormFields`）的既有行为。
- 不改变其他应用已有的跨应用导入行为与映射。

# 约束

- 本 change 只做 H-02 修复与对应测试。
- 需要跑 `pnpm typecheck`、`pnpm format:check`、`pnpm knip` 和相关 vitest 用例；不得削弱既有测试。
- 不 push / tag / merge，交付方式由用户决定。

# 决策

- D1 首批修复 = H-02（用户已选定）。
- D2 修法 = 补 ZCode 映射 + 未覆盖 appId 通用兜底（用户已确认）：ZCode 支持跨应用导入，未覆盖应用返回 `null` 拒绝并隐藏入口。

# Open questions

（无。）

# 验收示例

- A1: ZCode 新建表单导入：从任意已支持来源应用选择供应商并导入后，请求地址与密钥写入 ZCode 配置的 `options.baseURL` / `options.apiKey`，身份字段（名称/备注/官网链接）与来源一致，表单字段可见且可正常提交（不再清空已填字段或无法提交）。
- A2: ZCode 编辑表单导入：只覆盖导入范围内的 `options.baseURL` / `options.apiKey` 与身份字段（name / notes / websiteUrl / websiteUrl2），保留 `kind`、`models`、`enabled`、`source`、其它 `options` 字段与顶层扩展键；导入的地址/密钥在表单中生效可见。
- A3: 未覆盖 appId 通用兜底：`buildImportedSettingsConfig` / `patchImportedSettingsConfig` 对无显式映射的 appId 返回 `null`，`useProviderImportApply` 不修改任何表单字段；未覆盖应用不显示导入入口；有一条测试枚举所有走 `ProviderFormFull` 的 appId，保证其要么有映射、要么不显示入口。
- A4: 相关单测、`pnpm typecheck`、`pnpm format:check`、`pnpm knip` 通过，未削弱既有测试。
