# 上游同步质量审查报告

- change：`audit-upstream-sync-quality`
- 审查对象：fork `tunecc/cc-switch` 自建立以来全部上游同步工作（Comet 之前的 5 个 fork 版本 + Comet 时代 45 个含 `sync` 的归档 change）
- 终态基线：fork `19326c3ab`（main，版本 `4.0.62-1`）对比上游 `v4.0.62^{}`
- 审查日期：2026-12-26
- 性质：只出报告，不改任何实现代码；修复另开 change

## 0. 结论

**总体判断：上游的东西基本都进来了，fork 自己的东西在历次冲突解决里被悄悄磨掉、弄旧了一批，而历轮验证报告从设计上就看不到这类问题。**

- 当前 HEAD 的全部门禁通过（前端 429 个测试文件 / 6228 条用例分 11 批低并发通过，后端 6438 条通过），没有发现上游 v4.0.45–v4.0.62 新增的代码被同步吃掉。同步的“机械部分”（重放顺序、上游新功能落地、版本与发布物料）是可靠的。
- 问题集中在四处：
  1. **fork 功能与上游重构相交的地方**：冲突解决留下了 2 个用户可见的行为缺陷（高）和一批半截接线、过期副本、死代码。
  2. **上游删除的东西**：上游删掉的文件、函数、测试、locale 键，fork 没有跟着删，有的被当成“fork 专属”保护了起来。
  3. **验证体系**：每轮验证只核对“本轮结构 + 本轮落地行数 + 门禁”，加上实现会话自己验自己、名义独立与实际重跑脱节，所以上面两类问题 43 轮没有一轮发现；历史上还发生过两次“验收通过 ≠ 可发布”（§7.4）。
  4. **流程之外**：v4.0.51-1 是唯一一次没有归档验收的带外 merge，把 `codegen-units = 1` 和 fork 的 CI 定制弄丢了一个发布版本（M-12）。

问题数：**高 2、中 12、低 33**。修复建议的优先顺序见 §10。

最值得先处理的 5 条：

| # | 问题 | 一句话 |
| --- | --- | --- |
| H-01 | 托盘左键隐藏主窗口 | 用的是上游重构前的过期副本，漏掉窗口状态落盘、可见性事件、macOS 全屏退出三处上游修复 |
| H-02 | 跨应用导入对 ZCode 表单 | 入口照常显示，但映射层没有 zcode 分支；已实测：导入后清空已填字段、导入内容丢弃 |
| M-01 | Claude 表单 Stack 布局高级区 | 被误加模型选择器门控，官方类供应商整块高级设置消失 |
| M-08 | locale | 397 个“fork 专属键”里 272 个是死键（270 个是上游早已删除的旧键），且全部被一致性测试豁免 |
| M-07 | fork 自己的测试 | Gemini“第二官网识别 Packycode”的 3 个单测在 10-05 那轮被冲掉，至今未恢复 |

## 1. 范围与方法

| 审查线 | 做法 | 证据 |
| --- | --- | --- |
| 终态差异面（A2） | `git diff v4.0.62^{}..19326c3ab`：src / src-tauri 逐文件归类（fork 有意 / 上游陈旧 / 冲突残留 / 死代码 / 可疑），tests / 配置 / CI / README 逐文件核对 | `evidence/review-frontend.md`、`evidence/review-backend.md`、本报告 §4.3–4.5 |
| 门禁复核（A4） | 在 `19326c3ab` 实跑 typecheck / format:check / knip / vitest（分 11 批低并发）/ cargo fmt / check / clippy / test | `evidence/gates-summary.md` |
| 历史逐轮漂移（A3） | 对每个 fork 发布 tag 与上一个 tag：B=上一轮上游基线，O=上一轮 fork，T=本轮上游，A=本轮 fork，比较四方的行多重集；把每条差异落到“哪个提交、相对上一轮补丁多了还是少了” | `evidence/drift_audit.py`、`drift_explain.py`、`drift_report.py`、`drift-rounds.md` |
| 取证审查（A5） | 45 份 `verification.md` 逐份核对独立性、复用情况，并重算能便宜重算的数字 | 本报告 §7、`evidence/evidence-early.md`、`evidence/evidence-late.md` |
| 专项核对（A6） | locale 键级分析、测试跳过/弱化、CI 约定、README 差异清单、保真脚本 | `evidence/locale_check.py`、`locale_refs.py`、`locale-check.out`、`locale-refs.out`、本报告 §8 |

子代理使用：前端、后端终态审查各 1 个，取证审查 2 个（前 25 轮 / 后 20 轮）。子代理的关键结论均由本会话读代码或跑命令复核后才写入本报告；未经复核的推测不列入问题清单。

## 2. 门禁复核结果（A4）

执行位置：主工作区，HEAD `19326c3ab`（分支 main，执行前后状态一致，仅用户自己的未跟踪文件 `scripts/clean-target.sh`）。**vitest 是分批执行的（11 批，每批 40 个文件，单批 `--maxWorkers=2` 低并发），不是一次整跑。**

| 检查 | 结果 | 说明 |
| --- | --- | --- |
| `pnpm typecheck` | 通过（17s） | `tsc --noEmit` |
| `pnpm format:check` | 通过（9s） | |
| `pnpm knip` | 通过（2s） | 注意 `knip.json` 忽略了 `src/components/ui/**`，见 L-09 |
| `pnpm exec vitest run`（分批） | 通过 | 11 批 / 429 文件 / 6228 用例 / 0 失败 / 0 跳过 |
| `cargo fmt --check` | 通过 | |
| `cargo check --locked --all-targets` | 通过（66s） | |
| `cargo clippy --locked --all-targets -- -D warnings` | 通过（32s） | |
| `cargo test --locked --all-targets -- --test-threads=4` | 通过（250s） | lib 6182 passed / 14 ignored，集成 256 passed，合计 6438 / 0 failed |
| `Cargo.lock` | 未变化 | 执行前后 sha256 一致 |

与历轮声明对照：最近一轮（`2026-12-26-sync-upstream-v462`）声明前端 428 文件 / 6214 用例、后端 6438 passed / 14 ignored。本次后端数字完全一致；前端多 1 个文件 14 条用例，来自 tag 之后的提交 `8837a2b1d`（新增 `tests/config/releaseNotes.test.ts`），不是不一致。不过逐份核对历轮报告后，存在把复用 / 排除 / 中止的检查记为通过的情况（§7.4、M-10）。

## 3. 问题清单（A7）

级别标准：**高** = 用户在正常使用 fork 功能时会遇到的行为缺陷；**中** = 行为不一致、测试覆盖丢失、成规模的死代码或会让后续同步继续出错的流程问题；**低** = 整洁度、注释、文档一致性。

### 3.1 高（2）

#### H-01 托盘左键隐藏主窗口用的是过期副本，漏掉三处上游修复

- 来源审查项：后端 B-01；终态审查发现。
- 证据：`src-tauri/src/tray.rs:4199-4212` 的 `hide_main_window` 只有 `window.hide()` + Windows `set_skip_taskbar(true)` + macOS `apply_tray_policy`。上游同文件 `tray.rs:3876-3892` 的 `hide_main_to_tray` 在隐藏前先 `save_window_state_before_exit(...)`，隐藏后发 `main-window-visibility-changed`。上游 `lib.rs:578-586` 的关闭到托盘在 macOS 先走 `macos_tray_window::close_to_tray(window)`（全屏时先退出 Space）。fork 的 `toggle_main_window`（`tray.rs:4219-4230`）不经过这些路径。
- 来历：fork 提交 `d29eadc11`（2026-09-06）写入该副本；上游随后在 v4.0.26、v4.0.38（`50a51b867`、`ee36a25b3`）和 v4.0.49（`2a21d899a`）修了这条路径，fork 同步这三轮时没有把副本跟上。
- 影响：托盘左键是 fork 的招牌功能。（1）隐藏前不落盘，而上游退出保存现在对隐藏窗口直接跳过 → 本会话的窗口大小/位置调整丢失；（2）前端 `src/lib/windowActivity.ts:149` 收不到可见性事件；（3）macOS 全屏主窗口被直接隐藏，不退出全屏 Space，再显示时不会恢复全屏。README 写的“隐藏与显示时的处理与『关闭到托盘』一致”与事实不符。运行时症状未实机验证，结论基于代码分叉与上游注释。
- 建议：让 `hide_main_window` 委托上游的 `hide_main_to_tray`，macOS 上先尝试 `macos_tray_window::close_to_tray`；或直接删除该 helper。修完在 macOS / Windows 实机各验一次全屏与窗口位置。

#### H-02 跨应用导入对 ZCode 表单半截接线（已实测复现）

- 来源审查项：前端 FE-03；本会话用临时用例复现。
- 证据：`src/components/providers/forms/ProviderForm.tsx:2856-2961` 的 `syncAppState` 只有 codex / gemini / opencode / openclaw / hermes 分支，没有 zcode；`src/utils/providerImport.ts:293-294`、`:413-414` 的 default 分支返回 `{}` / 原样；而导入入口对所有走 `ProviderFormFull` 的 `appId` 无条件渲染（`ProviderForm.tsx:2973`、`:3004-3008`）。对照 `McodeProviderForm.tsx:280-288` 对未覆盖的 dsh 显式隐藏入口。
- 实测（jsdom，单文件 vitest，用例见 `evidence/repro-zcode-import.test.tsx.txt`，输出见 `evidence/repro-zcode-import.out.txt`）：
  - 新建表单：先填 `providerKey=my-relay`、名称 `Typed Name`、请求地址 `https://typed.example.com/v1`，点“从 Claude 导入 → Relay One → 导入”后，名称与请求地址被清空，要导入的地址/密钥没有写进来，表单随后无法提交。
  - 编辑表单：ZCode 配置字段原样不动（导入的地址/密钥静默不生效），但表单顶部的名称被换成了来源供应商的名称。
- 来历：导入功能 2026-09-22 写成；上游在 v4.0.44（`d26be6ecb`，2026-11-27）加入 ZCode 表单，fork 在 `2026-12-01-sync-upstream-v444-v445` 轮（v4.0.45-1）带入，没有把新应用接进映射，也没有隐藏入口。此后每个发布版本都带着这个问题，直到 v4.0.62-1。
- 影响：fork 功能在新应用上的真实缺陷；“上游每新增一个走 `ProviderFormFull` 的应用都会复现”。
- 建议：给 zcode 补映射并在 `syncAppState` 调 `resetZcodeState`，或对未覆盖的 `appId` 把 `importEntry` 置空。更稳妥的是让 `buildImportedSettingsConfig` 对未覆盖应用返回 `null`，由调用方直接拒绝并提示。加一条“每个走 `ProviderFormFull` 的 appId 要么有映射、要么不显示入口”的测试。

### 3.2 中（12）

#### M-01 Claude 表单 Stack 布局高级区被误加模型选择器门控

