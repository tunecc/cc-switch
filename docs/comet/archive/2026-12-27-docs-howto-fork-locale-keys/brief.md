# 目标

修正 `docs/HOW_TO_REBASE_UPSTREAM.md` 中因 M-08 locale 死键清理而过时的 fork 键描述，使后续上游同步遵循当前真实口径：

- 更新 §4 白名单表中 locale 行与 `forkOnlyLocaleKeys.ts` 行的当前状态（不再声称 `devpanel` 仅存在于 zh/en、不再声称有 `FORK_REMOVED_LOCALE_KEYS`）。
- 新增 §4.32，记录 2026-12-27 M-08 清理结果与当前 fork 专属键清单的生成/校验口径。
- 把 §4.14 / §4.15 / §4.16 / §4.17 / §4.18 / §4.19 / §4.20 中 8 处 `FORK_REMOVED_LOCALE_KEYS` 与旧重算步骤的当前语气改为明确的历史口径（保留当轮历史事实与数量，但标注已被 M-08 取代并指向 §4.32）。
- 将 `src/config/forkOnlyLocaleKeys.ts` 头部注释中的章节指针从 `§4.17` 改为 `§4.32`（仅注释，不改变任何代码行为）。

不重写完整历史轮次日志，不修改测试或业务逻辑。

# 背景

- M-08（change `cleanup-locale-dead-keys`）已删除 292 个无引用 fork-only 键与 16 个 L-15 更新域孤儿键，`FORK_ONLY_LOCALE_KEYS` 现为 105 条（100 个 `src` 精确引用 + 5 个 `ConnectivityDetailDialog.tsx` 动态 `connectivityTest.*`），`FORK_REMOVED_LOCALE_KEYS` 已移除，所有非清单键（包括 `streamCheck.*`）按普通上游键校验。
- 当前 locale 相对上游 `v4.0.62` 的实际差异（用于文档核对）：
  - `en` / `zh`：4599 叶键（上游 4510）；fork-only 105；上游键缺失 16 个（L-15）；改写上游键 3 个（`provider.connectivityCheck`、`settings.general.trayStyleHelp`、`tutorial.add.body`）。
  - `ja` / `zh-TW`：4597 叶键；fork-only 103（缺 `provider.addProviderTip`、`providerForm.quickSetSuccessWithReview`）；上游键缺失 16 个；改写上游键 3 个。
  - `de` / `ko` / `ru` / `tr`：4494 叶键；fork-only 0；上游键缺失 16 个；改写上游键 1 个（`tutorial.add.body`）。
- M-08 验证阶段指出的残余风险：`docs/HOW_TO_REBASE_UPSTREAM.md` 仍有 8 处 `FORK_REMOVED_LOCALE_KEYS`、旧的 397/400 等当前口径描述、L132 “`devpanel` 段只存在于 zh/en”（与当前 4 个主 locale 实际不符），且 `forkOnlyLocaleKeys.ts` 头部仍指向未描述 M-08 口径的 §4.17。
- 历史轮次中的旧数量（397/400/401 等）是当时轮次的记录；本次只修正会被当作当前规则执行的描述，并给历史提及加上“当轮口径/已被 M-08 取代”的明确标记。

# 范围

## Source coverage

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：用户请求“修正 docs/HOW_TO_REBASE_UPSTREAM.md 中过时的 fork 键描述” | complete | 文档中当前口径不再与 M-08 后的代码/清单矛盾 | 本 brief 目标与验收 A1–A4 | A1–A4 | covered | 直接需求 |
| S2：M-08 归档 brief/verification 与 `forkOnlyLocaleKeys.ts` 现状 | complete | 105 键构成、292 死键、16 L-15 键、streamCheck 按普通上游键校验、ja/zh-TW 缺 2 键等事实 | 本 brief 背景与 §4.32 内容 | A1–A3 | covered | 文档事实来源 |
| S3：`docs/HOW_TO_REBASE_UPSTREAM.md` 的 §4 白名单、§4.14–§4.20 与 §4.31 末尾 | complete | 行 132/134 旧描述、8 处 `FORK_REMOVED_LOCALE_KEYS` 提及、L487/L489/L523/L524 的旧操作说明 | 验收 A1–A3 | A1–A3 | covered | 按当前口径更新或标记历史 |
| S4：M-08 验证残余风险（HOW_TO 文档漂移 + §4.17 指针） | complete | 添加当前口径章节并修正源码注释指针 | 验收 A1–A3 | A1–A3 | covered | 与 S1 直接对应 |

