# 目标

修正 `docs/HOW_TO_REBASE_UPSTREAM.md` §4.27 与 §4.29 中残留的旧 `streamCheck` 措辞，使两处历史轮次记录与 §4.32 的当前口径不再有表述冲突：

- §4.27（v4.0.49 轮）原句“`forkOnlyLocaleKeys.ts` 按 v4.0.49 重新生成：fork 专属 398 个、fork 已移除仍为 5 个 `streamCheck.*`”改为带“当轮口径”的历史表述：列表改为“移除豁免”，并注明 M-08 后清单为 105 且已取消移除豁免（见 §4.32）。
- §4.29（v4.0.53 轮）原句“`forkOnlyLocaleKeys.ts` 按 v4.0.53 的 en.json 重算，fork 专属仍为 400 个（ja / zh-TW 399 个）、fork 已移除仍为 5 个 `streamCheck.*`，清单零增删”同样改为“当轮口径 / 移除豁免”并注明 M-08 后状态与 §4.32 指针。

仅修改这两处文档措辞，不改其他段落、代码、测试或 locale 文件。

# 背景

- 上一条 change `docs-howto-fork-locale-keys` 已修正文档当前口径与 §4.14–§4.20 的 8 处旧提及，并在 §4.32 声明 §4.14–§4.31 的旧数量/移除豁免均为当轮历史。
- 其独立 Verifier 指出 §4.27（L612）与 §4.29（L657）仍写有“fork 已移除仍为 5 个 `streamCheck.*`”，未加行内“当轮口径”标记，属可读性小瑕疵；用户要求补齐这两处。
- 当前事实（M-08 后）：`FORK_ONLY_LOCALE_KEYS` = 105，`FORK_REMOVED_LOCALE_KEYS` 已移除，`streamCheck.*` 按普通上游键校验（见 §4.32）。

# 范围

## Source coverage

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：用户请求“修正 §4.27 和 §4.29 中残留的旧 streamCheck 措辞” | complete | 两处历史轮次记录加“当轮口径”、改“移除豁免”并注明 M-08 后状态/§4.32 | 验收 A1–A3 | A1–A3 | covered | 直接需求 |
| S2：上一 change Verifier 备注 + §4.32 当前口径 | complete | `FORK_ONLY_LOCALE_KEYS`=105、移除豁免已取消、`streamCheck.*` 按普通上游键校验 | 验收 A1 | A1 | covered | 事实依据 |

## 目录结构

### 修改

- `docs/HOW_TO_REBASE_UPSTREAM.md`：仅 §4.27 的 `forkOnlyLocaleKeys.ts` 句子与 §4.29 的 `forkOnlyLocaleKeys.ts` 句子。

### 明确不建

- 不改任何代码、测试、locale 文件、其他历史段落或归档文件。

# 非目标

- 不重写 §4.27 / §4.29 其他内容；不改 §4.32 或源码注释。

# 约束

- 保留当轮历史数量（§4.27：398；§4.29：400，ja/zh-TW 399），仅加历史限定与 M-08 后指针。
- `git diff` 仅涉及 `docs/HOW_TO_REBASE_UPSTREAM.md` 的两个句子；`pnpm format:check` 通过。

# 决策

- D1 采用与 §4.17–§4.20 一致的措辞：“（当轮口径）...移除豁免...（M-08 后清单为 105 且已取消移除豁免，见 §4.32）”。

# Open questions

（无。）

# 验收示例

- A1: §4.27 的 `forkOnlyLocaleKeys.ts` 句不再出现“fork 已移除仍为 5 个 `streamCheck.*`”，改为带“当轮口径”的“移除豁免仍为 5 个 `streamCheck.*`”，并注明 M-08 后清单 105 且取消移除豁免、见 §4.32。
- A2: §4.29 的 `forkOnlyLocaleKeys.ts` 句不再出现“fork 已移除仍为 5 个 `streamCheck.*`”，改为带“当轮口径”的“移除豁免仍为 5 个 `streamCheck.*`”，并注明 M-08 后清单 105 且取消移除豁免、见 §4.32。
- A3: `git diff` 仅涉及 `docs/HOW_TO_REBASE_UPSTREAM.md` 相应两处；`pnpm format:check` 通过；全文其他当前口径内容未被改动。
