---
generated_from_state_version: 11
---

# 验证

## 当前结果

- 结果: **已归档**
- 验证情况: **已在实现会话中完成验收**
- 目标周期: 1
- 迭代: 2
- 验证器尝试次数: 1
- 完成时间: 2026-12-13T08:47:15.395Z
- 摘要: 第 2 轮验收（候选 add-provider-left-custom-right-upstream:5，HEAD f6bba1697）：12 条全部通过。第 1 轮不通过的 A1 / A6 / A7 的根因是左键直达依赖 React 副作用的执行顺序、且「自定义配置」被应用两遍；终态改为对话框打开时直接定成第 2 步、登记由对话框按表单会话持有，只应用一次。独立取证：Verifier 重跑了与改动相关的 17 个文件（301 条）和三项静态检查；新增树外探针在 StrictMode 下和由调度器驱动打开时验证（19 条全过，每次打开恰好应用一次、选择页从未出现，两个副作用先后顺序不同结果相同）。其余验收项经只读核对（入口接线、文案取值、locale 键数复算 401、预设数据相对上游只多 hidden 接口字段、改动范围不含编辑供应商 / 卡片菜单 / 预设数据）和分批测试结果确认。pnpm test:unit 按用户要求分批执行、没有整跑。

## 验收

| 编号 | 结果 | 来源 | 验收项 | 原因 |
| --- | --- | --- | --- | --- |
| A1 | passed | brief.md | 19 个应用各自的供应商页，左键单击页头「添加供应商」，面板直接是第 2 步表单，没有预设选择页；预设条显示「自定义配置」，表单字段值与「先打开选择页、再点自定义配置」的结果相同。 | 第 1 轮的不通过项已修复。终态 f6bba1697：对话框打开时直接把步骤定成第 2 步，「自定义配置」由对话框按表单会话持有的登记保证只应用一次。实际观察：19 个应用的进入方式用例（左键后表单直接可见、预设条为自定义配置、选择页从未出现、字段值与先开选择页再点自定义配置逐项相同、onPresetChange 恰好一次）全部通过；树外探针在 StrictMode 下和由调度器驱动打开时同样是 ["custom"]，且两个副作用的先后顺序不同结果相同；把对话框改回上游写法时这些用例会失败（变异验证） |
| A2 | passed | brief.md | 右键单击页头「添加供应商」，面板停在第 1 步预设选择页；不弹出系统右键菜单，不进入自定义表单。 | App 集成用例：3 个应用的页头右键，contextMenu 事件被 preventDefault（fireEvent 返回 false），对话框 entry=presets；进入方式用例里 19 个应用右键停在选择页、不自动点选；StrictMode 与调度器驱动的探针里右键打开的 onPresetChange 为 [] |
| A3 | passed | brief.md | 预设选择页显示完整上游预设。此前被白名单隐藏的预设可见：ZCode 全部预设、CodeBuddy 的 DeepSeek / Xiaomi MiMo / LongCat、Kimi 的 Ollama / LM Studio / vLLM、Claude 与 Codex 的第三方厂商预设、Gemini 与 Grok Build 的非官方预设、Pi 的非本机推理预设；官方登录卡和「自定义配置」行照旧。 | 进入方式用例逐应用断言选择页包含目录里的全部预设，并把此前被白名单隐藏的预设逐个点名（ZCode 全部、CodeBuddy 的 DeepSeek / Xiaomi MiMo / LongCat、Kimi 的 Ollama / LM Studio / vLLM、Claude 与 Codex 的第三方、Gemini 与 Grok Build 的非官方、Pi 的非本机推理），官方登录卡与自定义配置行照旧。预设数据相对上游 v4.0.53 只多 hidden?: boolean 接口字段，条目一致，当前没有预设标 hidden |
| A4 | passed | brief.md | 在选择页选中一个此前被隐藏的预设，进入表单后名称、官网、图标、请求地址、默认模型按该预设填充，提交后保存的供应商与所选预设一致。 | 进入方式用例逐应用：在选择页搜索并选中此前被隐藏的预设，表单的名称、官网、预设条按预设填充，提交的 payload 的 name / websiteUrl / category / icon 与预设一致，保存的配置含预设的请求地址和模型（19 个应用全部通过） |
| A5 | passed | brief.md | 左键进入表单后点「更换」或「返回选择预设」，回到预设选择页，列表与 A3 相同。 | 进入方式用例逐应用：左键进表单后点「更换」「返回选择预设」都回到选择页，列表与右键进入时相同；StrictMode 探针里 codex / claude 左键 → 更换 → 选预设 → 更换 → 自定义，自动点选没有被重复 |
| A6 | passed | brief.md | 列表为空时的「添加供应商」按钮，左键直接进自定义表单，右键进预设选择页。 | 第 1 轮的不通过项已修复（与 A1 同一根因）。App 集成用例：列表为空时的按钮（与页头按钮不是同一个）左键 entry=custom、右键被 preventDefault 且 entry=presets；ProviderList 用例把空状态按钮的左右键接到同一组处理函数；该按钮走的是同一个 AddProviderDialog 的左键直达 |
| A7 | passed | brief.md | 托盘菜单的「添加供应商」切到对应应用并直接进入自定义表单。 | 第 1 轮的不通过项已修复（与 A1 同一根因）。App 集成用例：托盘导航返回 codex + add 后对话框 data-app=codex、data-entry=custom，页头切到 Codex；树外探针用定时器里 createRoot 渲染（非点击触发，StrictMode 开 / 关）打开 codex 与 claude，结果都是 ["custom"]、表单直接可见、选择页从未出现 |
| A8 | passed | brief.md | 鼠标悬停页头「添加供应商」显示「左键：自定义供应商 · 右键：选择预设」；en、zh 有文案。 | locale 实际取值：en 'Left-click: custom provider · Right-click to pick a preset'，zh '左键：自定义供应商 · 右键：选择预设'，其余语种没有该键；App 集成用例聚焦页头按钮后出现 tooltip；文案用例通过 |
| A9 | passed | brief.md | `tutorial.add.body` 在 8 个语言文件中都改为说明左键直接添加自定义、右键从全部预设中选。 | tutorial.add.body 在 en / zh / zh-TW / ja / ko / de / ru / tr 8 个语言文件里都已改为说明左键直接添加自定义供应商、右键从全部预设中选择（逐个取值核对）；第 2 轮没有改动 locale |
| A10 | passed | brief.md | 白名单删除后 `src`、`tests` 中没有 `filterForkPresets`、`forkOfficialAllowlist` 引用；预设 id 仍按原数组下标编号，`hidden` 预设仍不显示。 | src、tests 中 filterForkPresets / forkOfficialAllowlist 命中 0，四个白名单文件不存在；各表单都是按原数组下标编号再滤 hidden；forkOnlyLocaleKeys 复算 401 与清单一致 |
| A11 | passed | brief.md | `README.md` 第 2 节描述新的左 / 右键行为，全文不再把白名单或预设精简当作现状；`docs/HOW_TO_REBASE_UPSTREAM.md` §4 不再列出两个已删文件，相关表单条目不再要求叠加白名单过滤，§4.1 编号规则与代码一致。 | README 第 2 节与 HOW_TO §4 两张表、§4.1、§4.26 都描述的是两种进入方式和不过滤的预设列表；两个已删文件不再出现在两张表里，白名单字样只剩历史轮记录；表 2 三个相关文件行与终态代码一致 |
| A12 | passed | brief.md | 编辑供应商、供应商卡片右键菜单、预设数据不变；`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit` 全部通过。 | 相对 main 的 41 个改动文件里没有预设数据、EditProviderDialog*、ProviderCard* / 右键菜单相关文件；这些部分的 17 个测试文件 217 条全部通过。四项检查在终态通过：format:check、typecheck、knip 各自 exit 0（Builder 与 Verifier 各跑一次）；vitest 按用户要求分 10 批、并发 2 个进程跑完同一组 401 个文件，5623 条全部通过（Verifier 重跑了与改动相关的第 0 批并核对了其余 9 批日志）。没有整跑一次 |

