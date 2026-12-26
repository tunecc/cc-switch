# 上游同步验收报告可信度审计（evidence-late）

审计对象：`W/docs/comet/archive/` 下 20 个上游同步（及 1 个相关功能）轮次的 `verification.md`，连同同目录的 `brief.md`、`comet-state.yaml`、`replay-map.tsv`、`W/scripts/fidelity-*.py`，并交叉核对 `W/docs/HOW_TO_REBASE_UPSTREAM.md` §4.12–§4.31。

- `W` = `/Users/tune/Downloads/ccs/cc-switch/.worktrees/audit-upstream-sync-quality`（HEAD = `19326c3ab`，fork main；上游基线 `v4.0.62^{}`）
- `A` = `W/docs/comet/archive`
- 全程只读：只用了 Read、`git -C W show/log/rev-list/grep/diff/merge-base`、`grep/wc/awk/cmp`。未运行 pnpm/cargo/npm/node，未改任何仓库文件，未 push。按约定未复核测试用例数。
- 下文 `目录:行号` 指 `A/<目录>/verification.md` 的行号；`HOW_TO:行号` 指 `W/docs/HOW_TO_REBASE_UPSTREAM.md`。
- 取证用的辅助脚本留在 `/tmp/audit-uqs/.ev-l-*.sh` 及其输出 `.ev-l-roundcounts.txt`、`.ev-l-upstreamonly.txt`，可原样重跑。

**结论先行**

1. 报告里的「硬数字」基本可信：13 轮 replay-map 的行数与 same/diff/dropped 计数、19 轮上游区间提交数、全部 fork tag 的版本串与 merge-base、9 轮 patch-id 全量独立重算，均与报告一致（唯一实质差异见 EV-L-12）。
2. 不可信的是「验证」本身：19 个同步轮次里 10 个是 Builder 自审（`已在实现会话中完成验收`），其中 v446-v447、v459 的检查表与 Builder 证据逐字相同，v458 的 Verify 只读 Builder 日志，v460、v462 复用了全部重套件；「独立」在全部 20 轮里只是自报字符串。
3. 最大的盲区是冲突标记：每个发布 tag 的历史里都有带真实标记的源码提交（v4.0.62-1 为 283 个非合并提交中的 146 个），14/20 份报告全文不提，其余只查最终树；v441-v443 轮新带入的一处标记提交未被任何检查发现。最终发布树经我复核是干净的。
4. 多类检查不可证伪：locale 豁免清单与自身生成结果比对、主题序列相等、文件存在性，以及 v428–v453 共 13 份没有判定逻辑（恒 exit 0）却被记为 passed 的保真脚本。
5. 有一轮同步完全没有报告：v4.0.51-1 由 merge 提交带外完成，手工解决了 8 个文件的冲突，发布的 release 里丢了 fork 的 `codegen-units = 1`，下一轮重放才无意恢复。

---

## 1. 逐轮结论表

评级口径：**好** = 验证者与 Builder 不同会话、关键数字独立重算、重套件独立实跑、限制披露诚实；**一般** = 有独立性但重套件复用，或虽自审但实跑充分、披露诚实；**差** = 自审且检查表照抄 Builder / Verify 只读日志，或报告存在结构性错误、同义反复被当作证据、遗漏本轮实际发生的问题。