- 来源：前端 FE-01。证据：`src/components/providers/forms/ClaudeFormFields.tsx:1380-1381` 条件为 `shouldShowModelSelector && !isCopilotPreset`，上游 v4.0.62 同位置是 `!isCopilotPreset`。`shouldShowModelSelector` 来自 `ProviderForm.tsx:3080`（`category !== "official"`）。块内是完整 URL 开关与自定义 UA / 请求头体覆盖等，与模型选择器无关。
- 来历：v4.0.9 轮（`2026-10-12-sync-upstream-v409`）。上游 v4.0.9 重排了 Stack 布局这段嵌套，重放 v4.0.1 轮的收尾提交 `chore: fix CI/release failures from the v4.0.1 sync`（现历史 `722f5c29b`，提交说明只写了 prettier 回排）时，条件由 `!isCopilotPreset` 改成了 `shouldShowModelSelector && !isCopilotPreset`，注释也一并改写。按发布 tag 核对：v4.0.1-1 至 v4.0.8-1 没有这个条件，v4.0.9-1 起每个发布版本都带着。
- 影响：Claude 官方类供应商在聚合（Stack）布局下编辑时，上游可见的高级区整块消失。
- 建议：恢复上游条件与注释；补一条 `category === "official"` + `variant === "stack"` 能看到 `providerForm.advancedOptionsToggle` 的回归测试。

#### M-02 模型快捷切换仍按上游 v4.0.13 之前的旧规则剥离 Haiku 的 1M 标记

- 来源：前端 FE-04。证据：`src/utils/providerModelUtils.ts:57`、`:76-82`、`:233`、`:279-285`（`env[CLAUDE_HAIKU_FIELD] = base;`）；`providerModelUtils.test.ts:336` 与 `ClaudeFormFields.test.tsx`（“一键设置把兜底模型写入全部角色，Haiku 剥离 1M 标记”）把旧规则锁死。上游 `3d46e06cf`（v4.0.13）已允许 Haiku 声明 1M，fork 表单跟上了（`ClaudeFormFields.tsx:835-836` 的注释自己写明了）。
- 来历：fork 工具层写于 2026-08-19，沿用当时上游语义；v4.0.15 轮（`2026-10-18-sync-upstream-v415`）带入上游改动时没有回头改 fork 的工具层。
- 影响：用户在表单给 Haiku 勾了 1M，回主页用徽章快捷切换一次模型，`[1m]` 被静默剥掉；同一份配置两个入口结果不同。
- 建议：让 `CLAUDE_MODEL_FIELDS` / `CLAUDE_ONE_M_TOGGLE_FIELDS` 包含 Haiku 字段，删除特例，同步改 4 条测试。

#### M-03 托盘面板可见性判定与上游不一致

- 来源：后端 B-02。证据：fork `src-tauri/src/tray_panel.rs:474-478` 的 `panel_visible()` 只看 `window.is_visible()`；上游判定 `tray_panel.rs:746-751` 是 `PENDING_REVEAL || is_visible`，并有 300ms 失焦宽限（`tray_panel.rs:55-56`、`:703-716`）。fork 左键分支在 `tray.rs:3711-3719` 先用自己的判定再调 `toggle()`。
- 来历：上游 v4.0.16（`77c6dc793`，#8432）引入面板；fork 在 v4.0.16 轮（`2026-10-20-sync-upstream-v416`）把左键处理迁入 `tray_panel` 时新增了这个 helper。
- 影响：面板开着时点托盘图标，失焦先把面板藏掉，fork 判定“面板关着”→ 结果是“面板关掉 + 主窗口被切换”，与注释承诺不符。
- 建议：复用上游 `is_panel_active`（开成 `pub(crate)`），不要另写只看 `is_visible()` 的判定。

#### M-04 `src-tauri/src/services/stream_check.rs` 是 821 行的孤儿文件

- 来源：后端 B-03。证据：文件在树里且与上游逐字节相同，但 `src-tauri/src/services/mod.rs` 没有 `pub mod stream_check;`，不参与编译。
- 来历：fork 在 v3.20.2 轮（`2026-09-09-sync-upstream`）移除 stream_check 链路时删了命令与 DAO，留下了服务实现。
- 影响：每次上游改这个文件，fork 都要照常合并一个永远不参与构建的文件；为了让相关函数“看起来还有人用”，又派生出 M-05。
- 建议：删除该文件。“表结构保留”不需要保留服务实现。

#### M-05 `#[allow(dead_code)]` 与注释已失效、与事实相反

- 来源：后端 B-04、B-05。证据：`src-tauri/src/proxy/error.rs:218-219`、`:236`、`:274`（注释称“仅供上游孤儿服务使用”，实际调用方是 `proxy/forwarder/send.rs:196-201`，上游 v4.0.48 `45ed28180`）；`src-tauri/src/proxy/http_client.rs:430-432`（注释称“没有调用方”，实际调用方 `usage_script.rs:302`，上游 v4.0.40 `dce5608be`）。
- 来历：分别在 `2026-11-27-sync-upstream-v441-v443`（`7927cf272`）与 `2026-11-09-sync-upstream-v428`（`f62180b28`）轮加入；之后同步带入了调用方，allow 没有撤。
- 影响：现在压不住任何告警；将来上游若再去掉调用方，fork 不会出现 dead_code 警告。注释会误导下一轮同步继续维护“孤儿”叙事。
- 建议：删除这三处 allow 与两段注释；配合 M-04 一起做。

#### M-06 上游已删除的 `ProviderActions.tsx` 被 fork 整份保留，滞留 29 个发布版本

- 来源：历史漂移比对（A3），本会话逐 tag 核对。
- 证据：上游 `4aab608f7`（2026-10-02，v4.0.1 之前的 v7 模式层重构）删除 `src/components/providers/ProviderActions.tsx`。fork 改过这个文件，v4.0.1 轮（`2026-10-05-sync-upstream-v401`）重放 `feat(connectivity-test): 供应商列表集成…` 时遇到 modify/delete 冲突，解决方式是整份保留：v4.0.1-1 到 v4.0.35-1 共 29 个发布 tag 里该文件都是 497 行，源码里没有任何引用（只剩一个测试里遗留的 `vi.mock`）；直到 v4.0.38 轮（2026-11-22）引入 knip 才由 `bba5c2567` 删除。同一轮的 `2026-10-05-sync-upstream-v401/verification.md:27` 还记载当轮在 HOW_TO 里写入了“已删组件……移植到新位置、不复活旧文件的指引”。
- 影响：死文件不进打包产物，对用户无影响；但说明“上游删除的文件”在 v4.0.38 之前从未被核对过。
- 建议：同步规格增加一条硬性检查——对“上游本轮删除/重命名的文件”逐个给出处置（跟删 / fork 自用并登记 / 迁移），knip 保持在门禁里。

#### M-07 fork 自己的 3 个单测在冲突解决中被静默冲掉，至今未恢复

- 来源：历史漂移比对（A3），本会话逐 tag 核对。
- 证据：v3.20.4-2 的 `src-tauri/src/services/provider/gemini_auth.rs:160-185` 有 fork 写的 3 个测试（`detects_packycode_from_second_website_url`、`second_website_url_with_packyapi_keyword_also_matches`、`unrelated_second_website_url_stays_generic`）。上游 `fb5645370`（2026-09-27）重写了该文件，v4.0.1 轮冲突解决后这 3 个测试消失，v4.0.1-1 与 HEAD 均不存在；被测的生产逻辑 `gemini_auth.rs:68`（第二官网链接参与 Packycode 识别）还在。
- 影响：fork 功能失去了全部直接测试覆盖；43 轮验证报告无一发现。
- 建议：把 3 个测试补回 `gemini_auth.rs` 的测试模块；同步规格增加“fork 自己的测试文件/测试段在冲突解决前后逐段对照”。

#### M-08 397 个“fork 专属”locale 键里 272 个是死键，且全部被一致性测试豁免

- 来源：locale 专项核对，`evidence/locale-refs.out`、`locale-check.out`。
- 证据（HEAD en.json 相对上游 v4.0.62 en.json 多出的 397 个键）：
  - 125 个在用：101 个 fork 自己的键 + 19 个上游已删但 fork 代码仍在引用的键 + 5 个经 `ConnectivityDetailDialog.tsx:67` 动态拼接引用的键。
  - 270 个是**上游早已删除、fork 代码也不再用**的旧键：125 个上游最后一次出现在 v3.20.4（v4.0.1 轮进入），142 个最后出现在 v4.0.33（v4.0.35 轮进入），3 个零散。
  - 2 个是 fork 自己已不用的键：`provider.batchConnectivityTest`、`provider.batchConnectivityStop`。
  - 时间线：fork 专属键 104（v3.20.4-2）→ 282（v4.0.1-1，+178）→ 250（v4.0.32-1，清理了 34 个）→ 397（v4.0.35-1，+147）→ 至今 397。
  - `src/config/forkOnlyLocaleKeys.ts:35` 的清单把这 397 个全部登记为“fork 专属”；`tests/config/localeParity.test.ts`、`localeCoverage.test.ts` 对清单内键豁免全部一致性校验。
  - 其它 locale 问题：`FORK_REMOVED_LOCALE_KEYS`（`forkOnlyLocaleKeys.ts:435`）声称 5 个 `streamCheck.*` 键“fork 有意不含”，实际 8 个语种文件里都在；ja / zh-TW 缺 `provider.addProviderTip`、`providerForm.quickSetSuccessWithReview`；de / ko / ru / tr 没有任何 fork 键（回退英文）；fork 改写了 3 个上游键的文案（`provider.connectivityCheck`、`settings.general.trayStyleHelp`、`tutorial.add.body`）。
- 来历：v4.0.1 轮与 v4.0.35 轮（`2026-11-19-sync-upstream-v433-v435`）冲突解决时对 locale 文件整段保留了 fork 一侧；此后每轮“fork-only 数量不变、清单零增删”的检查把这个状态固化了下来。
- 影响：en / zh 各带 397 个 fork 键（其中 272 个已无引用），ja / zh-TW 各 395 个；de / ko / ru / tr 没有任何 fork 键（回退英文）。更重要的是一致性测试对这些键完全失效，真正的 fork 文案缺译（ja/zh-TW 的 2 个键）长期无人发现。
- 建议：按 `locale-refs.py` 的口径重算清单（en 叶键 − 上游 en 叶键 − 代码引用键），删除无引用键；`FORK_ONLY_LOCALE_KEYS` 只保留真正在用的约 125 个；parity 测试改为只豁免这 125 个。

#### M-09 历史提交中 146/287 个带未解决的冲突标记，v462 只报了 5 个引入提交

- 证据：`v4.0.62^{}..main` 的 287 个提交里 146 个的文件内容含 `<<<<<<<` / `=======`（`proxy/providers/claude.rs` ×137、`codex.rs` ×137、`database/backup.rs` ×127、`database/tests.rs` ×21、`UpdateContext.tsx` ×6、`gemini_auth.rs` ×5、`ProviderList.test.tsx` ×3、`forkOfficialAllowlist.ts` ×3）；形态是文件尾悬空的 `#[cfg(test)]` + `<<<<<<< HEAD` + `mod tests;` + `=======`。最早的是 `09e8f8b4e`（作者日期 2026-08-20），最新的是 `6e36d961e`（作者日期 2026-11-15，`chore(native): archive sync-upstream-v432`）；由于每轮 rebase，这些提交的提交日期都是 2026-12。各发布 tag 自身的树是干净的。逐轮链中的比例：v4.0.1 轮 29/111，v4.0.10 轮 69/142，v4.0.20–35 轮约 65，v4.0.45 轮 162/240，v4.0.60–62 轮 146。
- 对照：`docs/comet/archive/2026-12-26-sync-upstream-v462/verification.md:113`、`:126` 写“fork 历史中 5 个旧提交的中间态带冲突标记……本轮重放未新增”。经复核，**引入标记的提交确实只有 5 个**（`2e837b077`、`3cf004634`、`1a4b4046f`、`7d4fc18d7`、`09e8f8b4e`），这句话本身属实；问题在于只给了引入数、没给受影响量级（最新 tag `v4.0.62-1` 为非合并 283 个提交中 146 个，`v4.0.62^{}..main` 为 287 个中 146 个），并且 20 份近期报告里有 14 份全文不提、其余多数只查最终树。`09e8f8b4e`（`UpdateContext.tsx` 里的标记，第 99 / 124 / 126 行）是 v4.0.43 轮（`2026-11-27-sync-upstream-v441-v443`）新带进历史的，该轮报告对冲突标记 0 次命中。`docs/HOW_TO_REBASE_UPSTREAM.md:653` 记录过一次事故（断言失败后仍继续暂存，把冲突标记提交进 `tray/tests.rs`）。
- 影响：这些中间态提交不可构建，`git bisect` 在 fork 历史上不可用；重放到这些提交时 git 会报 `could not parse conflict hunks`（HOW_TO `:457`、`:473` 记录过），每轮都要人工绕行。README“始终保持可干净 rebase”的说法不成立。
- 建议：下一轮同步时一次性整理历史（在重放每个提交时就解决干净），或在 HOW_TO 里把“中间态允许带标记”明确为已知欠账并停止在报告里低报数量。