## 检查

| Agent 报告的检查 | 结果 | 执行与证据 | 验收项 | 执行原因 |
| --- | --- | --- | --- | --- |
| pnpm format:check | passed | exit 0，All matched files use Prettier code style!（终态 f6bba1697） | A12 | — |
| pnpm typecheck | passed | exit 0（tsc --noEmit，终态 f6bba1697） | A12 | — |
| pnpm knip | passed | exit 0，无报告（新增的导出类型 PresetAutoPick 被 AddProviderDialog 与测试引用） | A12 | — |
| test:unit（分批等价执行，未整跑） | passed | 没有整跑：按用户要求「不要全量跑，分批次跑，不然我的电脑会崩溃」，用同一份 vitest.config.ts 把 401 个测试文件拆成 10 批、并发 2 个进程逐批跑完。文件 17 + 44×8 + 32 = 401 全部通过；用例 301 + 643 + 430 + 532 + 532 + 661 + 1364 + 436 + 417 + 307 = 5623 全部通过（= 第 1 轮的 5599 + 本轮新增 24），10 批 exit 均为 0。清单之外没有其它命名的测试文件（.spec.* / *.test.js(x) 为 0 个）。日志 /tmp/aplr-batch-00..09.log | A12 | — |
| 回归用例：左键直达 | passed | tests/components/ProviderPresetSelector.autoPick.test.tsx 5 条全过（应用一次并标记、重挂不再应用、到过表单前不画选择页、无登记时不自动点选、回到选择页点别的预设照常生效）；AddProviderDialog.entry.test.tsx 60 条全过（新增 19 个应用的「左键打开只应用一次」，断言 onPresetChange 恰好收到一次 custom；关掉重开为 [custom, custom]） | A1, A5 | — |
| 左键直达的确定性（变异验证） | passed | M1 把对话框打开时的 effect 改回上游写法 setStep("pick")：进入方式用例 2 条失败（停在选择页）。M2 把登记换回组件内状态（重挂会再应用）：autoPick「重挂不再应用」用例失败。M3 去掉「到过表单才画选择页」的条件：autoPick 对应用例失败；19 条「只应用一次」用例不受影响（仍通过）。三处变异都已还原，还原后源码与变异前逐字节一致（cmp） | A1 | — |
| A10 静态核对 | passed | src、tests 中 filterForkPresets / forkOfficialAllowlist 命中 0；forkOfficialAllowlist.ts、forkPresetFilter.ts 及两份测试不存在 | A10 | — |
| 文档同步 | passed | docs/HOW_TO_REBASE_UPSTREAM.md：表 2 的 AddProviderDialog.tsx、forms/presetStep.tsx、ProviderPresetSelector.tsx 三行、表 1 测试文件行、§4.26「fork 新增文件」已按新机制改写，并新增「左键直达靠三处约定成立」一条；README 第 2 节无需改动 | A11 | — |
| Verifier 重跑：pnpm format:check / pnpm typecheck / pnpm knip | passed | 在 HEAD f6bba1697（工作区除 Runtime 的 comet-state.yaml 外无改动）上各自重跑，exit 均为 0；format:check 输出 All matched files use Prettier code style! | A12 | Verifier 独立重跑三项静态检查 |
| Verifier 重跑：与本次改动直接相关的 17 个测试文件 | passed | AddProviderDialog.entry / hiddenPresets / officialAuth / test、DshAddProviderDialog、KimiAddProviderDialog、ProviderPresetSelector.test / autoPick、ProviderList、components/shell 3 个、config/addProviderEntryCopy、integration 3 个、tray-panel/menuAim：17 个文件 301 条全部通过（并发 2 个进程，35 秒）。其中进入方式套件 60 条覆盖 19 个应用的左键直达、右键选择页、选中此前被隐藏的预设并保存、「更换」「返回选择预设」；App 集成用例覆盖页头左 / 右键（contextMenu 事件被 preventDefault）、空状态按钮左 / 右键、托盘（take_tray_navigation 返回 codex + add → 对话框 data-app=codex、data-entry=custom）、悬停提示 | A1, A2, A3, A4, A5, A6, A7, A8, A9, A10, A12 | Verifier 独立重跑与改动直接相关的套件 |
| Verifier 新增：StrictMode 与调度器驱动打开的取证探针（树外，只读） | passed | 探针 /tmp/aplr-probe/verify-strict.test.tsx 用真实 AddProviderDialog，单进程、20 秒用例上限，19 条全部通过（18.6 秒），跑完无残留进程。① StrictMode（应用的真实运行方式，src/main.tsx）：claude / claude-desktop / codex / opencode / kimi / zcode / codebuddy 左键打开 → 表单直接可见、预设条为「自定义配置」、选择器交给表单的 onPresetChange 恰好是 ["custom"]、选择页的搜索框从未出现在 DOM（MutationObserver 全程盯着）。轨迹显示对话框和选择器两个副作用的先后顺序因应用而异（claude 是对话框先，其余是选择器先），结果一致：所有 setStep 调用都是 "form"；对话框的打开副作用在 StrictMode 下被双调用，两次都设 form。② 关掉再左键打开 = ["custom","custom"]；右键打开 = []（只有对话框的 setStep("pick")）；同一个对话框左键 → 关 → 右键 = ["custom"]；③ 左键 →「更换」→ 选 DeepSeek →「更换」→ 自定义配置 = ["custom","<预设 id>","custom"]（codex 的预设 id 是 codex-64、claude 是 claude-63）；左键 →「更换」→ 官方登录预设 = ["custom","codex-0"]（表单切到官方登录分支，没有被改回自定义）。④ 不走 act、由定时器里 createRoot 渲染（模拟托盘这类非点击触发的打开）：codex（StrictMode 开 / 关）和 claude（开）左键 = ["custom"]、表单可见、选择页从未出现；右键 = []、停在选择页。 | A1, A5, A6, A7 | Builder 的用例都不在 StrictMode 下跑，也没有覆盖非点击触发的打开方式；第 1 轮的根因正是依赖副作用的执行顺序，所以补这两类取证 |
| Verifier 新增：改动范围与预设数据核对 | passed | 相对 main（d5879a58a）共 41 个文件改动；预设数据文件（*Presets.ts）、EditProviderDialog*、ProviderCard* 与右键菜单相关文件的改动数为 0。预设数据相对上游 v4.0.53 只多接口字段 hidden?: boolean（7 个文件 13 行，main 上原本就有），条目与上游一致；当前没有任何预设标 hidden: true。各表单都是「按原数组下标编号 → 滤 hidden」（ProviderForm、ClaudeDesktop、Pi、GrokBuild、Kimi、Copilot、WorkBuddy、Mcode）；CodeBuddy 的预设类型上游就没有 hidden 字段，按上游写法只编号。编辑供应商 / 卡片 / 右键菜单相关的 17 个测试文件 217 条在分批结果里全部通过 | A3, A10, A12 | Verifier 只读核对 A3、A10、A12 里「不变」「完整」的断言 |
| Verifier 新增：入口接线与文案核对 | passed | App.tsx：openAddProvider(modeView, entry = "custom")；页头按钮 onClick → custom，onContextMenu → preventDefault 后走 presets，外层 HoverTip(provider.addProviderTip)；空状态按钮 onCreate → custom、onCreateContextMenu → presets；托盘 navigation.intent === "add" → openAddProvider(undefined)。provider.addProviderTip：en 'Left-click: custom provider · Right-click to pick a preset'，zh '左键：自定义供应商 · 右键：选择预设'，其余 6 个语种没有该键（回退 en）。tutorial.add.body 在 en / zh / zh-TW / ja / ko / de / ru / tr 都说明左键直接添加自定义、右键从全部预设中选。forkOnlyLocaleKeys 重新复算：en.json 叶子键 5486，上游 v4.0.53 为 5090，新增 401 / 移除 5，与 FORK_ONLY_LOCALE_KEYS（401）、FORK_REMOVED_LOCALE_KEYS（5）逐键一致 | A2, A6, A7, A8, A9 | Verifier 只读核对入口接线和文案的实际取值 |
| Verifier 新增：文档现状描述核对 | passed | README 第 2 节描述左 / 右键两种进入方式，白名单只作为「已删除」出现。HOW_TO §4 两张表里没有两个已删文件的行；§4.1 写明 filterForkPresets 已删除、各轮里的白名单内容是历史记录；表 2 的 AddProviderDialog / forms/presetStep / ProviderPresetSelector 三行与终态代码一致（setStep(autoPick ? "form" : "pick")、依赖 [open, appId, autoPick]、autoPick?: PresetAutoPick），测试文件行和 §4.26 列了新增的 autoPick 用例。HOW_TO 其余出现白名单字样的位置都在 §4.2–§4.25 的历史轮记录里 | A11 | Verifier 只读核对文档与终态代码是否一致 |

