# 目标

按上游同步质量审查报告完成前端行为/JSX 清理项：L-01、L-03、L-04、L-05、L-07、L-08（对应 FE-02、FE-06、FE-07、FE-08、FE-10、FE-11）。

- L-01：`ClaudeFormFields.tsx` 的格式兜底从仅 Copilot 放宽为通用 fallback（`!shouldShowSpeedTest && category !== "cloud_provider" && !isXaiOauthPreset && !isCodexOauthPreset`），使 official 非 Copilot 的 Claude 供应商仍显示「上游格式」、直连格式警告，避免思考档位成孤儿控件。
- L-03：`DatabaseUpgrade.tsx` 不再把当前版本伪装成「发现新版本 v<当前版本>」，点击「升级应用」后保持可升级状态/提示，不切到「升级也无法解决」；改写 8 个 locale 的 `dbUpgrade.updateAvailable` 为不带版本号的「前往发布页下载最新版本并重启」文案（无插值变量）。
- L-04：`ProviderList.tsx` 抽出 `testHandlerFor(provider)`，卡片与右键菜单共用同一 `shouldShowTestEntry` 门控；补右键菜单门控测试。
- L-05：`ProviderCard.tsx` 分支复用 `websiteLinksRow`，把重复三份的 displayUrl 按钮抽成 `displayUrlButton/renderDisplayUrlButton` 共用。
- L-07：`ClaudeFormFields.tsx` 表头 1M 一键勾选只对非空模型求值，空列表禁用表头；角色行改走 `handleRoleOneMChange`（同步显示名、遵守 Copilot 逐行禁用与空模型跳过）。
- L-08：`ClaudeFormFields.tsx` 将 `onQuickSetModels` 设为必填并删除不可达的 `else` 多字段写入分支；测试 helper 默认传入 mock 回调，既有用例按需覆盖。

# 背景

- 报告：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` L-01/03/04/05/07/08；证据 `evidence/review-frontend.md` FE-02、FE-06、FE-07、FE-08、FE-10、FE-11。
- 用户已授权自动完成剩余报告项；验收通过后自动归档、合并、推送并继续下一项。

# 范围

## Source coverage

| 来源条目 | 需要保留的内容 | 验收 ID | 覆盖状态 |
| --- | --- | --- | --- |
| S1：L-01（FE-02） | 非测速布局下 official 非 Copilot 也渲染一次 apiFormatControl 与直连警告；无重复控件 | A1 | covered |
| S2：L-03（FE-06） | 不再展示假版本号；点击升级后不切 incompatible；locale 8 语种 `dbUpgrade.updateAvailable` 同口径无版本占位符 | A2 | covered |
| S3：L-04（FE-07） | 卡片和右键菜单共用 `testHandlerFor` 门控；测试覆盖 official 等隐藏场景 | A3 | covered |
| S4：L05（FE-08） | 官网链接行与 displayUrl 按钮不再重复 JSX，行为/testid 不变 | A4 | covered |
| S5：L-07（FE-10） | 表头 1M 空模型不参与 every/some、无目标时禁用；角色行复用 handleRoleOneMChange 并跳过 Copilot 不可用项 | A5 | covered |
| S6：L-08（FE-11） | onQuickSetModels 必填、无 else 分支；ProviderForm 仍传入回调；测试与类型检查通过 | A6 | covered |

## 目录结构

### 修改
- `src/components/providers/forms/ClaudeFormFields.tsx`（L-01、L-07、L-08）
- `src/components/DatabaseUpgrade.tsx`（L-03）
- `src/i18n/locales/{en,zh,ja,zh-TW,de,ko,ru,tr}.json`（仅 `dbUpgrade.updateAvailable` 文案）
- `src/components/providers/ProviderList.tsx`（L-04）
- `src/components/providers/ProviderCard.tsx`（L-05）
- `tests/components/ClaudeFormFields.test.tsx`（A1/A5/A6 适配与新增）
- `tests/components/ProviderList.test.tsx`（L-04 右键门控断言）
- 新增 `tests/components/DatabaseUpgrade.test.tsx`（L-03 回归测试，若采用）

### 明确不建
- 不改后端 `check_app_update_available` 桩签名或其他调用方。
- 不改 `src/i18n/locales/` 中除 `dbUpgrade.updateAvailable` 之外的键；不改 `forkOnlyLocaleKeys.ts`。
- 不处理 L-02/L-06/L-09/L-11–L-14（另开 change）。

# 非目标

- 不删除 `dbUpgrade.incompatible*` 上游文案键或用不到的 locale 键；仅停止误用 incompatible 状态。
- 不为 L-01 改写上游格式选择器的布局/样式；只恢复可见性一致性。

# 约束

- 测试、typecheck、format:check、knip 必须通过；vitest 不传 `--maxWorkers`。
- `dbUpgrade.updateAvailable` 修改后 8 语种都不含 `{{version}}` 占位符，localeParity/localeCoverage 必须通过。
- 只改上述文件；保持现有 `data-testid="website-links"` 与按钮行为不变。

# 决策

- D1 L-03 将 `DatabaseUpgrade` 简化为 `checking/upgradable/error` 三态：启动检查无论结果或异常最终可升级（fork 无内置更新，统一引导发布页），点击「升级应用」保持 upgradable 并打开 releases；改写 `dbUpgrade.updateAvailable` 为无版本号文案。上游 `dbUpgrade.incompatible*` 键保留在 locale 中不删。
- D2 L-08 测试 helper 默认 `onQuickSetModels: vi.fn()`，避免大范围改动用例结构；移除旧的不可达 else 分支依赖。
- D3 L-07 表头切换只对非空模型调用 `handleRoleOneMChange`，启用模式下跳过 `copilotLacksOneM` 行，禁用模式允许取消已勾选标记。

# Open questions

（无。）

# 验收示例

- A1: `ClaudeFormFields` 在 `category="official"`、`isCopilotPreset=false`、`shouldShowSpeedTest=false` 时，classic/stack 都恰好出现一个「上游格式」combobox；直连提示条件满足时显示警告；思考档位不再无格式控件陪伴。
- A2: `DatabaseUpgrade` 初始/检查后显示不带版本号的发布页引导；点击「升级应用」调用 `open_external` 后仍不出现「升级也无法解决」；8 个 locale 的 `dbUpgrade.updateAvailable` 均无 `{{version}}`；locale 测试通过。
- A3: `ProviderList` 右键 official / 非 claude、codex 应用的「连通性检查」菜单项与卡片门控一致；存在针对右键菜单的测试。
- A4: `ProviderCard` 中 `websiteLinksRow` 与 displayUrl 按钮各只有一处 JSX 实现；现有官网链接测试通过。
- A5: 1M 表头在角色行为空时仍可在全选/取消间切换；无可见模型时禁用；Copilot 不可用模型不被表头强制加 `[1m]`；相关测试通过。
- A6: `onQuickSetModels` 类型必填，`ClaudeFormFields.tsx` 无 `else` 多字段写入分支；`pnpm typecheck` 与 ClaudeFormFields 测试通过。