#### M-10 验证报告：独立性不足，且存在结构性盲区

- 名义独立 ≠ 实际重跑：45 份中 35 份写“已完成检查，验证结果已确认 / 需确认”（独立 Verifier），10 份自审；但逐份核对（§7、`evidence/evidence-early.md`、`evidence/evidence-late.md`）后，前半段 25 轮里 Verifier 自己重跑构建与测试的只有 6 轮（v406、v408、v412、v416、v420、v425；完整自跑全量门禁的只有 v420、v425），14 轮是“采信 / 复用 / 沿用 Runtime 记录”，0918 与 v415 连 Runtime 记录都没有；后半段 20 轮里全量实跑的是 v436-v438、v444-v445、v448、v450、v454，v426 只登记了 `cargo fmt --check` 与只读取证脚本两项却在摘要写“重跑套件实测”（`2026-11-08-sync-upstream-v426/verification.md:15` 对 `:37-42` 的检查表），v428 同一文件 `:58` 写“重套件由独立 Verifier 亲自执行取证”、`:68` 写“复用 Builder…未由 Verifier 独立重跑”，v440 显式 `reuse-full-frontend-checks` / `reuse-backend-checks`（`2026-11-26-sync-upstream-v440/verification.md:45-46`），v452 是 Builder 中断后的接手会话按 recover-result 补录（`2026-12-11-sync-upstream-v452/verification.md:92`、`:102`），v458 只核对分批日志（`2026-12-19-sync-upstream-latest-minor/verification.md:44-45`），v462 有 16 项 `reused` / 5 项 `rerun`；v446-v447、v459 的检查表与 Builder 证据逐字相同（`2026-12-03-sync-upstream-v446-v447/verification.md:43` 标题即“Agent 报告的检查”）；v433-v435 自审（`:84`）却在摘要写“独立重验”。自审或复用的轮次里，检查表仍把所有结果一视同仁记为 passed。
- 内部数字对不上：v460 `verification.md:28`、`:42`、`:62` 都写“方向 B 5 行”，`:42` 括号内却列出 4+2+1+5+2+1=15 项（`scripts/fidelity-v460.py:314-318` 也是 15 项）；v428 `:21` 写 merge-base 是 `f621d4216`（那是 v4.0.26 的基线），实际是 `8656ebd91`，仍判 passed；v441-v443 `:65` 记“1 个瞬时失败”却没记用例名；v433-v435 `:36` 的算式“332 = 219 重放 + 本轮提交”漏了上游 112 个提交。
- 失败 / 中止 / 被排除被记成通过：`2026-12-08-claude-auto-review-model-sync/verification.md:38-39` 排除了 `tests/config/ciWorkflow.test.ts` 后写全量通过，而 Builder 证据 `:52-53` 是 failed；`2026-12-19-sync-upstream-latest-minor/verification.md:68`、`:76` 写 `pnpm install --frozen-lockfile` 被交互提示中止仍判全过；v459 `:44`、`:59` 丢弃了一次 Homebrew clippy 失败且无日志；v424 `:30`、`:77` 点名的 `cargo nextest run` 未执行仍记 pass。
- 盲区：43 轮的验收项全部是“本轮重放结构 + 本轮落地行数 + 门禁 + 版本/物料”。没有任何一轮验收“上游本轮删除的文件/函数/测试/键在 fork 里的去向”“fork 自己的测试段是否完整”“fork-only 键的来历”。M-06、M-07、M-08、B-09 都落在这些盲区里；H-01 / H-02 这类“上游重构或新增后 fork 副本 / 映射没跟上”也从未被检查——fork 功能靠符号 grep 确认“在位”，不验证行为。
- 流程之外是盲区：grokbuild 快捷切换从写出来到 2026-12-13 `fix-grokbuild-quick-switch` 修复前一直是坏的（`docs/HOW_TO_REBASE_UPSTREAM.md:663`；v453 `:105` 记为“既存差异，待用户决定”），只在同步轮次里被人工看到、在流程外修掉；v4.0.51-1 的带外 merge（M-12）没有任何验收报告。
- 同义反复的检查：多轮验收写“`forkOnlyLocaleKeys.ts` 与实测 fork-only 差集一致”，而差集本身就是清单的定义（`scripts/fidelity-v462.py:593` `current_fork_only = set(current_leaves) - upstream_set`），必然通过；v428–v453 的 13 份保真脚本没有判定逻辑也被记成 passed（M-11）。
- 已知限制没有生命周期：上一轮的“风险与跳过的工作”下一轮从不复核——历史冲突标记从 v406 点名到 v462 只报“5 个旧提交”（M-09），`FORK_REMOVED_LOCALE_KEYS` 的 5 个 `streamCheck.*` 键到 v462 `:115` 才写明其实仍在 en.json，侧栏面板显隐（`visibleSidebarPanels`）在 `tests/` 下没有任何回归用例（v454 `:79` 自述），Windows 上的检查在打 tag 前从未跑过（v4.0.62-1 交付后 Windows CI clippy 失败，由 tag 之后的 `6b66a9d8f` 修复，`docs/HOW_TO_REBASE_UPSTREAM.md:740`）。
- 正面结论：机械部分的数字是可信的——本次重算 13 个带 `replay-map.tsv` 轮次的行数与 same/diff/dropped 计数，全部与报告一致；对应 fork tag 的版本串与报告一致（唯一例外 `v4.0.24-2`，见 §7.2）；前半段 25 份报告的结构数字（上游提交数、fork tag 提交数、merge-base）全部复算一致；v403 抓到 Builder 夸大、v409 首轮 FAIL 后返工、v436-v438 首轮判 format 失败后再过，是验收真正起作用的样本。
- 建议：同步规格的验收项里增加三类“负向检查”（上游删除去向、fork 测试段对照、fork-only 键来历）和一条“上游改动交集文件逐个审阅”；要求 Verify 独立执行、报告把 `reused` 与独立实跑分开统计；每轮固定输出历史冲突标记提交数；验收表数字由命令输出生成；上一轮已知限制列入下一轮必查项；打 tag 前跑一次 Windows CI。

#### M-11 保真脚本只验本轮，对前几轮的遗漏是盲的

- 证据：`scripts/` 下 18 个 `fidelity-*.py`（v428 … v462，共 3863 行），每轮新增一个并把期望值写死在脚本里（如 `fidelity-v462.py:26` `EXPECTED_REPLAYED = 281`、`:631` `683`、`:659` `397`）；locale 段的“fork 专属”定义是差集（见 M-10）。
- 其中 `fidelity-v428.py` … `fidelity-v453.py` 共 **13 份没有任何 `exit(`**（没有判定逻辑，只打印 TOTAL A / TOTAL B）；v454 起的 5 份（v454、v458、v459、v460、v462）才有 verdict，且“预期残差”由 Builder 事后写进脚本（如 `fidelity-v460.py:314-318`）。当年报告仍把这 13 份无判定脚本记成 `passed / exit 0`（如 `2026-11-09-sync-upstream-v428/verification.md:40`）。
- 影响：脚本能证明“本轮没有新增丢失”（v4.0.38 轮确实靠它发现并当场恢复了 `save_provider` 的 `website_url_2` 列），但证明不了“fork 现在带的东西都是该带的”。M-08 的 270 个死键就是这样跨轮累积的；无判定逻辑的 13 份连“本轮没丢”都证明不了。
- 建议：把跨轮检查（上游删除去向、fork-only 键来历、fork 测试段清单）做成一个不随轮次变化的常驻脚本，而不是每轮复制一份改常量。

#### M-12 v4.0.51-1 的上游同步是流程外的 merge，丢了 `codegen-units = 1` 与 CI 定制，没有任何验收报告

- 证据：
  - `git log --first-parent 'v4.0.50-2^{}..v4.0.51-1^{}'` 只有 3 个提交：`7a2b3bdf3`（2026-12-10，`merge: sync upstream v4.0.51`，双亲 `ddabfc6e4` + `53d25c999` = `v4.0.51^{}`）→ `35d9b4b17`（`ci(fork): make WSL2 steps non-blocking with continue-on-error`）→ `03d86bca8`（`chore(release): v4.0.51-1`）。
  - `docs/comet/archive/` 下没有 v4.0.51 的同步 change（`2026-12-08-sync-upstream-v450` 与 `2026-12-11-sync-upstream-v452` 之间为空）；其余非同步重发 tag 都能对上同日功能 change，只有 `v4.0.51-1` 没有。
  - `src-tauri/Cargo.toml` 的 `codegen-units`：`v4.0.50-1` = 1、`v4.0.50-2` = 1、**`v4.0.51-1` = 16**（连同上游注释）、`v4.0.52-1` = 1、`v4.0.62-1` = 1；`README.md:116` 写的是「`codegen-units = 1`，不采纳上游的 16」。
  - `.github/workflows/ci.yml` 相对上游同 tag：`v4.0.50-2` 为 +71 −35（删 `schedule:` 与 `workflow_dispatch:`，带注释「fork：不保留定时全量与手动触发…」「fork：push 到 main 全量跑…」，以及两行 `if: github.event_name != 'pull_request' || needs.changes.outputs.frontend == 'true'`）；`v4.0.51-1` 只剩 +5；HEAD 为 +9 −2（`macos-15-intel` runner + 5 处 `continue-on-error`）。`v4.0.51-1` 与 `v4.0.62-1` 的 ci.yml 都已恢复 `schedule:` 与 `workflow_dispatch:`。**这批 fork 的 CI 定制被合并时整份取上游覆盖，之后一直没有恢复。**
  - v452 重放把这个 merge 当空提交丢弃（`docs/comet/archive/2026-12-11-sync-upstream-v452/replay-map.tsv` 第 251 行），`codegen-units = 1` 被顺带恢复、ci.yml 的定制没有；v452 报告只字未提上一轮丢过这些。
  - `README.md:115`「CI 保留 WSL2 契约测试、nextest、`continue-on-error` 等 fork 约定」与事实不符：nextest / WSL2 job 本来就是上游的，HEAD 相对上游只剩 runner 与 `continue-on-error`。
- 来历：2026-12-10 的带外 merge，未走 Comet 同步流程（无 brief / verification / replay-map / 保真脚本）。
- 影响：`v4.0.51-1` 一个发布版本带着上游的 `codegen-units = 16` 构建出去，与 README 声明相反；fork 为 CI 做的定时触发裁剪与路径过滤丢失且无人察觉；这是唯一一次“没有验收的同步”，靠下一轮重放才偶然恢复了一半。
- 建议：禁止用 merge 方式同步上游；任何触碰上游内容的提交都要产出同样的 replay-map 与保真证据；每轮对比 `Cargo.toml` / `ci.yml` / `release.yml` 相对上游的差异行数，变化即报；评估是否恢复 ci.yml 的 `schedule:` / `workflow_dispatch:` 裁剪，并修正 `README.md:115`。