### Builder 报告的证据

以下为 Builder 报告，不等同于 Runtime 检查凭据或独立验收结果。

- pnpm format:check: passed — exit 0，All matched files use Prettier code style!（终态 f6bba1697）
- pnpm typecheck: passed — exit 0（tsc --noEmit，终态 f6bba1697）
- pnpm knip: passed — exit 0，无报告（新增的导出类型 PresetAutoPick 被 AddProviderDialog 与测试引用）
- test:unit（分批等价执行，未整跑）: passed — 没有整跑：按用户要求「不要全量跑，分批次跑，不然我的电脑会崩溃」，用同一份 vitest.config.ts 把 401 个测试文件拆成 10 批、并发 2 个进程逐批跑完。文件 17 + 44×8 + 32 = 401 全部通过；用例 301 + 643 + 430 + 532 + 532 + 661 + 1364 + 436 + 417 + 307 = 5623 全部通过（= 第 1 轮的 5599 + 本轮新增 24），10 批 exit 均为 0。清单之外没有其它命名的测试文件（.spec.* / *.test.js(x) 为 0 个）。日志 /tmp/aplr-batch-00..09.log
- 回归用例：左键直达: passed — tests/components/ProviderPresetSelector.autoPick.test.tsx 5 条全过（应用一次并标记、重挂不再应用、到过表单前不画选择页、无登记时不自动点选、回到选择页点别的预设照常生效）；AddProviderDialog.entry.test.tsx 60 条全过（新增 19 个应用的「左键打开只应用一次」，断言 onPresetChange 恰好收到一次 custom；关掉重开为 [custom, custom]）
- 左键直达的确定性（变异验证）: passed — M1 把对话框打开时的 effect 改回上游写法 setStep("pick")：进入方式用例 2 条失败（停在选择页）。M2 把登记换回组件内状态（重挂会再应用）：autoPick「重挂不再应用」用例失败。M3 去掉「到过表单才画选择页」的条件：autoPick 对应用例失败；19 条「只应用一次」用例不受影响（仍通过）。三处变异都已还原，还原后源码与变异前逐字节一致（cmp）
- A10 静态核对: passed — src、tests 中 filterForkPresets / forkOfficialAllowlist 命中 0；forkOfficialAllowlist.ts、forkPresetFilter.ts 及两份测试不存在
- 文档同步: passed — docs/HOW_TO_REBASE_UPSTREAM.md：表 2 的 AddProviderDialog.tsx、forms/presetStep.tsx、ProviderPresetSelector.tsx 三行、表 1 测试文件行、§4.26「fork 新增文件」已按新机制改写，并新增「左键直达靠三处约定成立」一条；README 第 2 节无需改动
- 已知限制: pnpm test:unit 没有整跑一次，只有分 10 批、并发 2 个进程的等价执行；整跑（默认按核数开 worker）的结果没有实测。
- 已知限制: 「到过表单之前不画选择页」只由 ProviderPresetSelector.autoPick 的单测守住：去掉这个条件后，19 条进入方式用例仍然通过（测试环境里不会出现那一步中间渲染）。
- 已知限制: 没有在真实的 Tauri 窗口里手动点击验证；行为结论来自 jsdom 下的自动化测试。
- 已知限制: 本轮没有改动 locale，forkOnlyLocaleKeys = 401 沿用第 1 轮的复算结果，没有重新复算。