| 目录 | 上游区间 | 独立性 | 实际重算的数字、是否一致 | 已知限制及下文 | 一句话结论 |
|---|---|---|---|---|---|
| 2026-11-08-sync-upstream-v426 | v4.0.25→v4.0.26（非合并 39） | 独立会话（Verifier `session-d3b1aa9a` ≠ Builder `session-e7c8e9d1`）。但 Verifier 自己执行的只有 `cargo fmt --check` 和 sync-evidence 脚本两项；pnpm typecheck/test:unit（294/3787）、cargo check/test（4775/0/14）只出现在「Builder 报告的证据」(:44 起)，摘要 :15 却写「重跑套件实测」 | 一致：上游 39；fork tag v4.0.26-1 版本串；上游独有 146 个文件与 tag 逐字节一致（146/146）。patch-id 190/13 是当时 Verifier 自算，我未重算 | 冲突标记只查最终树（:34「0 命中」），本轮 tag 历史 245 个提交里 143 个源码树带真实标记；风险项 `connectivity-check.ts:28` 死 invoke → 文件自 v4.0.35-1 起随 stream_check 链路删除（已闭环）；无 nextest、flaky 测试无下文 | 一般 |
| 2026-11-09-sync-upstream-v428 | v4.0.26→v4.0.28（63） | 独立 Verifier（`verifier-independent-20261109-sync-v428`），但只实跑 `cargo fmt --check` + `scripts/fidelity-v428.py`；pnpm test:unit 310/3951、cargo test 明确复用 Builder（:68），而同文件 :58 写着「重套件由独立 Verifier 亲自执行取证」 | 一致：上游 63；版本串；merge-base = 8656ebd91（报告 A1 文本仍写 `f621d4216` 却判 passed，:21） | 保真脚本无判定逻辑，:40 记「passed / exit 0」是空判定；验收表「原因」列整体错位；冲突标记只说「工作区无」(:33)，tag 历史 272 个里 65 个带标记 | 一般 |
| 2026-11-14-sync-upstream-v431 | v4.0.28→v4.0.31（85） | 自审：「已在实现会话中完成验收」(:10)，表头「Agent 报告的检查」(:35)，builder 与 verifier 执行引用相同（`claude-sync-v431-20261114`） | 一致：上游 85；版本串；merge-base。无 replay-map，patch-id 未重算 | 唯一主动修历史标记的一轮（:62/:73：zh-TW.json 5 个中间提交带标记，filter-branch 重写）——但同轮 tag 历史其它文件仍有 65 个带标记提交；A6 同义反复（:26） | 一般 |
| 2026-11-15-sync-upstream-v432 | v4.0.31→v4.0.32（26） | 自审（:10），表内自称「Verifier 复验」(:36) | 一致：上游 26；版本串；merge-base | 检查表写明「豁免清单由生成结果驱动且与『en.json 减 v4.0.32 en.json』逐键相等」(:44、:59)——同义反复记为 passed；全文不提冲突标记；tag 历史 245 个里 65 个带标记 | 一般 |
| 2026-11-19-sync-upstream-v433-v435 | v4.0.32→v4.0.35（112） | 自审（:84「Verifier 与 Builder 为同一会话…self-reviewed」），摘要却写「独立重验 10 项验收全部通过」(:15、:90、:96) | 部分一致：上游非合并 112，而 :36 的算式「332 = 219 重放 + 本轮提交」漏掉了上游区间；HOW_TO:516 记「218 重放 + 1 判空」，报告称 219 重放。版本串、merge-base 一致 | A4 验收文本「5 个 tool_* 子模块」与原因列「7 个」矛盾（同一行 :24）；`websiteUrl2` 计数验收表 ×67（:22）、检查表 ×19（:37、:58）；A10 自认「locale 多重集假阳性」(:49)；不提冲突标记（tag 历史 333 个里 65 个带标记） | 差 |
| 2026-11-22-sync-upstream-v436-v438 | v4.0.35→v4.0.38（78） | 独立 Verifier（`zcode-verifier-20261122-v436-438`）。首轮判 A11 失败（format:check 4 个多余空行）后再过——验证者有牙；全量重跑 340/4524、lib 5217 + integ 223 | 一致：上游 78；版本串；merge-base；上游独有 301 个文件中 300 个逐字节一致，1 个为上游删除 | 方向 B=725 行里 Builder 原报的 722 行（含「ProviderActions 497」）Verifier 只核了 +3 差量；「风险与跳过的工作：未报告风险」(:75)；A6 同义反复；不提冲突标记（tag 历史 306 个里 65 个带标记） | 好 |
| 2026-11-26-sync-upstream-v440 | v4.0.38→v4.0.40（72） | 独立 Verifier（`verifier-sync-upstream-v440-iter2-20261126`），第 2 次迭代才过（第 1 次 A10/A13 判失败）。但显式复用：`reuse-full-frontend-checks`（typecheck/format/knip/test:unit 351/4619，「本轮 Verify 未重复重负载套件」:45）、`reuse-backend-checks`（cargo fmt/check/clippy/test，:46）、A7 locale「复用已核验」 | 一致：replay-map 228 行 = 209 identical / 19 different；上游 72；版本串。patch-id 仅核对行数，未重算 | Verifier 实跑的只有 A10 定向回归 3/3、保真 A=20/B=326、Q2 边界；A9 托盘引用的「浏览器证据」是 Builder 手测（HOW_TO §4.18）；A2 验收文字「第二位」与实际置顶不符；不提冲突标记（tag 历史 305 个里 156 个带标记） | 一般 |
| 2026-11-27-sync-upstream-v441-v443 | v4.0.40→v4.0.43（62） | 自审（:10；builder = verifier = `ccs-sync-v441-v443-build`），全部自查 | 一致：replay-map 233 行 = 214/18/1 dropped，patch-id 我全量独立重算 0 不符；上游 62；版本串 | **replay-map 第 42 行的重放提交（当时 `8fc97e0d0`，现为 `09e8f8b4e`「feat: disable in-app updater」）把真实冲突标记提交进了历史**，至今仍在 146/283 个提交的树里；报告全文 0 次提到冲突标记；「首次 cargo test 1 个瞬时失败」(:65、:74) 未记用例名；与 HOW_TO 数字矛盾（见 EV-L-06） | 差 |
| 2026-12-01-sync-upstream-v444-v445 | v4.0.43→v4.0.45（91） | 独立（`e56c9edc…`，「独立只读验收」:15）；replay-map 234 行独立核对（:56）；全量实跑 368/4891、lib 5206 + integ 231 | 一致：replay-map 234 行 = 209/25，patch-id 我全量独立重算 0 不符；上游 91；44 个新增文件都在、10 个删除都不在。**上游独有 314 个文件里 1 个与 tag 不同：`src/config/zcodeProviderPresets.ts` 多一行 `hidden?: boolean;`，报告未提** | 首轮发现 `model_mapper.rs` 冲突残差（多余右括号，:69）并修复；A1 字面不符如实披露（:83）；cargo check 的 dead_code 警告「可作后续清理项」(:84) → 到 v447 轮才删；本轮未跑 clippy；不提冲突标记（tag 历史 328 个里 162 个带标记） | 好 |
| 2026-12-03-sync-upstream-v446-v447 | v4.0.45→v4.0.47（71） | 自审（:10）；检查表 14 项与 Builder 证据逐字相同，零独立动作 | 一致：replay-map 240 行 = 225/15；上游 71；版本串。patch-id 仅核对行数 | clippy 首跑 3 个 dead-code 错误，验证阶段删代码后再过（:70）；「FORK_REMOVED_LOCALE_KEYS 仍为 5 个 streamCheck.* 键」(:74) 当事实陈述（这些键实际仍在 en.json，见 EV-L-10）；不提冲突标记（tag 历史 313 个里 162 个带标记） | 差 |
| 2026-12-07-sync-upstream-v448 | v4.0.47→v4.0.49（83） | 独立（`claude-ccs-verify-v448-1796648059`，晚于 Build 约 104 分钟）；全量实跑 382/5193、cargo 5759/0 | 一致：replay-map 242 行 = 223/19；上游 83；版本串；Verifier 自己发现 brief A8 写 SCHEMA_VERSION=30、实际 31（:51） | 「replay-map 223/19 抽验属实」(:45) 只是抽验；限制「行多重集无法捕捉纯格式位移，已通过 patch-id 主题序列审计补充」(:80)——主题序列相等证明不了内容保真；不提冲突标记（tag 历史 328 个里 162 个带标记） | 好 |
| 2026-12-08-claude-auto-review-model-sync | 非同步轮（功能变更：Claude 自动审查模型同步） | 独立（`cc-switch-971bc1fb-build` / `-verify`），第 2 次迭代（A10 先判阻塞后修订） | 不适用（无上游区间）；版本串不变 | 「全量前端套件（排除环境阻塞的 ciWorkflow 测试）passed」(:38) 与 Builder 证据「Full frontend unit suite: failed」(:52) 并存；typecheck 用临时 tsconfig 排除同一文件 (:39)；Rust 只跑定向用例；新成功文案只有 en/zh | 一般 |
| 2026-12-08-sync-upstream-v450 | v4.0.49→v4.0.50（23） | 独立（`verifier-v450-6f1c2a9d`）；patch-id 245 对全量独立重算，仅 #49/#241 不同；全量实跑 384/5276、lib 5535 + integ 243 | 一致：replay-map 245 行 = 243/2，patch-id 我全量独立重算 0 不符；上游 23；版本串 | 14 个 ignored cargo 用例、未跑 GUI 记为限制；不提冲突标记（tag 历史 270 个里 162 个带标记） | 好 |
| 2026-12-11-sync-upstream-v452 | v4.0.50→v4.0.52（59 = v4.0.50..v4.0.51 的 32 + v4.0.51..v4.0.52 的 27） | 名义独立（verifier `a4720d4e` ≠ builder `b35596c0`），实际是 Builder 中断后的**接手会话**：按 recover-result 协议读原会话日志补录（:92、:102）；检查表与 Builder 证据逐字相同 | 一致：replay-map 253 行 = 239/13/1 dropped（#251 是带外合并 `7a2b3bdf3`）；上游 59；版本串。patch-id 仅核对行数 | 最终树只重跑 typecheck/format/localeParity/fidelity，全量 vitest/cargo 用的是 docs 收尾提交前的结果（:102，合理但非独立）；locale 计数 399→400 的修正说明有实核；没有提到上一轮带外合并丢的 `codegen-units = 1` 是被本轮重放恢复的；不提冲突标记（tag 历史 283 个里 162 个带标记） | 一般 |
| 2026-12-13-sync-upstream-v453 | v4.0.52→v4.0.53（44） | 自审（:10），但在最终候选上全量重跑（397/5511、5997/0/14） | 一致：replay-map 256 行 = 241/15，patch-id 我全量独立重算 0 不符；上游 44；「219 个非共享文件与 v4.0.53 逐字节相同」我复核 219/219（另 3 个为上游删除，已不在） | 唯一如实披露过程标记的自审轮（:107「#158 因脚本断言失败后仍继续暂存而带入冲突标记，已 amend 并重放其后 98 个提交修复」；:21「HEAD 树冲突标记 0」）；限制「fork 快捷切换写 grokbuild 顶层 model，上游 v4.0.53 写 `[models] default`，可能不生效，待用户决定」(:105、:115) → 当天由 `fix-grokbuild-quick-switch` 带外修复（HOW_TO:663） | 一般 |
| 2026-12-14-sync-upstream-v454 | v4.0.53→v4.0.54（16） | 独立（`sync-upstream-v454-verifier-20261214`）；replay-map 用 git rev-list 独立重算、50 个上游独有文件逐字节比对、fork 定向回归 570 例、上游 Rust 回归逐条实跑 | 一致：replay-map 265 行 = 262/3，patch-id 我全量独立重算 0 不符；上游 16；50/50 我复核一致 | 复用 Build 全量 vitest/cargo 日志（:45，理由是候选树未再变）；诚实限制：Windows 专属用例未跑（:78）、「侧栏面板显隐…没有专门回归用例」(:79) → HEAD 仍无该用例；不提冲突标记（tag 历史 283 个里 162 个带标记） | 好 |
| 2026-12-19-sync-upstream-latest-minor | v4.0.54→v4.0.58（130） | 自审（:10）；Verify = 读日志（:44「核对 …vitest-files-fresh.txt…11 批日志均为 passed」，:45「核对 Rust 工具链与原始日志结果」）；只重跑 typecheck/format/knip、readmeParity/localeParity、保真脚本 | 一致：replay-map 267 行 = 235/32，patch-id 我全量独立重算 0 不符；上游 130；版本串 | 「本轮未完成 pnpm install --frozen-lockfile，被交互提示中止」(:68、:76) 仍判全过——我复核该轮 fork 的 pnpm-lock.yaml 未变、只有 package.json 版本行，所以无实际影响，但报告没有论证；标记只查工作树（:32、:46）；HOW_TO:698 列的 4 项冲突合并清理（重复 `<BasicFormFields form={form} />` 等）没进报告的风险段；tag 历史 399 个里 146 个带标记 | 差 |
| 2026-12-20-sync-upstream-v459 | v4.0.58→v4.0.59（16） | 自审（:10；:73「与 Build 使用同一会话…self-reviewed」）；「只读复核」；检查表 10 项与 Builder 证据逐字相同，零独立重跑 | 一致：replay-map 272 行 = 269/3，patch-id 我全量独立重算 0 不符；上游 16；版本串；`rust-toolchain.toml` 钉 1.95，与报告弃用 Homebrew clippy 0.1.100 的说法吻合 | 「默认 PATH 的 Homebrew clippy 0.1.100 会失败，该次不采信」(:44、:59)——失败结果被丢弃且无日志位置；worktree 的 node_modules 符号链接主工作区、未重装依赖 (:63)；不提冲突标记（tag 历史 290 个里 146 个带标记） | 差 |
| 2026-12-22-sync-upstream-v460 | v4.0.59→v4.0.60（24） | 自审（:10）；Verifier 只重跑 typecheck/format/knip + 保真 + locale；「单元测试复用同候选的 11 批结果」(:43)、「backend checks (reused)」(:44) | 一致：replay-map 275 行 = 261/14，patch-id 我全量独立重算 0 不符；上游 24；205 个上游专属文件 204 个一致 + `AboutSection.test.tsx` 不同（我复核一致，报告如实披露 :37、:74） | 内部不一致：保真「方向 B 5 行」(:28、:42、:62) 与同一行括号里 4+2+1+5+2+1=15 项、脚本自身的归因文本 15 项（`fidelity-v460.py:316–318`）矛盾；A1 依赖「主题序列逐项相等」；不提冲突标记（tag 历史 301 个里 146 个带标记） | 差 |
| 2026-12-26-sync-upstream-v462 | v4.0.60→v4.0.62（75） | 自审（:10），但披露最完整：16 项标注 `reused`（:61 起）、5 项 `rerun`（:69、:71、:72、:75、:77）、另 3 项为 Verify 新增；patch-id 独立重算 256/25 | 一致：replay-map 281 行 = 256/25，patch-id 我全量独立重算 0 不符；上游 75；306 个上游专属文件 305 个逐字节一致、1 个为上游删除（`services/config.rs`）；Cargo.toml 相对上游只有 4 处共 9 行 | 「最终树冲突标记 0」(:36)；如实披露历史标记「5 个旧提交…本轮重放未新增」(:113、:126)——引入提交确为 5 个，但受影响的是 146/283 个提交，报告没给量级；「FORK_REMOVED 的 5 个 streamCheck.* 键实际仍存在于 en.json」(:115) 只披露不处理；「收尾提交恢复了被旧收尾提交覆盖的 Win32_Security 与 objc2-app-kit features」(:41) → 两个收尾提交之间的 14 个重放提交 Cargo.toml 是错的；用文件 mtime 证明树未变来为复用背书；交付后 Windows CI clippy 失败（HOW_TO:740）本机看不到 | 一般 |

