# 目标

按上游同步质量审查报告 M-08 清理 locale 死键并重算 fork 专属键清单：

- 从 `en` / `zh` / `ja` / `zh-TW` 删除 292 个已无代码引用的 fork-only 键（报告口径的 272 个死键 + 20 个被 `locale_refs.py` 子串匹配误判为在用的键）。
- 将 `src/config/forkOnlyLocaleKeys.ts` 的 `FORK_ONLY_LOCALE_KEYS` 从 397 条精简为 105 个真正被 `src` 引用的键（100 个源码字面量引用 + 5 个 `ConnectivityDetailDialog.tsx:67` 动态拼接的 `connectivityTest.*` 键）。
- 修正 `forkOnlyLocaleKeys.ts` 注释中与事实不符的陈述（L-10），并移除不实的 `FORK_REMOVED_LOCALE_KEYS`（声称 5 个 `streamCheck.*` 键“fork 有意不含”，实际 8 个语种文件里都存在且是上游键）。
- 同时删除 L-15 的 16 个更新域孤儿文案键（均为上游键，无代码引用；用户已在 Shape 确认纳入）。

不改任何生产逻辑、不补译、不改写上游键文案。

# 背景

- 审查报告：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md`。
  - M-08：`report.md:138-150`。HEAD `en.json` 相对上游 `v4.0.62` 多出 397 个叶键，其中报告统计 272 个无引用（270 个上游早已删除的旧键 + 2 个 fork 自有已不用的 `provider.batchConnectivityTest`、`provider.batchConnectivityStop`），125 个在用；`FORK_ONLY_LOCALE_KEYS` 把 397 个全部登记为 fork 专属，`localeParity.test.ts` / `localeCoverage.test.ts` 对清单内键豁免全部一致性校验。
  - 来源证据：`evidence/locale-refs.out`（`literal never-upstream 101`、`literal upstream-deleted 19`、`unreferenced never-upstream 7`、`unreferenced upstream-deleted 270`）、`evidence/locale-check.out`（fork/上游叶键数量、各语种 fork 键数量、`FORK_REMOVED` 实际情况）。
  - L-10：`report.md:206`，`:23-24` 声称 `providerForm.requiredFields` 仍被 Grok Build 表单使用（实际无引用），`:6-7` 的 `streamCheck.*` 说明失真；建议随 M-08 修正。
  - L-15：`report.md:211`，更新域孤儿键 `autoUpdate.*` 11 个、`settings.updating` / `settings.portableUpdateHint` / `settings.updateFailed`、`dbUpgrade.preparing` / `dbUpgrade.downloading` 共 16 个，无代码引用，均为上游 v4.0.62 en 中存在的上游键；证据 `evidence/review-frontend.md:345-353`（FE-18）建议随 L-02 / FE-05 一起清理。
  - §10 第 6 条（`report.md:558`）：M-08 按 `locale_refs.py` 口径重算清单，删除死键，同时修 L-10、L-15。
  - §11 已知限制（`report.md:565`）：locale “未引用”是静态字面量判断；除 `connectivityTest.*` 5 个动态键外，更隐蔽的动态用法可能被误判为未引用。
- 当前事实核对（HEAD `e1aebcf0a`）：
  - 397 个 fork-only 键中，`src` 内精确引用的只有 100 个（94 个 `t()` 字面量调用 + 6 个 `ProviderImportEntry.tsx` 的 `key:` 字段），加上 `ConnectivityDetailDialog.tsx` 的 5 个动态 `connectivityTest.*` 键，共 105 个。
  - 其余 292 个中，272 个与报告一致；另外 20 个是 `locale_refs.py` 用子串包含判引用的假阳性：`codexConfig.editCommonConfig`、`geminiConfig.editCommonConfig`（仅在测试正则中）、`hermes.memory.overLimit`、`pi.prompts.configured`、`pi.prompts.stopUsing`、`pi.prompts.templateDeleted`、`pi.prompts.usePrompt`、`prompts.edit`、`prompts.empty`、`prompts.import`、`providerModel.applied`、`sessionManager.clearSelection`、`sessionManager.delete`、`sessionManager.noSessions`、`sessionManager.resume`、`sessionManager.selectSession`、`sessionManager.sourcePath`、`settings.claudeConfigDir`、`settings.codexConfigDir`、`settings.piConfigDir`（仅在测试属性访问中）。它们在 `src` 中没有精确键引用。
  - 复核所有 `t(\`prefix.${...}\`)` 动态模板：fork-only 键只可能被 `connectivityTest.${key}` 命中（实际 key 仅 `requestUrl`、`requestHeaders`、`requestBody`、`responseHeaders`、`responseBody` 5 个）；`claudeConfig.${key}` 只传入 `hideAttribution` / `disableAutoUpgrade` / `disableAutoModeServer` 3 个上游键；`providerForm.partnerPromotion.${key}` 的现有预设值不包含 `everyapi` / `vapi`。
  - 死键只存在于 `en` / `zh` / `ja` / `zh-TW` 四个语种文件（各 292 个）；`de` / `ko` / `ru` / `tr` 没有 fork-only 键（回退英文）。
  - `FORK_REMOVED_LOCALE_KEYS` 5 个 `streamCheck.*` 键在 8 个语种文件和上游 v4.0.62 en 中都存在，且 `src`/`tests` 无引用；当前它们仅被这个集合豁免校验。
  - `FORK_ONLY_LOCALE_KEYS` 当前 397 条，与实测 fork-only 完全一致；除 `provider.addProviderTip` 外 ja/zh-TW 缺 `providerForm.quickSetSuccessWithReview`（`tests/config/addProviderEntryCopy.test.ts` 明确要求 `provider.addProviderTip` 只维护 en/zh，其余语种为 `undefined`）。
- 影响：en/zh 各带 292 个无引用键，ja/zh-TW 同样膨胀；一致性测试对全部 397 个键豁免，掩盖未来 fork 键漏译或死键回流。

# 范围

## Source coverage

覆盖边界：审查报告 M-08、L-10，以及 §10 第 6 条中明确同时修复的 L-15（用户已确认）；M-08 的“其它 locale 问题”只处理 `FORK_REMOVED_LOCALE_KEYS` 失真，不补译、不改写上游键。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：报告 M-08（`report.md:138-150`）、证据 `locale-refs.out`、`locale-check.out` | complete | 397 个 fork-only 键中 270 个上游已删无引用 + 2 个 fork 自有已不用为死键；125 个在用（120 字面量 + 5 动态 `connectivityTest.*`）；死键分布 en/zh/ja/zh-TW；清单只保留真正在用的键，parity 只豁免新清单 | 本 brief 验收 A1–A4 | A1、A2、A3、A4 | covered | 按更严格的精确引用口径复核后，实际在用 105、待删 292（比报告多识别 20 个子串假阳性），待用户确认 |
| S2：报告 M-08 建议（`report.md:150`） | complete | `FORK_ONLY_LOCALE_KEYS` 只保留真正在用的约 125 个；`localeParity.test.ts` / `localeCoverage.test.ts` 只豁免这些键 | 本 brief 验收 A1–A4 | A1、A2、A3、A4 | covered | 清单与豁免函数同源，收窄 `FORK_ONLY_LOCALE_KEYS` 即自动收窄测试豁免 |
| S3：报告 L-10（`report.md:206`） | complete | `forkOnlyLocaleKeys.ts` 注释修正：`providerForm.requiredFields` 并非仍在使用（已无引用）；`streamCheck.*` 并非 fork 有意不含 | 本 brief 验收 A3、A4 | A3、A4 | covered | 随清单重算一起重写头部注释 |
| S4：报告 L-15（`report.md:211`）、FE-18（`review-frontend.md:345-353`） | complete | 16 个更新域孤儿键（`autoUpdate.*` 11 个、`settings.updating` / `settings.portableUpdateHint` / `settings.updateFailed`、`dbUpgrade.preparing` / `dbUpgrade.downloading`）无引用且都是上游键；FE-18 建议随 L-02/FE-05 清理，§10 第 6 条写随 M-08 同时修 L-15 | 本 brief 验收 A5 | A5 | covered | 用户已在 Shape 确认在本 change 一并从 8 个语种删除这 16 个键 |
| S5：报告 §10 第 6 条（`report.md:558`） | complete | 按 `locale_refs.py` 口径重算清单、删除死键，同时修 L-10、L-15 | 验收 A1–A5 | A1–A5 | covered | L-15 已确认纳入，A5 生效 |
| S6：报告 §11 已知限制（`report.md:565`） | complete | “未引用”是静态字面量判断，动态拼接需人工确认；目前只确认 `connectivityTest.*` 5 个键 | 本 brief 验收 A4 | A4 | covered | 已复核全部 `t(\`prefix.${...}\`)` 动态模板，无其它 fork-only 动态键 |
| S7：报告 M-08 “其它 locale 问题”（`report.md:147`） | complete | ja/zh-TW 缺 `provider.addProviderTip`、`providerForm.quickSetSuccessWithReview`；de/ko/ru/tr 无 fork 键回退英文；fork 改写 3 个上游键（`provider.connectivityCheck`、`settings.general.trayStyleHelp`、`tutorial.add.body`） | — | — | out-of-scope（仅处理 `FORK_REMOVED` 失真） | `provider.addProviderTip` 只维护 en/zh 有测试明确约束；补译与改写上游文案不属于死键清理，记录为已知限制 |

## 目录结构

### 修改

- `src/i18n/locales/en.json`、`zh.json`、`ja.json`、`zh-TW.json`：删除 292 个无引用 fork-only 叶键，再从 8 个语种删除对应 16 个 L-15 更新域孤儿键（空父对象一并清理），保持其余键值与 JSON 格式不变。
- `src/config/forkOnlyLocaleKeys.ts`：`FORK_ONLY_LOCALE_KEYS` 改为 105 条（按字母序、仅保留 `src` 精确引用键 + 5 个 `connectivityTest.*` 动态键）；删除 `FORK_REMOVED_LOCALE_KEYS` 及 `isForkLocaleKeyExempt` 对它的引用（函数只检查 `FORK_ONLY_LOCALE_KEYS`）；重写头部注释，修正 L-10 的失真陈述并记录本轮重算口径与结果。
- `src/i18n/locales/de.json`、`ko.json`、`ru.json`、`tr.json`：按 L-15 删除 16 个更新域孤儿键。
- `tests/config/localeParity.test.ts`、`tests/config/localeCoverage.test.ts`、`tests/config/addProviderEntryCopy.test.ts`：仅当清单/注释变化导致需要调整时更新；不削弱现有断言。

### 明确不建

- 不改 `src` 下任何业务组件/逻辑，不改 `ConnectivityDetailDialog.tsx`、`ProviderImportEntry.tsx`。
- 不补译 ja/zh-TW 的 `providerForm.quickSetSuccessWithReview` 或 `provider.addProviderTip`；不给 de/ko/ru/tr 新增 fork 键。
- 不改写 `provider.connectivityCheck`、`settings.general.trayStyleHelp`、`tutorial.add.body` 的文案。
- 不处理 L-02 / FE-05 的更新 UI 死分支代码（L-15 只清理 locale 孤儿键）。

# 非目标

- 不移除更新链路代码或重构 `UpdateContext` / `updater.ts`（L-02）。
- 不改变任何界面的运行时文案、回退语言或插值变量。
- 不引入新的 lint/生成脚本或 CI 规则。

# 约束

- 死键删除必须以 `src` 内真实引用为准（精确引用 + 已确认的 `connectivityTest.*` 动态键）；保留 `tests/config/addProviderEntryCopy.test.ts` 对 `provider.addProviderTip` 的豁免断言。
- 所有 locale JSON 保持合法、无重复键、无空父对象残留；不触碰 105 个在用键的翻译内容。
- 需要运行 locale 相关检查：`pnpm exec vitest run tests/config/localeParity.test.ts tests/config/localeCoverage.test.ts tests/config/addProviderEntryCopy.test.ts`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`；不得削弱既有测试。
- 不 push / tag / merge，交付方式由用户决定。

# 决策

- D1 重算清单采用精确引用口径：100 个字面量引用键 + 5 个 `connectivityTest.*` 动态键 = 105 个保留键；比报告的约 125 少 20 个子串假阳性（用户已在 Shape 确认）。
- D2 `FORK_REMOVED_LOCALE_KEYS` 整体删除：5 个 `streamCheck.*` 键实际存在且是上游键，改由普通 parity 校验覆盖；注释改为事实描述。
- D3 不补译 ja/zh-TW、不改写 3 个上游键文案；`provider.addProviderTip` 只维护 en/zh 的现有测试约定保留。
- D4 L-15 的 16 个更新域孤儿上游键在本 change 一并从 8 个语种删除（用户已在 Shape 确认）。
- D5 用户已在 Shape 确认：保留清单采用精确口径 105 个（删除 292 个键）；整体移除 `FORK_REMOVED_LOCALE_KEYS`，5 个 `streamCheck.*` 键按普通上游键校验。

# Open questions

（无。用户已在 Shape 确认上述 D1–D5，并确认进入 Build。）

# 验收示例

- A1: `en` / `zh` / `ja` / `zh-TW` 中不再存在上述 292 个死键（每语种各删 292 个）；`de` / `ko` / `ru` / `tr` 不参与 292 个 fork 死键清理（仅按 A5 从这 4 个语种删除 16 个 L-15 孤儿键）；所有 locale JSON 可被 `JSON.parse`，无重复键，原有在用的 105 个 fork 键文案不变。
- A2: `FORK_ONLY_LOCALE_KEYS` 恰好包含 105 个键（与 `src` 精确引用键 + `connectivityTest.requestUrl` / `requestHeaders` / `requestBody` / `responseHeaders` / `responseBody` 一致），不再包含 292 个死键；`isForkLocaleKeyExempt` 只对 `FORK_ONLY_LOCALE_KEYS` 返回 true。
- A3: `forkOnlyLocaleKeys.ts` 不再包含 `FORK_REMOVED_LOCALE_KEYS` 及“声称 streamCheck.* 有意不含 / `providerForm.requiredFields` 仍在使用”的失真注释；头部注释准确说明 105 个保留键的构成与生成口径（L-10）。
- A4: `tests/config/localeParity.test.ts`、`tests/config/localeCoverage.test.ts`、`tests/config/addProviderEntryCopy.test.ts` 通过；`pnpm typecheck`、`pnpm format:check`、`pnpm knip` 通过；`src` 内所有字面量 `t()`/`i18nKey` 键在 en 中均存在。
- A5: `autoUpdate.*` 11 个键、`settings.updating` / `settings.portableUpdateHint` / `settings.updateFailed`、`dbUpgrade.preparing` / `dbUpgrade.downloading` 共 16 个键从 8 个语种文件中删除；所有 locale JSON 合法；测试与检查全部通过。