## 阻塞项

_无。_

## 风险与跳过的工作

- pnpm test:unit 没有整跑一次：按用户 2026-12-13 的要求分 10 批、并发 2 个进程执行同一组 401 个文件（5623 条全过）；整跑（默认按核数开 worker）的结果没有实测。
- 没有在真实的 Tauri 窗口里手动点击验证；行为结论来自 jsdom 下的自动化用例和树外探针（StrictMode、由调度器驱动打开）。
- 「到过表单之前不画选择页」只由 ProviderPresetSelector.autoPick 的单测守住：去掉这个条件后 19 条进入方式用例仍然通过。
- 分批与整跑的并发度不同；vitest 默认按文件隔离，但没有验证过整跑时的时序表现。

## 之前的迭代

| 目标周期 | 迭代 | 尝试 | 结果 | 未解决项 | 摘要 | 完成时间 |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 1 | 1 | fail | A1, A6, A7 | 12 项中 9 项通过，3 项不通过（A1、A6、A7，同一原因）。左键直达自定义表单目前不是由实现保证的：AddProviderDialog 打开时 setStep("pick") 的 effect 排在选择器的自动点选之后执行，第一轮回到第 1 步，靠随后一次中间渲染里 autoPicked 更新被跳过、effect 再点一次才落到表单（每次左键 handlePresetChange("custom") 被调用两次）；最小模型去掉那次中间渲染后停在选择页。其余各项（右键停在选择页且取消系统菜单、完整上游预设、选中此前隐藏的预设并照此保存、更换 / 返回选择预设、悬停提示与引导文案、白名单引用清零与 hidden / 编号规则、README 与 HOW_TO、四项检查、未改动区域）证据充分。建议改法（已在最小模型 8 种组合下验证：步骤落 form、预设只应用一次、选择页从未渲染）：对话框的 open effect 在 entry=custom 时直接设 form，选择器用 ref 保证每个表单会话只应用一次「自定义配置」，进过表单之后才渲染选择页。 | 2026-12-13T08:15:38.807Z |
| 1 | 2 | 1 | pass | — | 第 2 轮验收（候选 add-provider-left-custom-right-upstream:5，HEAD f6bba1697）：12 条全部通过。第 1 轮不通过的 A1 / A6 / A7 的根因是左键直达依赖 React 副作用的执行顺序、且「自定义配置」被应用两遍；终态改为对话框打开时直接定成第 2 步、登记由对话框按表单会话持有，只应用一次。独立取证：Verifier 重跑了与改动相关的 17 个文件（301 条）和三项静态检查；新增树外探针在 StrictMode 下和由调度器驱动打开时验证（19 条全过，每次打开恰好应用一次、选择页从未出现，两个副作用先后顺序不同结果相同）。其余验收项经只读核对（入口接线、文案取值、locale 键数复算 401、预设数据相对上游只多 hidden 接口字段、改动范围不含编辑供应商 / 卡片菜单 / 预设数据）和分批测试结果确认。pnpm test:unit 按用户要求分批执行、没有整跑。 | 2026-12-13T08:47:15.395Z |



## 结论

第 2 轮验收（候选 add-provider-left-custom-right-upstream:5，HEAD f6bba1697）：12 条全部通过。第 1 轮不通过的 A1 / A6 / A7 的根因是左键直达依赖 React 副作用的执行顺序、且「自定义配置」被应用两遍；终态改为对话框打开时直接定成第 2 步、登记由对话框按表单会话持有，只应用一次。独立取证：Verifier 重跑了与改动相关的 17 个文件（301 条）和三项静态检查；新增树外探针在 StrictMode 下和由调度器驱动打开时验证（19 条全过，每次打开恰好应用一次、选择页从未出现，两个副作用先后顺序不同结果相同）。其余验收项经只读核对（入口接线、文案取值、locale 键数复算 401、预设数据相对上游只多 hidden 接口字段、改动范围不含编辑供应商 / 卡片菜单 / 预设数据）和分批测试结果确认。pnpm test:unit 按用户要求分批执行、没有整跑。