合计：好 5（v436-v438、v444-v445、v448、v450、v454），一般 9，差 6（v433-v435、v441-v443、v446-v447、latest-minor、v459、v460）。

---

## 2. 我实际重算的数字（命令与结果）

所有命令均以 `git -C W …` 或在 W 内执行。

| 项 | 方法 | 结果 |
|---|---|---|
| 上游区间非合并提交数（19 轮） | `git rev-list --count --no-merges 'vX^{}..vY^{}'` | 39 / 63 / 85 / 26 / 112 / 78 / 72 / 62 / 91 / 71 / 83 / 23 / 59 / 44 / 16 / 130 / 16 / 24 / 75，与各轮 brief/报告一致；唯一不一致是 v433-v435 :36 的算式（隐含 111，实际 112） |
| fork tag 与上游 tag 的 merge-base（19 个） | `git merge-base '<fork-tag>^{}' '<upstream-tag>^{}'` | 全部等于上游 tag 提交 |
| replay-map 行数与状态计数（13 轮） | `wc -l` 去表头 + awk 按状态列计数（兼容 v440–v458 的 `patch_id_status` 与 v459–v462 的 `patch_id` 两种表头） | 228=209/19；233=214/18/1；234=209/25；240=225/15；242=223/19；245=243/2；253=239/13/1；256=241/15；265=262/3；267=235/32；272=269/3；275=261/14；281=256/25——13 轮全部与报告一致 |
| patch-id 独立重算（9 轮） | 对每行 `git show <old> \| git patch-id --stable` 对比 `git show <new> \| git patch-id --stable`，再与状态列、subject 比对 | v441-v443、v444-v445、v450、v453、v454、v458、v459、v460、v462：0 处不符（`.ev-l-v462-patchid.txt` 为空）。v440、v446-v447、v448、v452 我只核了行数 |
| 版本串（19 个 fork tag + HEAD） | `git show <tag>{}:package.json`、`src-tauri/Cargo.toml` 的 `[package] version`、`src-tauri/tauri.conf.json` 的 `version` | 三处全部等于对应 tag 名；HEAD 三处均为 `4.0.62-1` |
| 上游独有文件与 tag 逐字节一致（7 轮） | 取「上游本轮改动的文件」减去「同步前 fork 差异面」，对剩余文件 `git diff --quiet '<upstream-tag>^{}' '<fork-tag>^{}' -- <path>` | v426：146/146；v438：301 中 300 一致、1 个上游删除；v445：314 中 303 一致、10 个上游删除、**1 个不同（见 EV-L-12）**；v453：219/219（另 3 个上游删除）；v454：50/50；v460：205 中 204 一致 + `AboutSection.test.tsx`（与报告一致）；v462：306 中 305 一致、1 个上游删除 |
| Cargo.toml 相对上游 | `git diff 'v4.0.62^{}' HEAD -- src-tauri/Cargo.toml` | 只有 version、repository、`tauri-plugin-updater`、`codegen-units` 四处共 9 行 |
| 最终树冲突标记（全部 fork 发布 tag） | 对每个 tag 树 `git grep -E` 行首 `<<<<<<<` / `>>>>>>>`（排除 `docs/comet`） | 0 命中——**发布树是干净的** |
| 历史中的冲突标记 | 对每轮 `[上一轮 fork tag]..[本轮 fork tag]` 的每个提交执行 `git grep -q -E '^(<<<<<<< \|>>>>>>> )' <commit> -- src src-tauri tests scripts package.json` 后计数 | 见附录 A：每一轮都有，v4.0.62-1 为 146/283 |