### 3.3 低（33）

完整证据与建议见 `evidence/review-frontend.md` §2、`evidence/review-backend.md` §2。

| ID | 问题 | 证据（文件:行号） | 建议 |
| --- | --- | --- | --- |
| L-01 | API 格式选择器搬进端点行后，official 类别的 Claude 供应商不再显示“上游格式”与直连格式警告，思考档位却仍会单独出现 | `ClaudeFormFields.tsx:1022-1044`、`:1060-1066`；`ProviderForm.tsx:2495-2496`（FE-02） | 把 `copilotFormatFallback` 放宽为通用兜底 |
| L-02 | 应用内更新链路只拆了一半：`UpdateProvider` 仍在，`checkForUpdate` 恒返回 up-to-date，三处 `hasUpdate` UI 不可达 | `src/lib/updater.ts:15-24`、`src/contexts/UpdateContext.tsx:31-113`、`Sidebar.tsx:396-397`、`AboutSection.tsx:175-214`（FE-05） | 缩成常量桩并删掉死分支 |
| L-03 | 数据库过新的恢复界面显示“发现新版本 v<当前版本>”，点“升级应用”后切成“升级也无法解决” | `src-tauri/src/commands/settings.rs:419-423`、`DatabaseUpgrade.tsx:56-62`、`:76-80`、`:149-172`（FE-06） | 点击后保持原状态，文案去掉版本号 |
| L-04 | 右键菜单的“连通性检查”没有套用卡片的 `shouldShowTestEntry` 门控（v4.0.1 轮删掉了 ProviderCard 自己的守卫） | `ProviderList.tsx:825-833` 对比 `:1012-1016`（FE-07） | 两处共用同一个 `testHandlerFor(provider)` |
| L-05 | `ProviderCard` 官网链接行 JSX 逐字重复两份，displayUrl 按钮三份 | `ProviderCard.tsx:494-524` 对比 `:760-789`（FE-08） | 复用 `websiteLinksRow` |
| L-06 | 传了没人用的 prop、逐字重复的辅助函数、两套“当前模型”读取 | `ProviderPresetSelector.tsx:151`、`ProviderImportEntry.tsx:27`、`ProviderForm.tsx:369-377`、`providerModelIds.ts:77-95`（FE-09） | 删除或合并 |
| L-07 | 1M 表头“一键全选”在任一角色行为空时无法再取消，且绕过 Copilot 的逐行禁用 | `ClaudeFormFields.tsx:837-846`、`:1495-1508`（FE-10） | 只对非空模型求值并复用逐行逻辑 |
| L-08 | Claude“一键设置”两套实现，应用内走不到的那套仍在 | `ClaudeFormFields.tsx:1112-1131`（FE-11） | `onQuickSetModels` 设为必填 |
| L-09 | fork 新增文件里的死导出；`knip.json` 忽略 `src/components/ui/**` 把它们藏起来 | `src/components/ui/table.tsx:43-56`、`:100-110`；`useConnectivityProbe.ts:161-164`；`knip.json:4`（FE-12） | 删除死导出，收窄 knip 忽略范围 |
| L-10 | `forkOnlyLocaleKeys.ts` 的注释与事实不符 | `:23-24`（称 `providerForm.requiredFields` 仍在使用，实际无引用）、`:6-7`（见 M-08）（FE-13） | 随 M-08 一起修正 |
| L-11 | DevPanel 硬编码的 fork 版本号停留在 `3.19.2-fork.1` | `src/components/devpanel/DevPanel.tsx:12-13`（FE-14） | 改读 `getVersion()` |
| L-12 | 重复的默认值与比较器 | `GeneralSection.tsx:439-445`、`src/lib/query/mutations.ts:38-59`（FE-15） | 复用 `DEFAULT_VISIBLE_SIDEBAR_PANELS` 与上游比较器 |
| L-13 | `hidden` 预设过滤目前全是空操作，gemini 分支没有套用 | `ProviderForm.tsx:1126-1139`；`git grep "hidden: true"` 为 0（FE-16） | 要么真用起来，要么删掉这批接口字段 |
| L-14 | `connectivityEntry.ts` 注释声称“与后端同口径、三处共用”，与事实不符 | `connectivityEntry.ts:12-14`、`:27`；`useConnectivityProbe.ts:13`（FE-17） | 抽一个共享常量 |
| L-15 | 更新域孤儿文案键 | `autoUpdate.*` 11 个、`settings.updat*`、`dbUpgrade.preparing/downloading`（FE-18） | 随 L-02 一起清理 |
| L-16 | `is_portable_mode` 回退成上游重构前的内联实现（上游 v4.0.32 `6f6671c1e` 把它改成委托 `app_update::is_portable()`，fork 在 v4.0.32 轮重放“关闭更新器”提交时一并回退）；行为等价，只是结构没跟上 | `src-tauri/src/commands/misc.rs:85-92`（B-06） | 保留一个 `is_portable() -> bool` |
| L-17 | 上游 v4.0.39（#9798）删掉的 `#![allow(non_snake_case)]`，fork 在 v4.0.40 轮没有跟删 | `src-tauri/src/commands/settings.rs:1`（B-07） | 删除 |
| L-18 | `live.rs` 测试模块里 8 行无主文档注释 | `services/provider/live.rs:2088-2095`（B-08） | 删除 |
| L-19 | `sanitize_claude_settings_for_live` 是只有自身测试调用的死函数（上游 v4.0.0 已删，fork 在 v4.0.1 轮没有跟删） | `services/provider/live.rs:21-36`（B-09） | 删除函数与其测试 |
| L-20 | 上游保留策略测试被翻转（`stream_check_logs` 旧行数断言由 0 改成 1，v4.0.40 轮带入该测试时改的）；fork 删了 DAO 之后这张表的旧行永不过期 | `database/backup/tests.rs:2583-2587`、`backup.rs:580-599`（B-10） | 保留上游那一行清理并把断言改回，或明确记录并做一次性清空 |
| L-21 | 模块树文档仍列已删除的 `dao/stream_check.rs` | `src-tauri/src/database/mod.rs:31`（B-11） | 删除该行 |
| L-22 | Windows 专用 `allow(dead_code)` 盖住上游自身的测试辅助函数告警（有记录的 CI 边界） | `commands/tool_discovery.rs:1961-1963`（B-12） | 旁注“上游修复后删除” |
| L-23 | 三处测试注释停留在 `SCHEMA_VERSION=24/25` | `database/schema.rs:5755`、`:5802`、`:5977`（B-13） | 改成不写版本号 |
| L-24 | 两个永久 `#[ignore]` 的性能基准放在上游测试文件里；上游 v4.0.35 删掉了它们，fork 在 v4.0.35 轮由只有主题行的 overlay 提交 `cab6d4ceef`（`chore(sync): finalize upstream v4.0.35 overlay`）整批加回 | `database/backup/tests.rs:2626-2859`；`cab6d4ceef`（B-14） | 移到 `benches/` 或删除 |
| L-25 | vitest 全局 `testTimeout: 30000`（上游无此设置；2026-09-23 轮有记录：PiProviderForm 测试超过 5 秒） | `vitest.config.ts:24`；`docs/comet/archive/2026-09-23-sync-upstream-latest/brief.md:45` | 改为按文件设置超时 |
| L-26 | 测试环境把 `IS_FORK_BUILD` 全局固定为 `false`，fork 分支默认不被覆盖 | `tests/setupTests.ts:14-17` | 保持现状但补一条说明，或改成按测试文件显式声明 |
| L-27 | `vitest.config.ts` 的 `define` 缺 `__CCS_DEV_PANEL__`（workspace 两个项目都有） | `vitest.config.ts:7` 对比 `vitest.workspace.ts:9-10` | 补齐或删除顶层重复定义 |
| L-28 | `readmeParity.test.ts` 对 7 份本地化 README 的 3 项结构校验失效（fork 的 README.md 不是上游英文版）。当前这 7 份与上游 v4.0.62 逐字节一致，没有实际漂移 | `tests/config/readmeParity.test.ts:42-47` | 改为与上游 tag 的英文 README 对比 |
| L-29 | README 差异清单与代码不一致（见 §8.4） | `README.md:34`、`:62`、`:76`、`:88`、`:103`、`:115`、`:116` | 随对应修复更新 README |
| L-30 | `DeepLinkImportDialog.test.tsx` 三处断言由同步断言改为 `waitFor` | `tests/components/DeepLinkImportDialog.test.tsx`（+4 −3） | 可接受，保持 |
| L-31 | 上游 v4.0.32 删除的 `src/components/ui/table.tsx` 被 fork 整份保留自用（`ConnectivityTestDialog.tsx:37`），未在 README 登记；`package.json:44` 的 knip 依赖不在字母序位置 | `src/components/ui/table.tsx`（121 行） | 在 README / HOW_TO §4 登记为 fork 自维护文件 |
| L-32 | 源码改动藏在归档提交里：`chore: archive comet-native claude-model-quick-access` 实际改了 `ClaudeFormFields.tsx`（213 行）、`ProviderCard.tsx`、`Sidebar.tsx`、`UpdateContext.tsx`、`forkOfficialAllowlist.ts` 及两个测试文件 | 现历史 `fda5ccced`（2026-08-21） | 归档提交只放文档 |
| L-33 | `ci.yml` 的 WSL2 job 5 处 `continue-on-error` 与 `macos-15-intel` runner（README「CI 边界」已记录） | `.github/workflows/ci.yml:382`、`:530`、`:542`、`:571`、`:595`、`:609` | 保持；建议给上游提 issue 修掉 `vite_global_manifest_at` 的告警后移除 L-22 |

## 4. 终态差异面逐文件结论（A2）

`git diff v4.0.62^{}..19326c3ab --name-status`：修改 134、新增 542、删除 9。A2 约定范围内的文件全部有归类结论，完整逐文件表在证据文件里：

| 范围 | 文件数 | 逐文件表 | 非“fork 有意改动”的条目 |
| --- | --- | --- | --- |
| `src/` | 修改 48、删除 3、新增 26 | `evidence/review-frontend.md` §1.1–1.3 | H-02、L-01–L-15、L-31 |
| `src-tauri/` | 修改 42、删除 4、新增 5（另有 2 个未改动但已陈旧） | `evidence/review-backend.md` §1.1–1.3 | H-01、M-03、M-04、M-05、L-03、L-16–L-24 |
| `src/i18n/locales/` | 修改 8 | 本报告 M-08、§8.1 | M-08、L-10、L-15 |
| `tests/` | 修改 25、删除 2、新增 21 | §4.3 | L-26、L-28、L-30 |
| 配置与 CI | 修改 9、新增 1 | §4.4 | L-09、L-25、L-27、L-31、L-33 |
| `README.md`、`CHANGELOG.md` | 修改 2 | §4.5 | L-29 |

范围之外但值得一提：`docs/` 新增 468 个文件、`scripts/` 新增 20 个（其中 18 个是每轮一份的保真脚本，见 M-11）。

### 4.1 `src/`（摘要）

