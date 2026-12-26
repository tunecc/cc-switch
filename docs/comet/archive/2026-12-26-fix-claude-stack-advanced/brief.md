# 目标

修复上游同步质量审查报告 M-01：Claude 表单 Stack 布局的高级区被误加了模型选择器门控（`shouldShowModelSelector && !isCopilotPreset`），与上游 v4.0.62 的 `!isCopilotPreset` 不一致。恢复上游条件与注释，并补回归测试锁定该行为。

# 背景

- 审查报告：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` §3.1 M-01（`report.md:89-94`）、§10 第 3 条（`report.md:555`）。
- 现状：`src/components/providers/forms/ClaudeFormFields.tsx:1380-1381` 的 Stack 布局高级区条件为 `shouldShowModelSelector && !isCopilotPreset`，上游 v4.0.62 同位置为 `!isCopilotPreset`（上游同文件 Stack 分支只排除 Copilot，因为高级区只有 UA 和请求覆盖，与模型选择器无关）。`shouldShowModelSelector` 来自 `src/components/providers/forms/ProviderForm.tsx:3103`（`category !== "official"`）。
- 来历：v4.0.9 轮重排 Stack 布局嵌套时，重放 `chore: fix CI/release failures from the v4.0.1 sync` 提交把条件和注释一起改错，v4.0.9-1 起每个版本都带着。
- 影响：Advanced 区包含完整 URL 开关与自定义 UA / 请求头体覆盖；条件被误加门控后，满足 `shouldShowModelSelector === false` 的 Stack 布局场景整块高级区消失。上游经典布局高级区本身以 `shouldShowModelSelector` 门控且包含模型选择器，不在本次修改范围内。

# 范围

## Source coverage

覆盖边界：审查报告 §3.1 M-01 条目与 §10 第 3 条，以及报告引用的同文件上游 v4.0.62 对照。报告其余问题不在本 change 范围内。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：报告 §3.1 M-01 证据与影响（`report.md:91`、`93`） | complete | 条件为 `shouldShowModelSelector && !isCopilotPreset`，上游 v4.0.62 为 `!isCopilotPreset`；块内是完整 URL 开关、自定义 UA / 请求头体覆盖，与模型选择器无关；官方类在聚合（Stack）布局编辑时高级区消失 | 无独立 Spec，行为见本 brief 验收项 | A1、A2 | covered | 当前有效缺陷 |
| S2：报告 §3.1 M-01 建议（`report.md:94`） | complete | 恢复上游条件与注释；补一条 `category === "official"` + `variant === "stack"` 能看到 `providerForm.advancedOptionsToggle` 的回归测试 | 本 brief 验收项 A1、A2 | A1、A2 | covered | 按建议直接实施 |
| S3：报告 §10 第 3 条（`report.md:555`） | complete | M-01 Stack 高级区门控：一行条件 + 一条回归测试 | 本 brief 验收项 A1–A3 | A1、A2、A3 | covered | 用户选定当前处理 |

## 目录结构

### 修改

- `src/components/providers/forms/ClaudeFormFields.tsx`：Stack 布局高级区条件恢复为上游 `!isCopilotPreset`，注释恢复为上游原文（仅 Copilot 转发跳过 UA/请求覆盖）。
- `tests/components/ClaudeFormFields.test.tsx`：新增回归测试，覆盖 `category="official"` + `shouldShowModelSelector=false` + `variant="stack"` 时仍能看到 `providerForm.advancedOptionsToggle`，并确认 Copilot 预设在 Stack 下仍不显示该高级区。

### 明确不建

- 不改 `ProviderForm.tsx` 的 `shouldShowModelSelector` 计算、`useStackLayout` 条件或经典布局（`variant === "classic"`）的高级区门控。
- 不改其他表单（Codex、Agy、Kimi、Pi 等）的布局逻辑。
- 不处理报告其余条目（M-02、M-07 等另开 change）。

# 非目标

- 不重构 Claude 表单整体布局或模型选择器逻辑。
- 不调整高级区内部字段（完整 URL、自定义 UA、请求头/请求体覆盖）的行为与顺序。
- 不处理报告其他问题。

# 约束

- 本 change 只做 M-01 修复与回归测试。
- 需要运行相关前端测试、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`；不得削弱既有测试。
- 不 push / tag / merge，交付方式由用户决定。

# 决策

- D1 完全按上游 v4.0.62 恢复 Stack 布局高级区条件与注释，不额外增加判断。
- D2 回归测试直接针对 `ClaudeFormFields` 组件传入 `variant="stack"` / `category="official"` / `shouldShowModelSelector={false}`，因为 `ProviderForm` 的 `useStackLayout` 当前排除 `category === "official"`，直接在组件层测试才能锁定该条件不再被误加。

# Open questions

（无。）

# 验收示例

- A1: `src/components/providers/forms/ClaudeFormFields.tsx` 的 Stack 布局高级区条件恢复为 `!isCopilotPreset`（不再包含 `shouldShowModelSelector &&`），注释与上游 v4.0.62 一致；Copilot 预设在 Stack 布局下仍不显示高级区。
- A2: `tests/components/ClaudeFormFields.test.tsx` 新增回归测试：`category="official"`、`shouldShowModelSelector={false}`、`variant="stack"` 时能看到 `providerForm.advancedOptionsToggle`；Copilot 预设在 Stack 下看不到该按钮。
- A3: 相关测试（至少 `ClaudeFormFields.test.tsx` 与 `ProviderForm.stackModels.test.tsx`）、`pnpm typecheck`、`pnpm format:check`、`pnpm knip` 通过，未削弱既有测试。