---

## 3. 问题清单

### EV-L-01 · high · 十个同步轮次的验收是 Builder 自审，「独立」只是自报字符串

- **evidence**
  - `验证情况: **已在实现会话中完成验收**` 出现在 10 份报告：v431:10、v432:10、v433-v435:10、v441-v443:10、v446-v447:10、v453:10、latest-minor:10、v459:10、v460:10、v462:10（`grep '验证情况' A/*/verification.md`）。
  - 这 10 个目录的 `comet-state.yaml` 中 `builder_handoff.builder_execution_ref` 与 `verification.verifier_execution_ref` 相同；全部 20 个目录的 `identity_provider` 都是 `skill-coordinated`。
  - 自审却称独立：v433-v435:84「Verifier 与 Builder 为同一会话（sessionRequirements.independent=false），结论为 self-reviewed」，同文件 :15、:90、:96 写「独立重验 10 项验收全部通过」；v432:36 在自审表里写「Verifier 复验」。
  - 检查表与 Builder 证据逐字相同：v446-v447（14 项）、v459（10 项）；v452 的「Verifier」是 Builder 中断后的接手会话（v452:92、:102）。
- **why**：自审发现不了作者自己的盲区——本轮实际发生的冲突残差（v441-v443 的标记提交）、被丢掉的 fork 设置（EV-L-09）都出在没有独立验证的轮次。读者看到「Verifier 复验」「独立重验」会以为有第二双眼睛。
- **suggestion**：Verify 必须由不同的会话/进程执行，由运行时强制而不是靠字符串；自审时报告抬头和 `验证情况` 行不得出现「独立」「Verifier」；归档里保留 Builder 与 Verifier 各自的命令与时间戳作为凭证。

### EV-L-02 · medium · 冲突标记被提交进历史并逐轮重放；报告只查最终树，14/20 份全文不提

- **evidence**
  - 每轮 tag 历史中源码树带真实标记的提交数见附录 A（v426 143/245 … v462 146/358；v4.0.62-1 为非合并 283 个中的 146 个）。
  - 引入标记的提交共 5 个（`git log --format=%h -G '^\+?<<<<<<< ' 'v4.0.62^{}..v4.0.62-1^{}' -- . ':(exclude)docs/comet'`，再逐个统计补丁里新增的标记行）：`2e837b077` chore: sync fork with upstream v3.20.3（`forkOfficialAllowlist.ts`）、`3cf004634` style: apply cargo fmt（`backup.rs`）、`1a4b4046f` feat(provider-website-links)（`database/tests.rs`、`proxy/providers/claude.rs`、`codex.rs`、`services/provider/gemini_auth.rs`）、`7d4fc18d7` refactor(connectivity-check)（`ProviderList.test.tsx` 等）、`09e8f8b4e` feat: disable in-app updater。
  - `git show 09e8f8b4e:src/contexts/UpdateContext.tsx` 第 99 行 `<<<<<<< HEAD`、124 行 `=======`、126 行 `>>>>>>> c5c614e22 (feat: disable in-app updater…)`；该文件直到 `fda5ccced` chore: archive comet-native claude-model-quick-access 才干净。`09e8f8b4e` 是 v4.0.62-1 线性历史（自 `v4.0.62^{}` 起）的第 42 个提交，即 v441-v443 轮 replay-map 第 42 行（`c5c614e22 → 8fc97e0d0`，`different`，「冲突停车：updater 域删除与上游更新链并存」）。
  - v441-v443 的 `verification.md` 对「冲突标记 / <<<<<<< / >>>>>>>」0 次命中——这一处新带入的标记提交没有被任何检查发现。
  - 报告对标记的说法：v426:34、v428:33、latest-minor:32/:46、v462:36 都只说最终树/工作树为 0；v431:62 与 v453:107 修了历史；其余 14 份不提。HOW_TO:457 自己也记录了「历史 blob 自带冲突标记…历史 blob 永远带标记」这一停车类型。
  - 最终树干净：所有 fork 发布 tag 的树（排除 `docs/comet`）`git grep` 0 命中。