## 目录结构

### 修改

- `docs/HOW_TO_REBASE_UPSTREAM.md`：
  - §4 白名单表 locale 行：修正 `devpanel` 仅 zh/en 的错误描述，补充 M-08 后 105 键清单与 ja/zh-TW 缺 2 键的现状，指向 §4.32。
  - §4 白名单表 `forkOnlyLocaleKeys.ts` 行：改为只维护 `FORK_ONLY_LOCALE_KEYS`（105 个），`isForkLocaleKeyExempt` 只跳过清单内键，指向 §4.32。
  - §4.14 / §4.15 / §4.16 / §4.17 / §4.18 / §4.19 / §4.20 中 8 处 `FORK_REMOVED_LOCALE_KEYS` 与旧重算指引：改为历史口径/注明 M-08 已移除或取代，并挂 §4.32 指针；保留历史数量事实。
  - 在 §4.31 后新增 `### 4.32 非同步轮：M-08 locale 死键清理与键清单重算（2026-12-27）`，写清当前状态、精确引用生成口径、动态模板复核要求、删除范围与验证命令，以及“§4.14–§4.31 旧提及属当轮历史”的说明。
- `src/config/forkOnlyLocaleKeys.ts`：头部注释 `§4.17` → `§4.32`（仅注释）。

### 明确不建

- 不改任何测试、locale JSON、业务代码或清单内容。
- 不改写历史轮次的具体新增/删除键数量与事实叙述，只加历史口径与指针。
- 不新增脚本或文档文件。

# 非目标

- 不重新执行或改变 M-08 的 locale 清理结果。
- 不更新 `docs/comet/archive/**` 历史归档。
- 不补译 ja/zh-TW 缺失的 2 个 fork 键，不改写 3 个被 fork 改写的上游键文案。

# 约束

- 文档中的数字与当前工作树实测一致（en/zh 4599、ja/zh-TW 4597、de/ko/ru/tr 4494；fork-only 105/103/0；缺 16 个上游 L-15 键；改写 3/3/1 个上游键）。
- 历史轮次段落保留历史语境，不把旧数字伪装成当前数字。
- 不改动除上述两个文件外的任何文件；运行 `pnpm format:check` 与 locale 相关测试确认未破坏格式/测试。

# 决策

- D1 采用“当前口径集中写进新 §4.32 + 更新 §4 白名单 + 历史段落改为历史口径并挂指针”的方式，而不是重写整份历史日志。
- D2 顺带修正 `forkOnlyLocaleKeys.ts` 头部指向 §4.17 的注释指针为 §4.32，闭合 M-08 Verifier 指出的文档漂移。
- D3 ja/zh-TW 缺 2 键、de/ko/ru/tr 无 fork 键、3 个上游键被改写均按现状如实写入 §4.32，不修改对应 locale 内容。

# Open questions

（无。用户请求明确，按上述范围执行。）

# 验收示例

- A1: `HOW_TO_REBASE_UPSTREAM.md` 不再把 `FORK_REMOVED_LOCALE_KEYS` 描述为当前存在或需要维护的清单；除 §4.32 明确“已移除”的说明外，历史轮次中的提及均带“当轮口径 / M-08 已移除（见 §4.32）”限定，不再出现“当前 `FORK_REMOVED_LOCALE_KEYS` = 18”这类现行口径。
- A2: §4 白名单的 locale 行不再声称 `devpanel` 只存在于 zh/en，并准确反映 4 个主 locale 的当前 fork 键状态（105/103）与 ja/zh-TW 缺的 2 个键；`forkOnlyLocaleKeys.ts` 行只描述 `FORK_ONLY_LOCALE_KEYS` 单一清单与 `isForkLocaleKeyExempt` 的收窄豁免，并指向 §4.32。
- A3: 新增 §4.32 完整记录 M-08 当前口径（105=100 精确引用+5 动态；292 死键与 16 L-15 键删除；移除 streamCheck 豁免；精确引用重算方法与动态模板复核；验证命令）且所有数量与当前仓库一致；L487/L489/L524 不再给出与新口径矛盾的现行生成/豁免指令；`forkOnlyLocaleKeys.ts` 头部指向 §4.32 而非 §4.17。
- A4: `git diff` 仅涉及 `docs/HOW_TO_REBASE_UPSTREAM.md` 与 `src/config/forkOnlyLocaleKeys.ts`（仅注释）；`pnpm format:check` 通过；locale 相关测试通过。