- 48 个修改文件中，12 个带冲突残留、死分支或可疑改动，全部对应 §3 的条目；其余 36 个是纯 fork 有意改动（其中 10 个只是 `hidden` 预设过滤的空操作，L-13）。
- 3 个删除文件（`AutoUpdatePrompt.tsx`、`useStreamCheck.ts`、`lib/api/connectivity-check.ts`）对应有意移除的功能，无悬空引用。
- 26 个新增文件全部是 fork 功能文件；其中 `ui/table.tsx`（L-31）、`forkOnlyLocaleKeys.ts`（M-08、L-10）有问题。
- 前端审查的结论：未发现上游 v4.0.45–v4.0.62 新增的前端代码被吃掉。

### 4.2 `src-tauri/`（摘要）

- `Cargo.toml` 恰好四处差异（版本、repository、删 `tauri-plugin-updater`、`codegen-units`）；`Cargo.lock` 少 13 个 crate，全部在 `tauri-plugin-updater` 的依赖树内。
- `schema.rs` 迁移链与上游对齐（`SCHEMA_VERSION` 两侧都是 31），fork 的每一步迁移都是上游同名步骤的超集。
- 384/384 个 `tauri::command` 已注册；除 `services/stream_check.rs` 外没有未声明的 `.rs` 文件。
- `tray/tests.rs` 没有削弱上游测试（96 个对 96 个，一删一增）。

### 4.3 `tests/`

| 类别 | 文件 | 结论 |
| --- | --- | --- |
| 删除 | `tests/components/AutoUpdatePrompt.test.tsx`、`tests/contexts/UpdateContext.autoUpdate.test.tsx` | 对应已移除的更新器，有意 |
| 放宽校验 | `tests/config/localeParity.test.ts`（+27 −7）、`localeCoverage.test.ts`（+4 −1）、`readmeParity.test.ts`（+20 −12） | 对 fork 专属键豁免一致性校验（M-08）；README 结构校验失效（L-28） |
| 改为 fork 行为 | `tests/components/AboutSection.test.tsx`（+17 −50） | 删除“自动下载”两个用例，改为“打开发布页”，有意；残留靠手工 mock 走到的死分支（L-02） |
| 断言放宽 | `DeepLinkImportDialog.test.tsx`（+4 −3） | 3 处 `toBeChecked` 包进 `waitFor`，L-30 |
| 适配 | `AppsPage.upgrades.test.tsx`（+8 −4） | 等按钮出现再断言，断言本身保留 |
| 适配 | `ProviderCard.usageExpansion.test.tsx`、`SwitchModePanel.test.tsx` | 删除对已移除的 `useStreamCheck` 的 mock |
| 有意 | `ProviderCard.xaiAccount.test.tsx`（+69 −5） | “instead of the website URL”改为“alongside”，对应双官网 |
| 有意 | `ProviderList.test.tsx`（+473 −6）、`ClaudeFormFields.test.tsx`（+219 −1）、`useAddProviderMutation.test.tsx`（+215 −3）、`useModelState.test.tsx`（+201）、`EditProviderDialog.test.tsx`、`ProviderPresetSelector.test.tsx`、`ProviderCardActions.test.tsx`、`ProviderForm.presetRows.golden.test.tsx` 及其快照（+25、+9）、`ClaudeDesktopProviderForm.test.tsx`、`GrokBuildProviderForm.test.tsx`、`AddProviderDialog.test.tsx`、`BasicFormFields.test.tsx` | 为 fork 功能新增用例或同步 fixture；本表各行合计即 25 个修改文件 |
| 配置 | `tests/setupTests.ts`（+6）、`tests/msw/tauriMocks.ts`（+1）、`tests/config/claudeKeyFields.json`（+1） | L-26；`isTauri` 桩返回 false；关键字段清单与后端镜像一致 |
| 新增 21 个 | 连通性测试、模型徽章/快捷切换、跨应用导入、双官网、添加供应商入口、发布说明等 | fork 新增测试，有意 |

全仓没有 `.skip` / `.only` / `.todo` / `@ts-ignore` / `eslint-disable` / `console.log`，与上游一致。后端 `#[allow(dead_code)]` fork 5 处（上游 0，见 M-05、L-19、L-22）；`#[ignore]` fork 18 个（上游 16，多出的是 L-24 的两个性能基准）。

### 4.4 配置与 CI

| 文件 | 结论 |
| --- | --- |
| `.github/workflows/ci.yml` | 相对上游 v4.0.62 仅 +9 −2：`macos-15-intel` runner 与 5 处 `continue-on-error`（L-33，有记录）。原 fork 定制（删 `schedule:` / `workflow_dispatch:`、路径过滤 `if:`）在 v4.0.51-1 带外 merge 时被整份取上游覆盖、未恢复（M-12）；仓库守卫在 `release.yml`，nextest / WSL2 job 是上游自带 |
| `.github/workflows/release.yml` | 有意：`github.repository == 'tunecc/cc-switch' && contains(github.ref_name, '-')` 守卫（`:20`、`:227`），只发 Windows x64 与 macOS arm64，未签名 |
| `.github/workflows/rerun-unstarted.yml` | 有意：零步骤即被取消的 job 自动重跑，`run_attempt < 4` |
| `package.json` | 有意：版本、`dev:fork`、knip 脚本与依赖、format 扩展到 tests；knip 依赖顺序（L-31） |
| `pnpm-lock.yaml` | 有意：删 `tauri-plugin-updater`，加 knip |
| `knip.json` | 有意引入；`ignore` 含 `src/components/ui/**`（L-09）与 `scripts/*.d.mts` |
| `vite.config.ts` | 有意：`__CCS_FORK_BUILD__`、`__CCS_DEV_PANEL__` |
| `vitest.config.ts` | 有意：`__CCS_FORK_BUILD__`；全局 `testTimeout: 30000`（L-25）；缺 `__CCS_DEV_PANEL__`（L-27） |
| `vitest.workspace.ts` | 有意：两个项目的 define 都齐全 |
| `.gitignore` | 有意：+62 行 fork / Comet 忽略项 |

### 4.5 `README.md`、`CHANGELOG.md`

- `CHANGELOG.md`：同时保留上游段落与 fork 段落，有意。
- `README.md`：fork 专属页面，结构自洽；与代码不一致处见 §8.4（L-29）。

## 5. 历史逐轮漂移比对（A3）

### 5.1 方法

对每个 fork 发布 tag（共 60 个）与上一个 tag 做一轮比较：

- 输入：B = 上一轮的上游基线（`git merge-base <上一轮 fork tag> upstream/main`），O = 上一轮 fork tag，T = 本轮上游基线，A = 本轮 fork tag。比较范围是 src / src-tauri / tests / .github / package.json / pnpm-lock.yaml / knip.json / vite.config.ts / vitest.config.ts / vitest.workspace.ts / .gitignore（locale 另做键级分析）。
- 提交链：`T..A` 的非 merge 提交，按“主题 + 作者时间”与上一轮链配对，补丁的增删行多重集相同记“同”，不同记“改”，配不上记“新”，上一轮有而本轮没有记“丢”。
- 行级：四方的行多重集两两相减，标出“上一轮 fork 独有、本轮消失的行”“上游新增、fork 缺少的行”“上游删除、fork 又加回的行”等，再用 `drift_explain.py` 把每条差异落到具体提交与成因。
- 归类：**F** fork 同期提交（本轮新增的 fork 功能提交自己加删的行）；**I** 有记录的 fork 裁剪（关闭更新器、只发两个平台、移除 stream_check、版本号提交、API 格式选择器挪位、prettier 重排）；**V** 版本行；**M** overlay 批量提交（`chore(sync): finalize …` / `rebase onto …` / `chore(release)` 在重放链之外做的整批增删）；**X** 等价变化（文件间迁移、仅空白不同、fork 一直保留的增删）；**R** 冲突解决改写（需复核）。

完整逐轮表（59 行：57 轮比较 + 2 轮跳过）与 R / M 类的逐轮分布见 `evidence/drift-rounds.md`。

### 5.2 总览

全部 57 轮比较共标出 19,898 条行级差异：

| 类别 | 行数 | 占比 | 归因 |
| --- | ---: | ---: | --- |
| F fork 同期提交 | 15,404 | 77.4% | fork 同期功能提交，预期内 |
| I 有记录的 fork 裁剪 | 1,487 | 7.5% | 有记录的决策 |
| V 版本行 | 306 | 1.5% | 机械差异 |
| M overlay 批量提交 | 966 | 4.9% | 需逐轮看，见 5.4 |
| X 等价变化 | 358 | 1.8% | 预期内 |
| R 冲突解决改写 | 1,377 | 6.9% | 未解释，已逐条复核，见 5.3–5.4 |

提交层面：325 个“改”（提交还在但补丁相对上一轮变了，分布在 44 轮），14 个“丢”。**“上游新增、fork 没有任何提交去碰”的行全量为 0**——即没有发现上游新增代码被整块漏掉的轮次。

### 5.3 重灾区逐条复核

| 轮次（归档 change） | 上游区间 | 链：同/改/新/丢 | R / M | 复核结论 |
| --- | --- | --- | ---: | --- |
| v4.0.1-1（`2026-10-05-sync-upstream-v401`） | v3.20.4 → v4.0.1 | 74/30/7/5 | 774 / 0 | **问题最多的一轮**，见下 |
| v4.0.32-1（`2026-11-15-sync-upstream-v432`） | v4.0.31 → v4.0.32 | 203/13/3/0 | 9 / 113 | overlay 把上游删的 `table.tsx` 整份加回（L-31，合理）；清理了 34 个 fork-only 键；`is_portable_mode` 旧实现被带回（L-16）；655 行上游新增更新器代码被删（有意） |
| v4.0.35-1（`2026-11-19-sync-upstream-v433-v435`） | v4.0.32 → v4.0.35 | 201/17/3/1 | 18 / 138 | 只有主题行的 overlay `cab6d4ceef` 把上游在 v4.0.35 删掉的性能基准测试加回（L-24）；fork-only 键 250 → 397（M-08）；209 行更新器代码被删（有意） |
| v4.0.38-1（`2026-11-22-sync-upstream-v436-v438`） | v4.0.35 → v4.0.38 | 215/6/7/0 | 88 / 488 | rebase 把 `save_provider` 的 `website_url_2` 列冲掉，当轮 finalize 提交恢复（提交说明自述“rebase 静默丢弃”）；已逐 tag 核对，没有任何发布版本缺这一列。M 类 488 行中 341 行是删除 `ProviderActions.tsx`，其余是测试格式化与适配 |
| v4.0.40-1（`2026-11-26-sync-upstream-v440`） | v4.0.38 → v4.0.40 | 215/13/5/0 | 148 / 87 | overlay 改了 ci.yml、forkOnlyLocaleKeys、预设过滤等；R 类主要是 `ProviderCard.tsx` 78 行（早期 overlay 提交重放时改写）与测试文件迁移，终态由前端审查覆盖；本轮另有两处没跟上游：`#![allow(non_snake_case)]` 未删（L-17），`stream_check_logs` 保留策略测试的断言由 0 改成 1（L-20） |
| v4.0.43-1（`2026-11-27-sync-upstream-v441-v443`） | v4.0.40 → v4.0.43 | 222/10/2/1 | 92 / 6 | 上游删除 `useStreamCheck.ts`、`connectivity-check.ts`，fork 跟删；带入 ZCode 表单（H-02 的上游起点在 v4.0.44） |
| v4.0.9-1（`2026-10-12-sync-upstream-v409`） | v4.0.8 → v4.0.9 | 126/9/3/0 | 28 / 0 | 上游 v4.0.9 重排 Stack 布局的高级区嵌套，重放 v4.0.1 轮的收尾提交时把高级区条件改错（M-01）；其余是 fork 的高级区代码随上游重排搬家 |
| v4.0.20-1（`2026-10-25-sync-upstream-v420`） | v4.0.19 → v4.0.20 | 144/33/3/5 | 7 / 0 | 历史整理：5 个提交被压进一个同步提交，README 与版本内容都在 |
| v4.0.16-1、v4.0.22-1 | | | 33 / 43 | 托盘左键处理随上游重构从 `lib.rs` 迁到 `tray.rs`，属适配（终态问题见 H-01、M-03） |
| v4.0.51-1（无归档目录，带外 merge） | v4.0.50 → v4.0.51 | 250/0/2/0 | 0 / 36 | 带外 merge（M-12）：合并解决丢了 `codegen-units = 1` 与 ci.yml 的 3 行 fork 定制；漂移工具标出了这 4 行（`fork-line-lost-after-add`），但归因把 `in-chain-evolution` 错挂到链外旧 fork 提交、汇总时归入 F 类，所以这一行显示为「无丢失」。M 36 行是 ci.yml / `ciWorkflow.test.ts` 里早先 overlay 删除的延续 |
| 其余轮次（不含 v4.0.51-1） | | | R ≤ 21 / M ≤ 38 | R / M 类均为版本行、测试迁移、早期 overlay 提交在链内被后一个 overlay 取代，无丢失 |