- **why**：发布 tag 的历史里约一半 fork 提交无法编译（TS/Rust 源码里带标记），bisect 和逐提交审计失效；更重要的是它说明 rebase 停车时是带着未解决的 hunk `--continue` 的——v453:107 的 #158 事故、v445:69 的多余右括号是同一机制被撞见的样子，没撞见的就留在历史里。只查最终树无法区分「后来修对了」和「后来留下了错的一边」。
- **suggestion**：每次 rebase 后执行 `git log --format=%h -G '^<<<<<<< ' <base>..HEAD -- . ':(exclude)docs'`，命中即失败；停车解决后先 `git grep -n -E '^(<<<<<<<|=======|>>>>>>>)'` 再 `--continue`；报告写「历史标记提交数」而不只是最终树；趁每轮都重写历史，一次性清掉这 5 个提交里的标记。

### EV-L-03 · medium · 重套件复用 Builder 结果或只读日志，却统一记为 passed

- **evidence**
  - v428:68「长跑检查（pnpm test:unit 310 文件/3951 用例、cargo test）复用 Builder 在同一候选 HEAD 的全绿记录，未由 Verifier 独立重跑」，而 :58 写「重套件由独立 Verifier 亲自执行取证」。
  - v440:45 `reuse-full-frontend-checks`「本轮 Verify 未重复重负载套件」；:46 `reuse-backend-checks`「本轮未改 Rust」。
  - v452:102「全量 vitest/cargo 套件在 docs-only 收尾提交前执行，最终树仅重跑 typecheck/format/localeParity/fidelity」。
  - latest-minor:44「核对 …11 批低并发 vitest 日志均为 passed…未整跑一次」；:45「核对 Rust 工具链与原始日志结果」。
  - v460:43「单元测试复用同候选的 11 批低并发执行结果」；:44「backend checks (reused)」。
  - v462：`grep -c '· reused ·'` = 16 行（含 install、knip、vitest 分批、clippy、cargo test），`· rerun ·` = 5 行。
  - v426:15 摘要称「重跑套件实测」，但 Verifier 自己的检查只有 `cargo fmt --check` 与 sync-evidence 脚本两项，套件数字只在「Builder 报告的证据」(:44 起)。
- **why**：测试证据只来自写代码的那次执行；flaky 用例（v426 风险段自记 flaky、v441-v443 的「瞬时失败」）与偶发失败无法与真实回归区分；报告里 reused 与 passed 同列、同样标绿，读者分不出哪些是真验证。
- **suggestion**：Verifier 至少独立重跑本轮触及的测试文件 + 随机抽样；报告把 `reused` 作为独立状态（不算通过）并统计「独立实跑 / 复用」两类条目数。

### EV-L-04 · medium · 同义反复与不可证伪的检查被记为 passed

- **evidence**
  - locale 豁免清单与自己的生成结果比对：`src/config/forkOnlyLocaleKeys.ts` 文件头注明由 `en.json` 减上游 `en.json` 生成（HOW_TO:487 同）；v431:26「清单与 en.json 减上游 v4.0.31 的差集逐键相等」、v432:44「豁免清单由生成结果驱动且与…逐键相等」、v436-v438:66、直到 v462 的 locale-key-level 检查——比的是同一份数据，永远相等。
  - 主题序列相等当作重放证据：v448:80、v460（A1「主题序列逐项相等」）、v462 replay-map 行。subject 相等不涉及内容。
  - fork 差异面「文件存在性」：v453:15「609 个文件同步前后一致」、v454「613/613」、v460:15「656 文件零缺失」——只查文件在不在，不查内容。
  - 保真脚本无判定逻辑：`scripts/fidelity-v428.py`、`-v431`、`-v432`、`-v433-v435`、`-v436-v438`（73 行）与 `-v439-v440`、`-v441-v443`、`-v444-v445`、`-v446-v447`、`-v448`、`-v450`、`-v452`、`-v453`（85 行）共 13 份 `grep -c 'exit('` = 0，只打印 TOTAL A / TOTAL B；报告仍记「passed / exit 0」（如 v428:40）。
  - 「FORK_REMOVED_LOCALE_KEYS 仍为 5 个 streamCheck.* 键」当事实：v446-v447:74、v452:47；v462:115 才说明这些键其实还在 en.json。
- **why**：这些条目不可能失败，却占着验收项和通过率；真正该问的问题（每个豁免键是否真的有意只留在 fork？每个重放提交的内容是否等价？）没有被回答。
- **suggestion**：豁免清单改为人审后冻结的期望清单，新增豁免必须显式登记；不可失败的检查在报告里标 `informational`；保真脚本补 verdict（v454 起已有）并把「预期残差」在运行前冻结。

### EV-L-05 · medium · 保真脚本只能发现「本轮新增」的漂移，累计漂移不可见

- **evidence**
  - 核心公式（`scripts/fidelity-v462.py:281–430`，各轮同构）：方向 A 只遍历上游本轮改动的文件，`new_loss = (upstream − head) − (upstream − pre)`；方向 B 只看 `src/`、`src-tauri/`、`tests/`、`.github/`、`package.json`、`pnpm-lock.yaml` 下 fork 在 BASE..PRE 新增的行是否出现在 HEAD 该文件任意位置；行按多重集比较。
  - v448:80 自认「行多重集口径无法捕捉纯格式位移」；v433-v435:49 自认「locale 多重集假阳性」。
  - v454 起脚本有 verdict，但「预期残差」由 Builder 事后写入（如 `fidelity-v460.py:279–318` 的 `expected_b_checks`）。
- **why**：每轮的 PRE 是上一轮的产物，更早轮次丢的东西被当作「既有分歧」减掉；A=0 的含义是「本轮没有新丢」，不是「fork 相对上游保真」。行多重集看不到顺序、位移、被挪到错误作用域的代码。20 轮下来从未做过一次相对上游 tag 的绝对核对。
- **suggestion**：每隔若干轮做一次绝对核对——对 fork 差异面的每个文件列出 `git diff 'vX^{}' HEAD -- <path>` 的全部 hunk 并逐块归类（本次审计的其他审查者正在做的事）；每轮强制列出「fork 改过且上游本轮也改过」的交集文件并逐个审阅。

### EV-L-06 · medium · 报告内部数字自相矛盾，且与 HOW_TO 对不上

