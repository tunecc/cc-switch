# 目标

修复上游同步质量审查报告 M-02：模型快捷切换工具层仍沿用上游 v4.0.13 之前的旧规则，把 Haiku 的 1M 标记当作特例剥离。让 `CLAUDE_MODEL_FIELDS` / `CLAUDE_ONE_M_TOGGLE_FIELDS` 包含 `ANTHROPIC_DEFAULT_HAIKU_MODEL`，删除 Haiku 特例，同步更新锁死旧规则的测试。

# 背景

- 审查报告：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` §3.1 M-02（`report.md:97-101`）、§10 第 5 条（`report.md:557`）。
- 现状：`src/utils/providerModelUtils.ts:57-65` 的 `CLAUDE_MODEL_FIELDS` 不含 Haiku，另有 `CLAUDE_HAIKU_FIELD` 特例；`applyModelToSettings`（`:279-285`）所有主字段按 `withOneM` 写标记，但 `env[CLAUDE_HAIKU_FIELD] = base;` 恒写 base；`CLAUDE_ONE_M_TOGGLE_FIELDS`（`:76-83`）不含 Haiku，`setClaudeOneMInSettings`（`:330-346`）翻转 1M 标记时跳过 Haiku。文件内注释（`:57`、`:76`、`:233`、`:279-285`、`:327`）固化了旧规则。
- 上游 `3d46e06cf`（v4.0.13）已允许 Haiku 声明 1M；fork 表单已跟上（`src/components/providers/forms/ClaudeFormFields.tsx:835-836` 注释与 `useModelState.ts:31-39` 一键设置把 Haiku 与其他角色同等处理）。fork 工具层写于 2026-08-19，v4.0.15 轮带入上游改动时没有回头改。
- 测试锁死旧规则：`src/utils/providerModelUtils.test.ts:288-300`（withOneM=true 时断言 Haiku 不带标记）、`:336-351`（“marks the five main fields but never HAIKU”）、`:463-488`（“enable appends [1m] to the five 1M-capable fields” 断言 Haiku 不动）；`tests/components/ClaudeFormFields.test.tsx:475` 标题仍写“Haiku 剥离 1M 标记”（断言实际已期望保留）。
- 影响：用户在表单给 Haiku 勾选 1M 后，回主页用徽章快捷切换一次模型（`applyModelToSettings`）或切换 1M（`setClaudeOneMInSettings`），Haiku 的 `[1m]` 被静默剥掉；同一份配置两个入口结果不同。

# 范围

## Source coverage

覆盖边界：审查报告 §3.1 M-02 证据、影响与建议，以及 §10 第 5 条；报告其余问题不在本 change 范围内。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：报告 §3.1 M-02 证据与影响（`report.md:97-100`） | complete | fork 工具层 `providerModelUtils.ts` 的 Haiku 特例；测试 `providerModelUtils.test.ts:336` 与 `ClaudeFormFields.test.tsx` 锁死旧规则；上游 v4.0.13 已允许 Haiku 1M，fork 表单已跟上；快捷切换会静默剥掉 Haiku 的 `[1m]` | 无独立 Spec，行为见本 brief 验收项 | A1、A2 | covered | 当前有效缺陷 |
| S2：报告 §3.1 M-02 建议（`report.md:101`） | complete | 让 `CLAUDE_MODEL_FIELDS` / `CLAUDE_ONE_M_TOGGLE_FIELDS` 包含 Haiku 字段，删除特例，同步改 4 条测试 | 本 brief 验收项 A1、A2 | A1、A2 | covered | 按建议直接实施 |
| S3：报告 §10 第 5 条（`report.md:557`） | complete | M-02 Haiku 1M：改一处实现与若干测试 | 本 brief 验收项 A1–A3 | A1、A2、A3 | covered | 用户选定当前处理 |

## 目录结构

### 修改

- `src/utils/providerModelUtils.ts`：`CLAUDE_MODEL_FIELDS` 与 `CLAUDE_ONE_M_TOGGLE_FIELDS` 加入 `ANTHROPIC_DEFAULT_HAIKU_MODEL`；删除 `CLAUDE_HAIKU_FIELD` 常量与 `env[CLAUDE_HAIKU_FIELD] = base;` 特例；更新相关注释（模型字段说明、1M 字段说明、`applyModelToSettings` 与 `setClaudeOneMInSettings` 文档注释），Haiku 与其他模型字段遵循同一 `withOneM` / 标记翻转规则，显示名仍写 base。
- `src/utils/providerModelUtils.test.ts`：同步更新 3 条锁旧规则的测试（withOneM=true 与 setClaudeOneMInSettings 均覆盖 Haiku 带 `[1m]`；显示名测试断言 Haiku 模型带标记、显示名写 base；disable 用例覆盖 Haiku 标记可被剥离）。
- `tests/components/ClaudeFormFields.test.tsx`：把“一键设置把兜底模型写入全部角色，Haiku 剥离 1M 标记”标题改为保留 1M 标记（断言已如此），确保无锁旧规则的标题/注释。

### 明确不建

- 不改 `src/components/providers/forms/ClaudeFormFields.tsx`、`useModelState.ts` 或其它表单（它们已经按上游 v4.0.13 支持 Haiku 1M）。
- 不改 `applyModelToSettings` 对 codex / grokbuild / gemini 的逻辑，不改快捷切换 UI 或徽章展示逻辑。
- 不处理报告其余条目（M-03 另开 change；M-08 locale 等）。

# 非目标

- 不改 `ClaudeFormFields` 一键设置与角色行的既有行为（仅同步测试标题）。
- 不改 `extractModelBadgeForProvider` / `getCurrentModel` 等读取逻辑（strip 展示语义不变）。
- 不重构模型快捷切换模块或新增配置字段。

# 约束

- 本 change 只修 M-02 的工具层规则、注释与相关测试。
- 需要运行相关 vitest（至少 `src/utils/providerModelUtils.test.ts`、`tests/components/ClaudeFormFields.test.tsx`，以及使用 `providerModelUtils` 的既有测试）、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`；不得削弱既有测试。
- 不 push / tag / merge，交付方式由用户决定。