v4.0.51-1 补记：漂移工具本身标出了 `src-tauri/Cargo.toml` 的 `codegen-units = 1` 与 `.github/workflows/ci.yml` 的 3 行 fork 定制（`schedule` / `workflow_dispatch` 删除注释与路径过滤 `if:`），类型为 `fork-line-lost-after-add`；但 `drift_explain.py` 把原因判为 `in-chain-evolution` 并把责任提交错挂到链外的旧 fork 提交（`0f74b61ca` / `17c429d9f`），`drift_report.py` 又把 `fork-line-lost-after-add|in-chain-evolution` 统一归入 F 类（fork 同期、预期内），所以汇总时被当作无丢失。

**v4.0.1 轮（2026-10-05）明细**——这一轮是多数遗留问题的根源：

1. 整份保留了上游 10-02 刚删的 `ProviderActions.tsx`，滞留到 v4.0.38 轮（M-06）。
2. 冲掉了 gemini 第二官网识别的 3 个单测（M-07）。
3. 没有跟删上游已删的 `sanitize_claude_settings_for_live`，至今是死函数（L-19）。
4. 删掉了 `ProviderCard` 自己的 `shouldShowTestEntry` 守卫（v3.20.4-2 `ProviderCard.tsx:798-806`），只剩 `ProviderList` 一处（L-04）。
5. 其余 404 行（774 − 332 − 22 − 16）是上游 v7 模式层大重构下 fork 功能代码的搬家与重写（`GeneralSection` 85 行、`ProviderCard` 65 行、`App.tsx` 57 行、`ProviderPresetSelector` 测试 37 行、`ProviderList` 30 行、`SettingsPage` 25 行、`lib.rs` 24 行等）：侧边栏从 `App.tsx` 拆到 `shell/Sidebar.tsx`、托盘左键处理挪进 `tray.rs`、测试夹具随组件接口改写，属冲突解决的正常适配。

### 5.4 被丢弃的 14 个提交逐条复核

| 轮次 | 提交 | 复核 |
| --- | --- | --- |
| v4.0.1-1 | `feat: surface Claude fallback model as quick-access section below endpoint` | 改名为 `feat(form): …`，内容在 |
| v4.0.1-1 | `feat: align fallback-model quick-set buttons with model input right edge` | 并入别的提交；对齐用的 grid 类在 v4.0.1-1 与 HEAD 都在（各 2 处） |
| v4.0.1-1 | `feat(connectivity-test): 后端直连执行器` | 并入别的提交；`connectivity_test/mod.rs` 前后都是 557 行 |
| v4.0.1-1 | `ci: stop flaky WSL2 linker job from blocking main` | 同期被别的提交取代，`continue-on-error` 现在仍在（L-33） |
| v4.0.1-1 | `fix: apply skills visibility guard to hermes branch toolbar button` | 所在的工具栏代码被上游重构移走；HEAD 的面板显隐在 `Sidebar.tsx:302` 统一实现，未发现丢失 |
| v4.0.4-1 | `feat: disable in-app updater, point users to GitHub releases` | 被重建（主题或作者时间变了）；v4.0.4-1 的 `Cargo.toml` / `package.json` 已无 updater |
| v4.0.20-1 ×5 | README 重写、更新日志、3 个版本号提交 | 被压进 `feat(fork): sync v4.0.20-1 with schema 24 …`；README 结构与版本 4.0.20-1 都在 |
| v4.0.28-1 | `ci(fork): WSL2 job 改用上游的 restore-only rust-cache` | 并入别的提交；v4.0.28-1 的 ci.yml 有 `save-if: false` |
| v4.0.35-1 | `feat(fork): sync v4.0.25-1 with MCP connectivity checks …` | 只有 4 行版本号，被后续版本号提交取代 |
| v4.0.43-1 | `style: prettier formatting in ClaudeFormFields` | 纯格式化，并入别的提交 |

结论：14 个“丢”里没有真正的功能丢失。

### 5.5 Comet 之前的 5 个 fork 版本

- `v3.9.0-1`、`v3.9.0-2`、`v3.9.0-3`：tag 指向的就是上游提交，没有 fork 内容，无可比较。
- `v3.20.0-1`（2026-08-20）：第一个 fork 版本，43 个 fork 提交，没有上一轮可比；其内容中存活到 HEAD 的部分由终态审查覆盖。
- `v3.20.1-1`（2026-08-29）：41 同 / 2 改 / 13 新 / 0 丢，R 类 0 行。

## 6. 历史提交中的冲突标记

见 M-09。

## 7. 验证报告取证审查（A5）

### 7.1 逐份扫描（45 份）

| 验证情况 | 份数 | 目录 |
| --- | ---: | --- |
| 已完成检查，验证结果已确认（独立 Verifier） | 29 | 09-09 … 11-09 的全部 27 个，加 `2026-12-11-sync-upstream-v452`、`2026-12-14-sync-upstream-v454` |
| 已完成检查，但需要你确认验证结果（独立 Verifier） | 6 | 11-22、11-26、12-01、12-07、12-08（两个） |
| 已在实现会话中完成验收 | 10 | 11-14、11-15、11-19、11-27、12-03、12-13、12-19、12-20、12-22、12-26 |

即：45 份里 35 份名义上由独立 Verifier 完成，10 份是实现会话自己验自己（2026-11-14 起的 18 个目录里占 10 个）。

「独立」只表示 Builder 与 Verifier 会话不同，不等于重套件由 Verifier 独立执行：

- 前半段（09-09 … 11-03，25 份）：Verifier 自己重跑构建与测试的只有 6 轮（v406、v408、v412、v416、v420、v425），其中完整自跑全量门禁的只有 v420、v425；14 轮是「采信 / 复用 / 沿用 Runtime 记录」（如 v401 `verification.md:28-31`「复用 Runtime 检查记录…未重跑」，v404 `:28-31`）；0918 与 v415 连 Runtime 记录都没有（`2026-09-18-sync-upstream-3203/verification.md:35`、`2026-10-18-sync-upstream-v415/verification.md:39`）。
- 后半段（11-08 … 12-26，20 份）：全量实跑的是 v436-v438、v444-v445、v448、v450、v454；v426 只登记了 `cargo fmt --check` 与只读取证脚本两项（`2026-11-08-sync-upstream-v426/verification.md:37-42`），v428 只跑了 `cargo fmt --check` 与保真脚本（`:58` 与 `:68` 自相矛盾），v440 显式复用前后端重套件（`:45-46`），v452 是 Builder 中断后的接手会话（`:92`、`:102`），v446-v447、v459 的检查表与 Builder 证据逐字相同（`2026-12-03-sync-upstream-v446-v447/verification.md:43`），v458 只核对分批日志（`2026-12-19-sync-upstream-latest-minor/verification.md:44-45`），v462 为 16 项 `reused` / 5 项 `rerun`。

### 7.2 本会话的重算

- **replay-map**：13 个带 `replay-map.tsv` 的轮次（11-26 起的 13 个同步轮）逐个重算行数与 same / diff / dropped 计数，13 个报告都给出了数字且全部一致（如 v460：275 行 = 261 same + 14 diff；v452：253 = 239 + 13 + 1 dropped；v458：267 = 235 + 32；v462：281 = 256 + 25）。
- **版本字段**：对应 fork tag 的 `package.json`、`src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json` 版本串与报告一致；唯一例外是 `v4.0.24-2`——三处仍是 `4.0.24-1`（重打 tag 时未改版本号，见 §7.4 EV-E-06）。
- **门禁数字**：最近一轮的数字与本次实跑一致（§2）。
- 复用自述的检查：`2026-09-23-sync-upstream-latest/verification.md:15` 明确“A2/A3/A6 沿用此前独立核实，A7-A10 采信 Runtime 独立执行”；v462 报告“Verifier 复用 Builder 检查”（复用字样 21 处）；v401、v404 各 7 处，v453 6 处，v440 5 处。

### 7.3 逐轮详细核对

由两个取证审查子任务完成，结果在 `evidence/evidence-early.md`（09-09 至 11-03，25 份）与 `evidence/evidence-late.md`（11-08 至 12-26，20 份）。每份报告一行结论，含独立性、沿用项、实际重算的数字、已知限制的下文。

**前半段 25 份（09-09 … 11-03，`evidence/evidence-early.md`）**，按该文件逐轮表逐行计数：**好 9 / 一般 11 / 差 5**。要点：

- 结构数字可信：24 组上游提交数、25 个 fork tag 的提交数与 merge-base、tag 树零冲突标记、版本串（除 `v4.0.24-2`）全部复算一致。
- 独立性不均匀且不单调：Verifier 自己重跑构建与测试的只有 6 轮（v406、v408、v412、v416、v420、v425）；10 轮读绑定候选的 Runtime 日志；5 轮直接复用 / 沿用；0918、v415 没有 Runtime 记录；0918 的验收表还把 Builder 自述写成「Runtime 执行」（EV-E-02）。
- 「验收通过」两次不等于「可发布」：v4.0.1 当晚 CI / Release 全红（EV-E-01），v4.0.24 交付后 rustfmt 红 + Release runner 失败并重打 tag（EV-E-06）。
- 最严重的漏检是 v4.0.2 的 schema 合并（EV-E-04）：验收表扬了 v18→v19 合并，实际升级库启动即坏，由用户发现；v4.0.18 同类问题再现。
- 历史冲突标记是贯穿盲区：前 6 轮零提及，v410 记为「69 个提交…不影响交付」，25 轮内无一轮清理（EV-E-03）。
- 失败后改写验收标准（EV-E-08）、环境受阻记 pass（EV-E-11）、交付动作移出验收（EV-E-09）等流程问题共 19 项（4 high / 8 medium / 7 low）；另做了 3 个结构性检查（上游删除文件在 HEAD 复活 0 个、fork 测试文件完整性、locale 键来历）。
- 当时未核实的点已在本会话核实：EV-E-12 是 v4.0.1 轮已记录的有意取舍，不是缺陷；EV-E-05 的 4 个键与 M-08 的 5 个动态键是两组；`0781dba29` 属独立功能 change（详见 §7.4）。