- **evidence**
  - v433-v435：:36「`git rev-list --count v4.0.32..HEAD` = 332（219 重放 + 本轮提交）」——实际 332 = 219 + 上游 112 + 本轮 1；HOW_TO:516「重放 218 个 fork 提交：计划中的 219 个里有 1 个…成为空提交」，报告坚持 219。:24 同一行里「5 个 tool_* 子模块」与「7 个 tool_*」并存；`websiteUrl2` 计数 :22 为 ×67、:37 与 :58 为 ×19。
  - v441-v443：:57「replay-map.tsv 233 行：214 identical / 18 different」+ 1 dropped，用例 4759；HOW_TO:564「patch-id 213 个相同、19 个不同」，HOW_TO:575「4758 用例」。
  - v460：:28、:42、:62 均写「方向 B 5 行」，:42 括号内列出 4+2+1+5+2+1=15 项，`fidelity-v460.py:316–318` 的归因文本也是 15 项。
  - v428：:21 A1 验收文本写 merge-base 为 `f621d4216`（那是 v4.0.26），实际 `8656ebd91`，仍判 passed；验收表「原因」列整体错位（A1 的原因讲 brief 完整性，A2 的原因是 merge-base，A13 的原因里塞着保真结论和「长跑检查复用 Builder」）。
- **why**：报告里的数字不重算就不能引用；同一份报告两处计数不同，说明写完后没有人对照过。
- **suggestion**：验收表的数字由命令输出直接生成，不手抄；加一步 lint，对报告引用的每个数字重新执行命令比对。

### EV-L-07 · medium · 失败、中止、被排除的检查被记为通过或被静默丢弃

- **evidence**
  - auto-review：:38「Full frontend unit suite (excluding environment-blocked ciWorkflow test) \| passed … vitest run --exclude 'tests/config/ciWorkflow.test.ts'」，:39 typecheck 用临时 tsconfig 排除同一文件；Builder 证据 :52「Full frontend unit suite: failed」、:53「TypeScript typecheck: failed」。picomatch 在 lockfile 里存在（`git show 'v4.0.49-1^{}':pnpm-lock.yaml` 26 处），是 node_modules 没装全。
  - latest-minor：:68、:76「本轮未完成 pnpm install --frozen-lockfile：命令停在重建 node_modules 的交互提示后被中止；最终验证均基于现有依赖通过」。我复核该轮 fork 的 `pnpm-lock.yaml` 未变、`package.json` 只改版本行，所以没有实际影响，但报告没有给出这个论证。
  - v459：:44、:59「默认 PATH 的 Homebrew clippy 0.1.100 会失败，该次不采信」——失败那次没有日志路径、没有错误内容。
  - v441-v443：:65、:74「首次全量运行曾出现 1 个瞬时失败，复跑通过且未复现…记录为环境抖动风险」——没有用例名。
- **why**：失败一次也是信息；丢掉名字和日志之后，flaky 用例和环境漂移无从跟踪；被排除的 `ciWorkflow.test.ts` 那一轮实际没有被验证。
- **suggestion**：每次失败/中止/排除都记录用例名与日志路径；「带排除通过」单列为一种状态；排除的文件必须在干净安装后补跑一次。

### EV-L-08 · medium · 「fork 魔改在位」靠 grep 符号，查不出上游相邻改动造成的功能失效

- **evidence**
  - A2 类验收的取证方式是符号清单：v428:22、v453:22（「`IS_FORK_BUILD`、白名单/过滤器、DevPanel、connectivity 前后端…」）。
  - 真实失效案例：v453:105「既存差异（本轮未处理，待用户决定）：fork 快捷切换对 grokbuild 读写 config.toml 顶层 model，上游 v4.0.53 写 `[models] default`」，:115「fork 写入的顶层 model 可能不生效」；HOW_TO:663「fork 快捷切换原先对 grokbuild 读写顶层 model…同步时未处理，随后由 fix-grokbuild-quick-switch 改为按原生格式读写」。上游 v4.0.53 的这个改动是在 v453 轮落地的，失效即从该轮开始。
  - 没有行为测试的 fork 功能：v454:79「侧栏面板显隐（visibleSidebarPanels）没有专门回归用例」；`git grep -l -E 'visibleSidebarPanels|VisibleSidebarPanels' -- tests` 在 HEAD 无结果。
- **why**：符号还在不等于功能还在；每轮都把「fork 功能 × 上游本轮改动的交汇点」留给了运气。
- **suggestion**：每个 fork 功能至少一条会在上游改掉相邻契约时失败的测试；每轮强制输出「fork 改动文件 ∩ 上游本轮改动文件」的交集并逐个人工审阅（v454 的 20 个交集文件是唯一一次做全）。

### EV-L-09 · medium · v4.0.51-1 的上游同步是带外 merge，没有报告，发布版里丢了 fork 的 `codegen-units = 1`

- **evidence**
  - `git log --first-parent 'v4.0.50-2^{}..v4.0.51-1^{}'`：`7a2b3bdf3` 2026-12-10 merge: sync upstream v4.0.51 → `35d9b4b17` ci(fork): make WSL2 steps non-blocking with continue-on-error → `03d86bca8` chore(release): v4.0.51-1。该区间 285 个提交 = fork 253（252 非合并 + 1 合并）+ 上游 `v4.0.50..v4.0.51` 的 32 个非合并提交。
  - `A/` 下 2026-12-08-sync-upstream-v450 与 2026-12-11-sync-upstream-v452 之间没有任何 v4.0.51 的同步归档；其余非同步 tag（v4.0.28-2、v4.0.45-2/-3、v4.0.49-2、v4.0.50-2、v4.0.53-2、v4.0.58-2）按 tag 日期都能对上同日的功能归档目录（未逐个核对内容），只有 v4.0.51-1 没有。
  - `git show --remerge-diff --stat 7a2b3bdf3`：合并里有 8 个文件的手工冲突解决（`.github/workflows/ci.yml` 107 行、`src-tauri/Cargo.toml` 8 行、`Cargo.lock`、`package.json`、`tauri.conf.json`、`SettingsPage.tsx`、`Sidebar.tsx`、`tests/config/ciWorkflow.test.ts`）。
  - `git show '<tag>{}:src-tauri/Cargo.toml' | grep '^codegen-units'`：v4.0.50-1 = 1，v4.0.50-2 = 1，**v4.0.51-1 = 16**，v4.0.52-1 = 1，v4.0.62-1 = 1。fork 相对上游的 Cargo.toml 差异在 v4.0.51-1 只剩 version / repository / updater 三处，`codegen-units = 1` 及其注释被合并解决覆盖掉了；CONTEXT.md 第 13 项把它列为 fork 有意差异。
  - v452 重放把这个 merge 作为 #251 丢弃（`replay-map.tsv:252`「判空丢弃：merge 提交…带入的上游内容已含于 v4.0.52 基线」），`codegen-units = 1` 被重放的 fork 提交顺带恢复，v452 报告对此只字未提。合并里对 `ci.yml` 的解决结果是「整文件取上游」（fork 差异从 v4.0.50-2 的数十行缩成只剩 5 行 `continue-on-error`，其中 v4.0.50-2 里带「fork：不保留定时全量与手动触发」注释的 schedule 删除也随之消失），v452 之后保持这个状态。