# 决策

- D1 完全对齐上游 v4.0.13 语义：Haiku 与 Sonnet / Opus / Fable / ANTHROPIC_MODEL / SUBAGENT 一样，`withOneM=true` 时写 `[1m]`，`setClaudeOneMInSettings` 开/关时翻 1M 标记；显示名字段仍始终写剥离后的 base。
- D2 删除 `CLAUDE_HAIKU_FIELD` 常量与特例，不保留分支；Haiku 字段按角色顺序加入 `CLAUDE_MODEL_FIELDS` 与 `CLAUDE_ONE_M_TOGGLE_FIELDS`。
- D3 测试按新规则修改并加强：`withOneM=true` 断言 Haiku 带 `[1m]`；`setClaudeOneMInSettings` enable/disable 都覆盖 Haiku 标记；`ClaudeFormFields.test.tsx` 标题改为“Haiku 保留 1M 标记”。

# Open questions

（无。）

# 验收示例

- A1: `src/utils/providerModelUtils.ts` 中 `ANTHROPIC_DEFAULT_HAIKU_MODEL` 同时在 `CLAUDE_MODEL_FIELDS` 与 `CLAUDE_ONE_M_TOGGLE_FIELDS` 中，`CLAUDE_HAIKU_FIELD` 与 `env[CLAUDE_HAIKU_FIELD] = base;` 已删除，相关注释不再声称 Haiku 例外/不参与 1M；`applyModelToSettings("claude", settings, model, { withOneM: true })` 给 Haiku 写 `${model}[1m]`，`withOneM: false` 写 base，`ANTHROPIC_DEFAULT_HAIKU_MODEL_NAME` 仍写 base；`setClaudeOneMInSettings` 给 Haiku 加/剥 `[1m]` 且保留 base。
- A2: `src/utils/providerModelUtils.test.ts` 覆盖 Haiku 在 `withOneM=true` 带 `[1m]`、显示名仍为 base、`setClaudeOneMInSettings` enable/disable 翻转 Haiku 标记；`tests/components/ClaudeFormFields.test.tsx` 不再有“Haiku 剥离 1M 标记”旧标题/断言；其余既有断言保持。
- A3: 相关 vitest（`src/utils/providerModelUtils.test.ts`、`tests/components/ClaudeFormFields.test.tsx` 及相关快捷切换测试）、`pnpm typecheck`、`pnpm format:check`、`pnpm knip` 通过；diff 仅涉及工具层与测试。