**后半段 20 份（11-08 … 12-26，`evidence/evidence-late.md`）**：**好 5 / 一般 9 / 差 6**。要点：

- 硬数字可信：13 轮 replay-map 行数与 same/diff/dropped 计数、19 轮上游区间提交数、全部 fork tag 版本串与 merge-base、9 轮 patch-id 全量重算，均与报告一致；另有 v444-v445 的上游文件 `src/config/zcodeProviderPresets.ts` 多一行 `hidden?: boolean;`（L-13 的延伸，有意）。
- 不可信的是验证本身：19 个同步轮次里 10 个是自审；v433-v435 自审却称「独立重验」，v446-v447 / v459 检查表与 Builder 逐字相同，v458 只读日志，v460 / v462 复用全部重套件，v452 是接手会话（EV-L-01、EV-L-03）。
- 最大盲区是冲突标记：每个发布 tag 的历史里都有带真实标记的源码提交（v4.0.62-1 为 283 个非合并提交中的 146 个），14/20 份报告全文不提，其余只查最终树；v441-v443 新带入的 `09e8f8b4e` 未被任何检查发现（EV-L-02、M-09）。发布树本身经复核干净。
- 多类检查不可证伪：locale 豁免清单与自身生成结果比对、主题序列相等、文件存在性，以及 13 份没有判定逻辑的保真脚本（EV-L-04、M-11）。
- 有一轮同步完全没有报告：v4.0.51-1 由 merge 带外完成，丢 `codegen-units = 1`，下一轮重放才偶然恢复（EV-L-09、M-12）。
- 失败 / 中止被记成通过、报告内部数字自相矛盾、已知限制逐轮复述不闭环、只在 macOS 验证等模式性问题共 12 项（1 high / 8 medium / 3 low：EV-L-01、02–09、10–12）。

逐轮明细（每份报告的独立性、实际重算的数字、已知限制及结论）见两份 evidence 文件第 1 节的逐轮表；后期文件附录 A 是每个发布 tag 历史中带冲突标记的提交数。

### 7.4 历史上已闭环的事故与验收失真（前半段取证；本会话逐条抽核）

这些事故当时都已修复或闭环，但反映的是与 §3 同源的流程问题：

| 编号 | 事件 | 证据 | 现状 |
| --- | --- | --- | --- |
| EV-E-04（高） | v4.0.2 schema 合并通过验收，升级库启动即坏，由用户发现（`no such column: enabled_mcode`） | `docs/comet/archive/2026-10-06-sync-upstream-v402/verification.md:23` 正面评价 v18→v19 合并；`docs/comet/archive/2026-10-07-fix-mcp-enabled-mcode-sync/brief.md:5-9` 记载根因 = v4.0.2 同步 rebase 冲突解法 | 已由 `2026-10-07-fix-mcp-enabled-mcode-sync` 修复；v4.0.18 又撞一次号（fork 与上游 schema 21 对 21），追加幂等修复迁移 |
| EV-E-01（高） | v4.0.1 验收「12/12 通过」，当晚 CI / Release 全红 | `a003fbb8d`（锁文件、`cargo fmt`、prettier 6 个文件）、`b82bbed62`（`tailwindcss-animate` 丢失致 `build:renderer` 失败）；`v4.0.1-1` tag 说明「Includes CI/release fixes after the sync」；`format:check` / `build:renderer` 在 0909–v409 共 13 轮 brief + verification 里 0 次出现 | 修复后才发 tag；`format:check` / `build:renderer` 到 v410 才进验收集，v422 / v424 / v425 又回落（v422 = 0 / 0、v424 = 3 / 0、v425 = 0 / 0） |
| EV-E-06（中） | v4.0.24 验收 13/13 通过，交付后 CI rustfmt 红 + Release runner 失败，重打 tag | `2026-11-02-sync-upstream-v424/verification.md:30`（`cargo nextest run`「本机未安装、未执行」仍记 pass）、`:77`；`b394c282c`、`ec22ba10b`；`v4.0.24-2` 三处版本串仍是 `4.0.24-1` | 已修复并重打 tag；版本串不一致未在任何报告里记为异常（§7.2） |
| EV-E-02（高） | 0918：验收表把 Builder 自述写成「Runtime 执行」，12 次验收尝试后以「前序验收记录为 passed」收尾 | `docs/comet/archive/2026-09-18-sync-upstream-3203/verification.md:35`「没有记录 Runtime 检查」对比 `:26-29`；`:15`、`:67` | 一次性事故；同类问题在 0923（沿用此前核实）、v415（无 Runtime 记录）重复出现 |
| EV-E-08（中） | 验收标准在失败后被改写 | 0909 A8 失败后改成 `cargo test -- --skip …proxy_takeover_is_active`（`:28`、`:44`、`:63-64`，有用户确认）；0923 A5 两次失败后收窄（`:24`、`:58-59`）；v422 首轮 A6 FAIL 后把 A6 与 spec 改成「不适用」（`:76-77`，有用户决定） | 已记录在案；只有 0909 / v422 能看到用户确认，0923 的收窄是在同一 change 内完成 |

另三条核实：

- **EV-E-12「兜底模型直达区在 Stack 布局不渲染」不是缺陷**。Stack 布局仅用于非官方类别（`ProviderForm.tsx:1191-1196` 的 `category !== "official"`），且该限制在 v4.0.1 验收里已作为已知限制记录（`2026-10-05-sync-upstream-v401/verification.md:54`），`docs/HOW_TO_REBASE_UPSTREAM.md:205` 明确写「仅经典布局渲染」。代码里 `ClaudeFormFields.tsx:1078` 的注释「Stack / 经典两种布局共用」与事实不符，只是注释失实。
- **EV-E-05 与 M-08 是两组键**。4 个顶层 `connectivityCheck.*` 键（`batchHint`、`stopBatchHint`、`stopping`、`batchTest`，`src/App.tsx:1692-1707`）在 en / zh / ja / zh-TW 的顶层对象里都有（v4.0.35-1 起），de / ko / ru / tr 没有（回退英文）；M-08 的 5 个是经 `ConnectivityDetailDialog.tsx:67` 动态拼接的 `connectivityTest.*` 键。
- **`0781dba29`（跨应用导入收窄为六字段）不属于同步轮**。它是独立功能 change `2026-12-19-cross-app-import-minimal-fields`，不在 `2026-12-19-sync-upstream-latest-minor` 的重放链里（`v4.0.54^{}..v4.0.58-1^{}` 不含它，`replay-map.tsv` 也没有）；§9.1 已把这句从同步轮行里移出。

## 8. 专项核对（A6）

### 8.1 locale

见 M-08。补充事实：上游 8 个语种相对上游 en 的缺口为 0；fork 的 8 个语种都没有重复键；i18n 回退为英文（`src/i18n/index.ts` `fallbackLng: "en"`）。

### 8.2 测试跳过 / 弱化

- 没有 `.skip` / `.only` / `.todo` / `@ts-ignore` / `eslint-disable`。
- 断言放宽只有 L-30（3 处，包进 `waitFor`，断言内容保留）。
- 被改弱的校验是 locale / README 的一致性测试（M-08、L-28）：不是删除断言，而是扩大了豁免范围。
- 上游测试被翻转的断言：`backup/tests.rs:2583-2587`（L-20）。
- fork 测试被冲掉：M-07。
- 全局超时放宽：L-25。

### 8.3 CI fork 约定与 README 对照

- 实际仍然生效的：`release.yml:20`、`:227` 的仓库与 `-N` 后缀守卫；只构建 Windows x64 与 macOS arm64；`Cargo.toml:7` `repository = tunecc`、`:169` `codegen-units = 1`；`tauri.conf.json:37` `createUpdaterArtifacts: false`；`rerun-unstarted.yml` 存在；`ci.yml` 的 `macos-15-intel` runner 与 5 处 `continue-on-error`。
- 与 README 不一致：`README.md:115` 说 CI 保留「WSL2 契约测试、nextest」等 fork 约定——WSL2 job 与 nextest 是上游自带（`ci.yml:510` 的 `cargo nextest run` 不是 fork 差异）；fork 原有的「删 `schedule:` / `workflow_dispatch:`、路径过滤 `if:`」在 v4.0.51-1 带外 merge 后已丢失（M-12）。
- `README.md:116` 写「`codegen-units = 1`，不采纳上游的 16」：HEAD 与 `v4.0.62-1` 都是 1，但 `v4.0.51-1` 一个版本是 16（M-12）。

### 8.4 README 差异清单与代码不一致处

| README 位置 | README 的说法 | 实际 |
| --- | --- | --- |
| `README.md:88` | 隐藏与显示时的 Dock / 任务栏处理与「关闭到托盘」「打开主界面」一致 | H-01：不一致 |
| `README.md:34` | 预设列表只过滤 `hidden` 预设 | 没有任何预设是 `hidden`，过滤是空操作（L-13） |
| `README.md:76` | fork 移除了旧的 `stream_check` 可达性探测链路（表结构保留） | 服务文件仍在（M-04），日志表不再清理（L-20），locale 键仍在 |
| `README.md:103` | 数据库过新的恢复界面引导到发布页 | 行为正确，但界面文案自相矛盾（L-03） |
| `README.md:115` | CI 保留 WSL2 契约测试、nextest、`continue-on-error` 等 fork 约定 | WSL2 job / nextest 是上游自带；fork 只剩 5 处 `continue-on-error` 与 runner，原 `schedule:` / `workflow_dispatch:` 裁剪已丢（M-12） |
| `README.md:116` | `codegen-units = 1`，不采纳上游的 16 | HEAD 与 `v4.0.62-1` 均为 1，但 `v4.0.51-1` 一个版本是 16（M-12） |
| 未登记 | — | `ui/table.tsx` 改为 fork 自维护（L-31）；全局 `testTimeout`（L-25） |

7 份本地化 README 与上游 v4.0.62 逐字节一致。

### 8.5 保真脚本可靠性

见 M-11。有判定逻辑的 5 份（v454、v458、v459、v460、v462）在“本轮没有新增丢失”这个范围内是可靠的（数字可复算、归因到行），v4.0.38 轮实际拦下过一次 `website_url_2` 被冲掉；v428–v453 的 13 份没有任何 `exit(`，没有判定逻辑。共同不可靠之处是不跨轮、locale 段同义反复、每轮一份写死常量。

## 9. 覆盖清单（A1）

### 9.1 Comet 归档 change（45 个，名称含 `sync`）及带外同步（1 个）

43 个上游同步轮次 + 2 个相关 change，另有 1 个没有归档目录的带外同步（`v4.0.51-1`，见 M-12）。每个目录的结论见 §7 的逐轮表（独立性与数字核对）及 §5（对应 tag 的漂移比较）。「验证情况」列里的「独立」是报告自述，名义独立与实际由 Verifier 重跑的差别见 §7.1。