- **why**：这是「没有验收的同步 = 静默丢失」的实证：一次发布带着错误的构建设置出去，靠下一轮重放才偶然恢复；合并提交里的手工解决在重放时被整体丢弃，没有任何检查确认这些解决结果被保留。
- **suggestion**：禁止 merge 方式同步上游；任何触碰上游内容的提交（merge、cherry-pick、hotfix）都要产出同样的 replay-map 与保真证据；每轮把「fork 相对上游的 Cargo.toml / ci.yml / release.yml 差异行数」与前一轮对比，变化即报。

### EV-L-10 · low · 「风险与跳过的工作」没有生命周期，同一批限制逐轮复述而不闭环

- **evidence**（状态均以 HEAD `19326c3ab` 复核）

| 限制 | 出现处 | HEAD 状态 | 结论 |
|---|---|---|---|
| 侧栏面板显隐没有专门用例 | v454:79 | tests/ 下无任何文件提到 `visibleSidebarPanels` | 仍开放 |
| `FORK_REMOVED_LOCALE_KEYS` 的 5 个 `streamCheck.*` 键实际仍在 en.json | v446-v447:74、v452:47、v462:115/:128 | `src/config/forkOnlyLocaleKeys.ts:435–441` 仍列为 removed；`src/i18n/locales/en.json` 里 `reachable`、`reachableSlow`、`unreachable`、`unreachableHint` 各 1 处 | 仍开放，清单名与事实相反 |
| 旧收尾提交覆盖 Cargo.toml 的 `Win32_Security` 与 objc2-app-kit features | v462:41/:95 | HEAD 线性历史第 268 个提交 `14908e9c4`（finalize v4.0.58 overlay）删掉一处 `"Win32_Security",` 并把 objc2-app-kit features 换回旧集，第 282 个提交 `7ed9a0bb2` 恢复；中间 14 个提交是错的 | 最终树已闭环，历史留痕 |
| grokbuild 快捷切换写顶层 model | v453:105/:115 | `fix-grokbuild-quick-switch`（2026-12-13）带外修复，HOW_TO:663 | 已闭环，但在同步流程之外 |
| `tray.rs` 的 `AUTH_PAGE_NAV_ID` dead_code | v445:84 | v446-v447:70 在 clippy `-D warnings` 下删除 | 已闭环（拖了一轮） |
| `src/lib/api/connectivity-check.ts:28` 死 invoke | v426 风险段 | 文件自 v4.0.35-1 起不存在 | 已闭环 |
| `AboutSection.test.tsx` 与上游 tag 不同 | v460:37/:74 | 相对 `v4.0.62^{}` 仍 +17/−50；上游自 v4.0.60 起未再改该文件 | 开放，暂无需动作 |
| 14 个 cargo 用例 ignored | 多轮（如 v450:57） | HEAD 仍为 14 | 从未跟进 |
| cargo test 1 例瞬时失败 | v441-v443:65/:74 | 没有用例名 | 信息已丢失 |
| Windows 专属用例未跑 | v454:78 | 见 EV-L-11 | 开放 |

- **why**：每份报告的「风险与跳过的工作」写完就归档，下一轮的 brief 不从上一轮的开放项出发；README 第 20 节 / HOW_TO §4.25 记了 grokbuild 之后，修复仍靠用户另行发起。
- **suggestion**：在 HOW_TO 或每轮 brief 里维护一张「开放限制」表并逐轮更新状态；Verify 开始前先核对上一轮的全部开放项。

### EV-L-11 · low · 验证只在 macOS 上做，fork 的主平台 Windows 的问题要到交付后 CI 才暴露

- **evidence**
  - HOW_TO:740「交付后 CI 实测（2026-12-26）：main 的 CI 中 `Backend Checks (windows-2025)` 在 Clippy 步骤失败…macOS 的同一命令看不到」。
  - `git log 'v4.0.62-1^{}..HEAD'`：`6b66a9d8f` 2026-12-26 fix(ci): keep upstream test helper allowed on Windows clippy（提交说明自述「Windows 的 cargo clippy --all-targets -- -D warnings 将其判为死代码」），在 tag 之后。
  - v454:78「Windows 专属路径…未在本机 macOS 执行；本次只核对源码与 workflow 与同步前逐字节一致」。
  - HOW_TO:585–586 记 CI 改用 `macos-15-intel`，HOW_TO:641 却写「`macos-15` 语义」。
- **why**：fork 只发 Windows x64 与 macOS arm64，Windows 是主平台，但 Windows 上的 clippy/测试从未在打 tag 前运行过；这次只是 lint 失败、产物不受影响，下次未必。
- **suggestion**：打 tag 前对候选分支触发一次 Windows CI（workflow_dispatch 或临时分支），把 run URL 写进报告；Windows 专属用例的「未执行」列为阻塞项而不是说明项。

### EV-L-12 · low · 「上游独有文件与 tag 逐字节一致」没有每轮都做；做过的轮次里有一处未披露差异

- **evidence**
  - v444-v445：上游独有文件 314 个（上游本轮改动 369 个 − 同步前 fork 差异面 564 个所覆盖的部分），`git diff 'v4.0.45^{}' 'v4.0.45-1^{}' -- src/config/zcodeProviderPresets.ts` 多出 `+  hidden?: boolean;`；该文件同步前不在 fork 差异面里，报告 :15、:90 只说「91 个提交…全部正确落地」。
  - 只有 v453（219 个非共享文件）、v454（50/50）、v460（204/205）、v462 明确做了这项比对；v426 报告做了「非重叠 146 缺失 0」；v428–v452 的其余轮次依赖保真脚本。
- **why**：这是「上游内容原样落地」最便宜也最硬的检查，却是可选项；一旦某个上游专属文件被 fork 顺手改了，没有固定环节会报出来。这处 `hidden?: boolean;` 看起来是 fork 隐藏预设功能的合理延伸，但没有任何报告说明它为什么出现在一个上游文件里。
- **suggestion**：把该比对列为每轮必做项，任何差异逐条列出并归因（fork-intended / 误改）。

---

## 4. 跨轮模式