| 归档目录 | 对应 fork tag | 上游区间 | 漂移比较 | 验证情况 |
| --- | --- | --- | --- | --- |
| 2026-09-09-sync-upstream | v3.20.2-1 | v3.20.1 → v3.20.2 | 无丢失 | 独立 |
| 2026-09-18-sync-upstream-3203 | v3.20.3-1 | v3.20.2 → v3.20.3 | 无丢失 | 名义独立（12 次尝试；验收表把 Builder 自述写成 Runtime 执行，§7.4 EV-E-02） |
| 2026-09-23-sync-upstream-latest | v3.20.3-2、v3.20.4-1、v3.20.4-2 | v3.20.3 → v3.20.4 | 无丢失；带入 `testTimeout`（L-25） | 独立（多项沿用） |
| 2026-10-05-sync-upstream-v401 | v4.0.1-1 | v3.20.4 → v4.0.1 | **重灾区**，M-06、M-07、L-04、L-19 | 复用 Runtime 记录（未重跑；通过当晚 CI/Release 全红，§7.4 EV-E-01） |
| 2026-10-06-sync-upstream-v402 | v4.0.2-1 | v4.0.1 → v4.0.2 | 无丢失；schema v18→v19 合并致升级库启动即坏，由用户发现（§7.4 EV-E-04） | 独立（读 Runtime 日志） |
| 2026-10-07-fix-mcp-enabled-mcode-sync | —（无 tag） | — | 修复提交，非同步轮 | 独立 |
| 2026-10-07-sync-upstream-v403 | v4.0.3-1、v4.0.3-2 | v4.0.2 → v4.0.3 | 无丢失 | 独立 |
| 2026-10-08-sync-upstream-v404 | v4.0.4-1 | v4.0.3 → v4.0.4 | 无丢失（1 个提交被重建） | 独立 |
| 2026-10-09-sync-upstream-v405 | v4.0.5-1、v4.0.5-2 | v4.0.4 → v4.0.5 | 无丢失 | 独立 |
| 2026-10-10-sync-upstream-v406 | v4.0.6-1 | v4.0.5 → v4.0.6 | 无丢失 | 独立 |
| 2026-10-10-sync-upstream-v407 | v4.0.7-1 | v4.0.6 → v4.0.7 | 无丢失 | 独立 |
| 2026-10-11-sync-upstream-v408 | v4.0.8-1 | v4.0.7 → v4.0.8 | 无丢失 | 独立 |
| 2026-10-12-sync-upstream-v409 | v4.0.9-1 | v4.0.8 → v4.0.9 | 带入 M-01（Stack 高级区条件被改错） | 独立（第 2 轮） |
| 2026-10-13-sync-upstream-v410 | v4.0.10-1 | v4.0.9 → v4.0.10 | 无丢失 | 独立 |
| 2026-10-15-sync-upstream-v412 | v4.0.12-1 | v4.0.10 → v4.0.12 | 无丢失 | 独立 |
| 2026-10-18-sync-upstream-v415 | v4.0.15-1 | v4.0.12 → v4.0.15 | 上游放开 Haiku 1M，fork 工具层未跟（M-02） | 独立 |
| 2026-10-20-sync-upstream-v416 | v4.0.16-1 | v4.0.15 → v4.0.16 | 托盘左键迁入 `tray_panel`（M-03 起点） | 独立 |
| 2026-10-21-sync-upstream-v417 | v4.0.17-1 | v4.0.16 → v4.0.17 | 无丢失 | 独立 |
| 2026-10-22-sync-upstream-v418 | v4.0.18-1 | v4.0.17 → v4.0.18 | 无丢失 | 独立 |
| 2026-10-24-sync-upstream-v419 | v4.0.19-1 | v4.0.18 → v4.0.19 | 无丢失 | 独立 |
| 2026-10-25-sync-upstream-v420 | v4.0.20-1 | v4.0.19 → v4.0.20 | 历史整理，无丢失 | 独立 |
| 2026-10-29-sync-upstream-v421 | v4.0.21-1 | v4.0.20 → v4.0.21 | 无丢失 | 独立 |
| 2026-10-31-sync-upstream-v422 | v4.0.22-1 | v4.0.21 → v4.0.22 | 无丢失 | 独立 |
| 2026-11-02-sync-upstream-v424 | v4.0.24-2 | v4.0.22 → v4.0.24 | 无丢失 | 部分自跑（nextest 未执行仍记 pass；交付后 CI rustfmt 红、重打 tag，§7.4 EV-E-06） |
| 2026-11-03-sync-upstream-v425 | v4.0.25-1 | v4.0.24 → v4.0.25 | 无丢失 | 独立 |
| 2026-11-08-sync-upstream-v426 | v4.0.26-1 | v4.0.25 → v4.0.26 | `save_provider` 随上游重构改写，fork 的 `website_url_2` 列保留；无丢失 | 独立 |
| 2026-11-09-sync-upstream-v428 | v4.0.28-1、v4.0.28-2 | v4.0.26 → v4.0.28 | 无丢失；带入 M-05 的 allow（`http_client.rs`） | 独立 |
| 2026-11-14-sync-upstream-v431 | v4.0.31-1 | v4.0.28 → v4.0.31 | 无丢失 | **实现会话内** |
| 2026-11-15-sync-upstream-v432 | v4.0.32-1 | v4.0.31 → v4.0.32 | L-16、L-31 | **实现会话内** |
| 2026-11-19-sync-upstream-v433-v435 | v4.0.35-1 | v4.0.32 → v4.0.35 | M-08、L-24 | **实现会话内** |
| 2026-11-22-sync-upstream-v436-v438 | v4.0.38-1 | v4.0.35 → v4.0.38 | `website_url_2` 被冲掉后当轮恢复 | 独立 |
| 2026-11-26-sync-upstream-v440 | v4.0.40-1 | v4.0.38 → v4.0.40 | 适配，无丢失；带入 L-17、L-20 | 独立 |
| 2026-11-27-sync-upstream-v441-v443 | v4.0.43-1 | v4.0.40 → v4.0.43 | 带入 M-05 的 allow（`proxy/error.rs`） | **实现会话内** |
| 2026-12-01-sync-upstream-v444-v445 | v4.0.45-1、-2、-3 | v4.0.43 → v4.0.45 | **带入 ZCode 表单（H-02）**；上游文件 `src/config/zcodeProviderPresets.ts` 带上 `hidden?: boolean;`（L-13 延伸，有意） | 独立 |
| 2026-12-03-sync-upstream-v446-v447 | v4.0.47-1 | v4.0.45 → v4.0.47 | 无丢失 | **实现会话内** |
| 2026-12-07-sync-upstream-v448 | v4.0.49-1、-2 | v4.0.47 → v4.0.49 | 上游修 `hide_main_to_tray`，fork 副本未跟（H-01） | 独立 |
| 2026-12-08-claude-auto-review-model-sync | —（无 tag） | — | 功能 change，非同步轮 | 独立 |
| 2026-12-08-sync-upstream-v450 | v4.0.50-1、-2 | v4.0.49 → v4.0.50 | 无丢失 | 独立 |
| （无归档目录） | v4.0.51-1 | v4.0.50 → v4.0.51 | 带外 merge，丢了 `codegen-units = 1` 与 CI 定制（M-12） | 无验收报告 |
| 2026-12-11-sync-upstream-v452 | v4.0.52-1 | v4.0.51 → v4.0.52 | 无丢失 | 名义独立（Builder 中断后的接手会话，§7.1） |
| 2026-12-13-sync-upstream-v453 | v4.0.53-1、-2 | v4.0.52 → v4.0.53 | fork 自己移除预设白名单 | **实现会话内** |
| 2026-12-14-sync-upstream-v454 | v4.0.54-1 | v4.0.53 → v4.0.54 | 无丢失 | 独立 |
| 2026-12-19-sync-upstream-latest-minor | v4.0.58-1、-2 | v4.0.54 → v4.0.58 | 无丢失（跨应用导入收窄为六字段属独立 change `2026-12-19-cross-app-import-minimal-fields` 的 `0781dba29`，不在本轮重放链） | **实现会话内** |
| 2026-12-20-sync-upstream-v459 | v4.0.59-1 | v4.0.58 → v4.0.59 | 无丢失 | **实现会话内** |
| 2026-12-22-sync-upstream-v460 | v4.0.60-1 | v4.0.59 → v4.0.60 | AboutSection 测试适配 | **实现会话内** |
| 2026-12-26-sync-upstream-v462 | v4.0.62-1 | v4.0.60 → v4.0.62 | 无丢失 | **实现会话内** |

说明：归档目录与 fork tag 不是一一对应（同一轮可能有 `-2`、`-3` 重发），上表按日期与版本对应；`v4.0.51-1` 是唯一没有归档目录的同步（带外 merge，M-12）。

### 9.2 Comet 之前的 5 个 fork 版本

见 §5.5。

### 9.3 fork 发布 tag

60 个：3 个指向上游提交（跳过），57 个完成逐轮比较。

## 10. 修复优先顺序建议

每项修复各开一个 change；按“用户影响 × 修复成本”排序。

1. **H-02 ZCode 导入**：用户可见、已复现、修法明确（补映射或隐藏入口 + 一条测试）。
2. **H-01 托盘隐藏**：招牌功能的正确性；修法是委托上游函数，但需要在 macOS / Windows 实机验证。
3. **M-01 Stack 高级区门控**：一行条件 + 一条回归测试。
4. **M-07 补回 3 个单测** 与 **M-04 / M-05 / L-16–L-19**（后端清理打包一个 change）：都是小改动，一起做可减少与上游的冲突面。
5. **M-03 托盘面板判定**、**M-02 Haiku 1M**：各需改一处实现与若干测试。
6. **M-08 locale 清单重算**：按 `locale_refs.py` 的口径生成新清单，删除约 270 个死键，同时修 L-10、L-15。
7. **前端整理**：L-02、L-04–L-12、L-13–L-14、L-01、L-03 可合并为 2–3 个整理 change。
8. **流程改进**（不改产品代码）：在 `docs/comet/specs/upstream-sync/spec.md` 的验收项里加入三类负向检查（上游删除去向、fork 测试段对照、fork-only 键来历）、CI 等价门禁清单与迁移矩阵测试（§7.4 EV-E-01 / EV-E-04 / EV-E-06），要求 Verify 独立执行、不得在失败后改写验收标准，保真脚本的跨轮部分改为常驻脚本并补判定逻辑（M-10、M-11）；禁止用 merge 方式同步、把 `Cargo.toml` / `ci.yml` / `release.yml` 相对上游的差异行数纳入逐轮检查，并修正 README 第 115–116 行（M-12、L-29）；历史冲突标记的处置（M-09）。

## 11. 已知限制

- 行级漂移比对基于行的多重集，不能判断语义等价；“上游新增、fork 缺少”的行全量为 0 只说明没有整块漏掉，不排除语义上被改错的情况（后者由终态审查覆盖）。
- locale 的“未引用”是静态字面量判断；动态拼接的键已人工确认一处（`connectivityTest.*` 5 个键在用），其余若有更隐蔽的动态用法可能被误判为未引用。
- H-01、M-03 的运行时症状未实机验证，结论基于代码分叉与上游注释；H-02 用 jsdom 测试复现，未在真实应用中验证。
- 归档目录与 fork tag 的对应关系按日期与版本推断；各问题的“来历”按发布 tag 的首次出现核定。
- 漂移比对的归因与分类会把 `fork-line-lost-after-add|in-chain-evolution` 直接算作 F 类（fork 同期提交）；`v4.0.51-1` 的 4 行丢失（`codegen-units = 1` 与 ci.yml 的 3 行）虽被标出，却因归因错挂旧提交、汇总归入 F 而漏看（§5.3、M-12）。
- 取证审查的逐轮细节由两个子任务完成（`evidence/evidence-early.md`、`evidence/evidence-late.md`）；本会话复核了其方法与关键结论，并把标「未核实 / 优先核实」的条目（v426 / v428 / v440 / v452 / v458 / v462 的独立性、失败记通过的代表项、EV-E-12、EV-E-05、`0781dba29`、v460 / v428 数字矛盾、`v4.0.51-1` 漂移）逐条用 git / 文本核对后写入（§7、§7.4）。