1. **验证逐轮退化成「读 Builder 日志」**（v426 → v428/v440 → v452 → v458 → v459 → v460 → v462）。早期独立 Verifier 只跑两三项秒级检查；中段（v436-v438、v444-v445、v448、v450、v454）是质量高点；v458 之后四轮连续自审，v462 用 16 项 `reused` 把这一趋势写到了明面上。涉及：EV-L-01、EV-L-03。
2. **只看最终树、只看符号、只看文件在不在**。冲突标记查最终树（EV-L-02）、fork 功能查符号（EV-L-08）、差异面查文件存在性（EV-L-04）、测试只在 tip 跑一次（EV-L-03）。过程（rebase 停车、重放、收尾提交覆盖）不在任何检查的视野里，而问题恰恰都出在过程上。
3. **同义反复随流程一起长大**。locale 豁免清单从 v431 起与自身比对；主题序列从 v440 起当重放证据；文件存在性从 v453 起当差异面证据；保真脚本 v428–v453 没有判定逻辑。涉及：EV-L-04、EV-L-05。
4. **数字靠手抄，报告无人校对**。v428 原因列错位与过期 merge-base、v433-v435 三处计数不一致、v441-v443 与 HOW_TO 对不上、v460 的 5 对 15。涉及：EV-L-06。
5. **验证阶段的即席改动没有触发完整重验**。v436-v438 的格式修复 `52da2f745`（该轮重跑了其余七项，是正面例子）、v445 的括号修复、v446-v447 的 dead-code 删除、v452 的 locale 399→400、v462 收尾提交恢复 Cargo features——候选在 Verify 期间变了，重套件结果多半沿用。涉及：EV-L-03。
6. **已知限制原地复述**。`streamCheck.*`「已移除」的键从 HOW_TO §4.18 一直被复述到 v462:115；14 个 ignored 用例、Windows 专属用例、侧栏面板无测试逐轮照抄。涉及：EV-L-10。
7. **流程外改动是盲区**。v4.0.51-1 带外 merge 丢了 `codegen-units = 1`（EV-L-09）；grokbuild 修复（`fix-grokbuild-quick-switch`）和 v4.0.62-1 之后的 Windows clippy 修复（`6b66a9d8f`）都在同步流程之外完成，没有对应的验收报告。

---

## 5. 未核实（只是推测，没有确认）

- v426 的 Verifier 是否真的重跑了套件：摘要说重跑了，但它自己的检查清单只有 2 项，我没有找到重跑的原始记录。
- 各轮测试「全绿」是否属实：我没有运行任何测试；按约定只看报告可信度，HEAD 的用例数由另一位审查者负责。
- v441-v443「1 个瞬时失败」是哪一个用例、是否 flaky；v459 那次 Homebrew clippy 0.1.100 失败的具体错误（报告只说不采信）。
- v4.0.51-1 的 merge 对 `ci.yml` 取整份上游是否是有意决定（fork 此前删除 schedule / workflow_dispatch 并留有「fork：不保留定时全量与手动触发」注释）；该合并里 8 个文件的手工解决在 v452 重放后除 Cargo.toml / ci.yml 外是否逐项保留，我只比对了 fork 差异的形状（SettingsPage.tsx、Sidebar.tsx、ciWorkflow.test.tsx 完全相同，package.json / Cargo.lock / tauri.conf.json 只差版本行）。
- `src/config/zcodeProviderPresets.ts` 的 `hidden?: boolean;`（v445 轮）是有意的 fork 改动还是误改。
- `identity_provider: skill-coordinated` 在 Comet 运行时里的确切语义；我按「自报标签、非运行时强制」理解，未读 Comet 源码。
- v460 保真「方向 B 5 行」到底是 5 还是 15：我没有运行脚本，只能确认报告与脚本文本不一致。
- v446-v447 在验证阶段删除 dead-code 之后，全量测试是否重跑：报告只记了 clippy 复跑。
- v426–v438 各轮的 patch-id 数字（190/13 等）：这些轮次没有 replay-map，我没有独立重算。

---

## 附录 A · 每轮发布 tag 历史中源码树带真实冲突标记的提交数

统计口径：对 `[上一轮 fork tag]^{}..[本轮 fork tag]^{}` 的每个提交执行 `git grep -q -E '^(<<<<<<< |>>>>>>> )' <commit> -- src src-tauri tests scripts package.json`，命中即计数。最后一列是该轮 tag 树本身（干净）。

| 轮次 | 区间 | 提交数 | 带标记的提交 | 报告是否提到标记 |
|---|---|---|---|---|
| v426 | v4.0.25-1..v4.0.26-1 | 245 | 143 | 只查最终树（:34） |
| v428 | v4.0.26-1..v4.0.28-1 | 272 | 65 | 只说工作区（:33） |
| v431 | v4.0.28-1..v4.0.31-1 | 301 | 65 | 修了 zh-TW.json 的 5 个（:62、:73） |
| v432 | v4.0.31-1..v4.0.32-1 | 245 | 65 | 不提 |
| v433-v435 | v4.0.32-1..v4.0.35-1 | 333 | 65 | 不提 |
| v436-v438 | v4.0.35-1..v4.0.38-1 | 306 | 65 | 不提 |
| v440 | v4.0.38-1..v4.0.40-1 | 305 | 156 | 不提 |
| v441-v443 | v4.0.40-1..v4.0.43-1 | 296 | 162 | 不提（本轮新引入 `09e8f8b4e` 对应的提交） |
| v444-v445 | v4.0.43-1..v4.0.45-1 | 328 | 162 | 不提 |
| v446-v447 | v4.0.45-1..v4.0.47-1 | 313 | 162 | 不提 |
| v448 | v4.0.47-1..v4.0.49-1 | 328 | 162 | 不提 |
| v450 | v4.0.49-1..v4.0.50-1 | 270 | 162 | 不提 |
| v452 | v4.0.51-1..v4.0.52-1 | 283 | 162 | 不提 |
| v453 | v4.0.52-1..v4.0.53-1 | 303 | 162 | 修了 #158 带入的（:107） |
| v454 | v4.0.53-1..v4.0.54-1 | 283 | 162 | 不提 |
| v458 | v4.0.54-1..v4.0.58-1 | 399 | 146 | 只查工作树（:32、:46） |
| v459 | v4.0.58-1..v4.0.59-1 | 290 | 146 | 不提 |
| v460 | v4.0.59-1..v4.0.60-1 | 301 | 146 | 不提 |
| v462 | v4.0.60-1..v4.0.62-1 | 358 | 146 | 披露「5 个旧提交」（:113、:126） |

说明：计数是「树里有标记的提交」，一个引入提交之后到被清理之前的所有提交都会被计入；引入提交只有 5 个（EV-L-02）。提交数含各轮的归档/收尾提交。v4.0.51-1（带外 merge）不在表内：它的历史在 v452 重放时已被整体重写。所有轮次的 tag 树本身经复核均无标记。
