---
generated_from_state_version: 8
---

# 验证

## 当前结果

- 结果: **已归档**
- 验证情况: **已完成检查，验证结果已确认**
- 目标周期: 1
- 迭代: 1
- 验证器尝试次数: 1
- 完成时间: 2026-12-14T08:32:44.730Z
- 摘要: 候选 f346d7837 在 v4.0.54^{} 之上完整重放 265 个 fork 提交并追加 1 个收尾提交；上游 16 个提交落地、50 个上游独有文件与 tag 逐字节一致、2 个未发布提交排除；fork 613 个差异文件状态全保持，6 个前端批次共 570 条聚焦用例、10 条上游 Rust 回归、托盘左键契约与全量 Build 日志均通过；版本 4.0.54-1、发布物料、locale 与保真脚本全部复核 PASS。未推送、未打 tag、未清理工作区，主工作区受保护文件未动。

## 验收

| 编号 | 结果 | 来源 | 验收项 | 原因 |
| --- | --- | --- | --- | --- |
| A1 | passed | brief.md | A1：候选分支以 `v4.0.54^{}` 为 merge-base，重放全部 265 个 fork 提交；每个判空、跳过或 patch-id 差异都有 `replay-map.tsv` 逐条归因。 | merge-base 等于 v4.0.54^{}（89ba9603）；replay-map.tsv 265 行经 Git 复算，original/rebased SHA 逐位匹配、index 连续，262 identical + 3 different（#241/#257/#265 均为物料收尾提交），v4.0.54..HEAD 余 1 个 finalize 提交。 |
| A2 | passed | brief.md | A2：`v4.0.54` 的 16 个上游提交已落地，且目标文件与上游一致或按 fork 规则完成可解释叠加；tag 后的 2 个未发布提交不在候选分支中。 | 上游 v4.0.53..v4.0.54 共 16 提交、70 个改动文件；20 个与 fork 交集；其余 50 个与 tag 逐字节一致（50/50）；06f197cf6 与 f89bd58e6 均非 HEAD 祖先。 |
| A3 | passed | brief.md | A3：fork 的构建标识、预设过滤、模型徽章/快捷切换、自动审查模型同步、连通性测试、跨应用导入、双官网链接、供应商菜单/排序、添加供应商左右键、侧栏显隐和托盘左键契约均保留。 | fork 独有差异文件 613 个状态 613/613 保持，新增 4 个仅为本轮正式产物；构建标识（IS_FORK_BUILD/__CCS_FORK_BUILD__/DEV_PANEL_ENABLED）、模型徽章与快捷切换、Grok Build [models] default、Claude 自动审查模型、逐模型连通性、跨应用导入、双官网、供应商菜单/排序、添加供应商左右键、侧栏显隐、托盘左键契约的源码与聚焦回归均通过（6 个前端批次共 570 用例 + Rust 托盘契约）。侧栏显隐仅有源码与全量回归覆盖，没有专门用例。 |
| A4 | passed | brief.md | A4：updater 与 `stream_check` 仍不可达，fork 的发布范围、CI 约束、仓库标识和 `codegen-units` 保持。 | updater/stream_check 关键符号零命中，仅剩 schema 建表与 backup 孤儿表引用；createUpdaterArtifacts=false；tunecc 仓库标识与 codegen-units=1 保留；三个 workflow 与同步前逐字节一致，WSL2 非阻塞与未签名 Windows x64/macOS arm64 发布范围未变。 |
| A5 | passed | brief.md | A5：账号卡、额度缓存、Sessions、Skills、Codex、代理协议、内存回收与 Tern OMP 过滤的上游行为均通过对应源码/测试验收。 | 10 条上游 Rust 回归逐条实跑通过（代理协议、Claude endpoint、DeepSeek reasoning、Codex exp/模型缓存/0.177、Antigravity 官方卡与额度缓存、replay cache 淘汰、FTS 空闲连接），前端 4 文件 102 用例覆盖 Sessions 全应用、Skills 相对路径与网关卡刷新提示。Windows-only 的 2 条 Tern OMP 用例在 macOS 未运行，只核对源码，已记入 risks。 |
| A6 | passed | brief.md | A6：八个 locale 保留 fork 专属键、合入上游新增和改写键，重复键为零，fork-only 统计按当前 `en.json` 与目标 tag 差集复算。 | 8 个 locale dup=0、键序 ok；en/zh fork-only 401，ja/zh-TW 399，de/ko/ru/tr 0；forkOnlyLocaleKeys.ts 相对同步前仅 2 行头注，集合零增删。 |
| A7 | passed | brief.md | A7：版本字段为 `4.0.54-1`，CHANGELOG 同时保留上游 `4.0.54` 与 fork release 段落，release notes 和 whats-new 文件存在且内容来自目标 tag。 | 四个版本字段均为 4.0.54-1；CHANGELOG 同时保留 4.0.54-1 / 4.0.54 / 4.0.53-2 / 4.0.53-1；3 份 release notes 与 whats-new 共 4 个文件与 v4.0.54 逐字节一致。 |
| A8 | passed | brief.md | A8：`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、分批运行的单元测试、`cargo fmt --check`、先无锁后锁定的 `cargo check`、`cargo clippy` 和分线程 Rust 测试按实际结果记录；失败或环境阻塞如实报告。 | Build 保留日志：vitest 402 文件/5638 用例 0 failed（exit 0），cargo test 6017 passed/0 failed/14 ignored（exit 0）；Verify 复跑 typecheck、format:check、knip、cargo fmt --check、cargo clippy -D warnings 全部退出 0，并复读 cargo check 先无锁后锁定的 Finished 日志。 |
| A9 | passed | brief.md | A9：运行 `scripts/fidelity-v454.py`，对上游新增行、fork 新增行、共同差异文件集、逐文件增删行多重集和 locale 键序给出可复算归因，无未归因残余。 | fidelity-v454.py 在候选上重跑 PASS：方向 A=0，方向 B=4（版本流转），633=633 文件面，8 个共同文件差异全部归因，8 locale 键序与重复键通过。 |
| A10 | passed | brief.md | A10：Build/Verify 期间不推送、不打 tag，主工作区既有未跟踪的 `scripts/clean-target.sh` 未被纳入或修改。 | 无远端分支包含 HEAD、HEAD 无 tag；候选工作树仅 Runtime 的 comet-state.yaml 未跟踪；主工作区仅 scripts/clean-target.sh 未跟踪且未被修改或纳入；origin/main 仍为 aef442200。 |

## 检查

| Agent 报告的检查 | 结果 | 执行与证据 | 验收项 | 执行原因 |
| --- | --- | --- | --- | --- |
| python3 scripts/fidelity-v454.py | passed | Verify 重跑（候选未变，复算复核）：PASS。merge-base = v4.0.54^{} = 89ba960397b01acb848b6727bc355e8a015c27a0；v4.0.54..HEAD = 265 重放 + 1 finalize；tag 后未发布上游提交 2。方向 A=0；方向 B=4（四个版本文件 4.0.53-2 → 4.0.54-1）。fork 差异面 633 = 633，missing=0，candidate-only=0（本轮正式产物与脚本按脚本规则排除）；共同文件行多重集差异 8 个，全部归因为 CHANGELOG/README/指南/forkOnlyLocaleKeys 头注/四个版本文件。8 locale：dup=0、键序 ok，en/zh fork-only 401，ja/zh-TW 399，de/ko/ru/tr 0。 | A1, A6, A9 | 新增：A9 要求的可复算归因，由 Verify 以同一候选独立重跑取得实际输出，而非引用 Builder 自述。 |
| replay-map.tsv 逐行复算（git rev-list + csv 解析） | passed | 265 行；index 1..265 连续；original 列与 `git rev-list --reverse v4.0.53^{}..pre-sync-v454` 全部逐位相等；rebased 列与 `git rev-list --reverse v4.0.54^{}..HEAD` 前 265 个全部逐位相等；patch_id_status 仅 identical(262)/different(3)，different 为 #241、#257、#265，与 map 中记录的三条物料收尾提交一致；headTail=1（finalize）。errors=[]。 | A1 | 新增：用 Git 重新计算而不是读 map 自述，独立核对重放顺序、SHA 与状态列。 |
| 上游文件面与未发布提交边界 | passed | `git rev-list --count v4.0.53^{}..v4.0.54^{}` = 16；上游改动 70 个文件，其中 20 个与 fork 差异面交集；其余 50 个上游独有文件与 `v4.0.54:<path>` 逐字节比较 50/50 一致，nonIdentical=[]，missing=[]。`git merge-base --is-ancestor 06f197cf6 HEAD` 与 `f89bd58e6 HEAD` 均返回 1（非祖先）。 | A2 | 新增：以 tag 内容逐字节核对上游独有文件，并直接验证两个未发布提交不在候选历史中。 |
| fork 差异面存在性独立复算（pre-sync-v454 vs HEAD，扣除上游改动文件） | passed | 同步前 fork 独有差异文件 613 个；候选 fork 独有差异文件 617 个；集合对称差 4 个，全部是本轮正式产物（brief.md、specs/upstream-sync/spec.md、replay-map.tsv、scripts/fidelity-v454.py）。613 个既有文件的 present/absent 状态与同步前完全一致，statusMismatch={}。fork 有意删除的 8 个 updater/stream_check 文件在候选中仍不存在。 | A3, A4 | 新增：与 fidelity 脚本口径不同的独立 Git 集合运算，交叉核对 fork 文件面没有丢失或回填。 |
| fork 行为聚焦回归（5 个前端批次 + Rust 聚焦） | passed | 批次 A（供应商卡片/连通性/导入，11 文件 184 用例）passed：ProviderCard.modelBadge 14、websiteLinks 6、ProviderCardActions 8、ProviderList 57、ProviderImportEntry 12、ProviderForm.crossAppImport 9、providerImport 43、providerSchema.websiteUrl2 3、useConnectivityTest 5、ConnectivityTestDialog 19、connectivityTestSettings 8。批次 B（9 文件 105 用例）passed：TrayPanel 45、useModelState 16、useConnectivityProbe 8、GrokBuildProviderForm 15、SidebarCollapsed 2、useTrayNavigation 5、TrayPanelUsageTab 3、TrayPanel.styles 8、GeneralSection.trayStyle 3。批次 C（5 文件 100 用例）passed：ProviderPresetSelector、ProviderPresetSelector.autoPick、AddProviderDialog.entry、AddProviderDialog.hiddenPresets、SidebarOrder。批次 D（4 文件 79 用例）passed：providerModelUtils 52、grokBuildModelConfig 15、grokBuildConfig 6、grokBuildProviderPresets 6。批次 E（4 文件 102 用例）passed：SkillsPageInstall、SessionManagerPage、AgyAccountQuota、AccountQuota.creditExpiry。Rust 聚焦：tray::tests::tray_left_click_never_opens_the_menu 1 passed。 | A3 | 新增：Build 全量已通过，但 A3 要求确认 fork 行为不只是文件在；按用户“分批、低并发”的要求补跑与 fork 功能对应的聚焦用例。 |
| updater 与 stream_check 可达性、构建与 CI 约束 | passed | `tauri-plugin-updater\|tauri_plugin_updater\|auto_update_enabled\|mod app_update\|useAutoUpdate\|AutoUpdatePrompt` 在 src、src-tauri/src、Cargo.toml、tauri.conf.json、Cargo.lock 零命中；`stream_check_provider\|mod stream_check\|useStreamCheck\|connectivity-check` 零命中，stream_check 仅剩 schema.rs 建表与 backup.rs 孤儿表引用及对应测试。tauri.conf.json：createUpdaterArtifacts=false、无 updater 插件段；Cargo.toml：repository=tunecc/cc-switch、codegen-units=1；Cargo.lock 中 cc-switch 版本 4.0.54-1。`.github/workflows/{ci,release,wsl2-nightly}.yml` 与 pre-sync-v454 逐字节一致（ci 的 WSL2 continue-on-error、release 的 tunecc/-N tag 守卫、windows-2022 + macos-15-intel 未签名范围、wsl2-nightly 的 windows-2025 与 rust-cache shared-key/save-if 均保留）。 | A4 | 新增：A4 的裁剪域与 CI/发布约束需在候选上直接取证，不能只依赖 Build 的检索结论。 |
| 版本字段、CHANGELOG 与上游发布物料 | passed | package.json、src-tauri/Cargo.toml、src-tauri/Cargo.lock、src-tauri/tauri.conf.json 均为 4.0.54-1（Node 脚本解析 JSON + 正则读取 Cargo 文件，四值一致）。CHANGELOG.md 同时存在 `## [4.0.54-1] - 2026-12-14`、`## [4.0.54] - 2026-12-13`、`## [4.0.53-2]`、`## [4.0.53-1]`。docs/release-notes/v4.0.54-{en,ja,zh}.md 与 src/whats-new/4.0.54.json 共 4 个文件与 `v4.0.54:<path>` 逐字节一致，`git diff --quiet v4.0.54^{} HEAD -- <这4个文件>` 退出 0。 | A7 | 新增：A7 要求版本、CHANGELOG 双侧保留与发布物料来自目标 tag，逐字节核对比 Build 的自述更直接。 |
| locale 重复键、键序与 fork-only 差集 | passed | fidelity 输出的 8 个 locale 实测：de/ko/ru/tr 各 5091 叶键、fork-only 0；en/zh 各 5487 叶键、fork-only 401；ja/zh-TW 各 5485 叶键、fork-only 399；8 个文件对象作用域 duplicates=0、key-order=ok；en 的 fork-only 清单条目 401 与 FORK_ONLY_LOCALE_KEYS 一致。src/config/forkOnlyLocaleKeys.ts 相对同步前只多 2 行头注，集合零增删。 | A6 | 新增：A6 的重复键、键序和差集复算需要当前候选的实际输出。 |
| 上游 v4.0.54 能力聚焦回归（Rust + 前端） | passed | Rust 逐条实跑并通过：nested_input_declared_tool_shapes_do_not_inject_tools、build_url_strips_full_endpoint_suffix_in_base、deepseek_plaintext_reasoning_item_round_trips_through_thinking_signature、codex_token_staleness_follows_jwt_exp_before_last_refresh、live_cache_reuses_fresh_stored_last_quota_and_skips_when_forced_or_stale、first_third_party_card_keeps_a_native_login_card_to_return_to、reasoning_summaries_flag_is_never_passed_on_the_command_line、a_stale_login_reuses_its_own_cached_list_without_fetching、test_prune_codex_replay_caches_drops_deleted_and_oversized_entries、release_idle_connection_respects_locks_and_reopens_transparently（各 1 passed/0 failed）。前端批次 E 4 文件 102 用例通过，含 Sessions 全部应用、Skills 同仓库同名相对路径、Antigravity 网关卡刷新提示。局限：tern_managed_omp_is_excluded_but_standalone_omp_remains_default 与 tern_bundle_is_distinguished_from_a_shared_bin_directory 为 #[cfg(target_os = "windows")]，本机 macOS 上过滤结果为 0 passed（未运行），只核对了源码存在；shrink_memory 无同名测试，其调用点（lib.rs、lightweight.rs、backup.rs）经 cargo check/clippy 与全量测试覆盖。 | A5 | 新增：A5 要求上游行为通过对应源码/测试验收，逐条运行可执行的回归并如实标注 Windows-only 未运行项。 |
| 复用 Build 全量检查日志（pnpm vitest / cargo test） | passed | 候选自 Build 起未再修改任何源码（finalize 提交只含文档、脚本、版本字段与 locale 头注；本次 Verify 只读，git status 仅剩 Runtime 的 comet-state.yaml）。复读保留日志：/tmp/v454-logs/vitest.log 为 402 文件 / 5638 用例 passed、0 failed、231.25s、vitest_exit=0；/tmp/v454-logs/cargo-test.log 编译 `cc-switch v4.0.54-1`，lib 5763 passed/14 ignored + integration 254 passed，合计 6017 passed / 0 failed、test_exit=0。 | A8 | 复用：同一候选与同一工作树，日志可追溯；按用户“分批、不全量重跑”的要求不再整跑一次。 |
| Verify 复跑静态检查：pnpm typecheck / format:check / knip | passed | 本轮实际执行：`tsc --noEmit` 退出 0；prettier 输出 `All matched files use Prettier code style!`；knip 退出 0。三条命令在同一 shell 中以 && 串联，整体退出 0。 | A8 | 新增：A8 列出的检查项在 Verify 阶段以当前候选再确认一次，避免只引用 Build 结果。 |
| Verify 复跑 Rust 静态检查：cargo fmt --check / cargo clippy -D warnings | passed | `cargo fmt --manifest-path src-tauri/Cargo.toml --check` 退出 0；`cargo clippy --locked --all-targets -- -D warnings` 编译 `cc-switch v4.0.54-1` 后 Finished，pipestatus 退出 0，无警告。Build 的 cargo check（先无锁 1m40s、后锁定 14.13s）日志复读仍为 Finished。 | A8 | 新增：A8 的 Rust 静态项在当前候选复跑，并核对 Build 保留日志。 |
| 交付边界：未推送、未打 tag、主工作区受保护文件未动 | passed | `git branch -r --contains HEAD` 无输出（无远端分支包含候选）；`git tag --points-at HEAD` 无输出；候选 worktree `git status --short` 仅 `?? docs/comet/changes/sync-upstream-v454/comet-state.yaml`（Runtime 管理文件），`git diff --check` 无输出。主工作区 /Users/tune/Downloads/ccs/cc-switch 仅 `?? scripts/clean-target.sh`，未修改、未纳入候选；origin/main 仍为 aef442200。 | A10 | 新增：A10 需要直接观察远端分支、tag 与主工作区状态，而不是依赖流程自述。 |

### Builder 报告的证据

以下为 Builder 报告，不等同于 Runtime 检查凭据或独立验收结果。

- python3 scripts/fidelity-v454.py: passed — PASS on committed candidate f346d7837. merge-base = v4.0.54^{} = 89ba960397b01acb848b6727bc355e8a015c27a0; 265 replayed fork commits + 1 sync-finalize commit; 2 unpublished upstream commits after tag. Direction A = 0, direction B = 4 (4.0.53-2 -> 4.0.54-1 version lines). Fork diff files 633 = 633, 0 missing, 0 candidate-only; 8 shared files differ and all are attributed (CHANGELOG, README, sync guide, forkOnlyLocaleKeys header note, 4 version files). 8 locales: 0 duplicate keys, key order ok, en/zh fork-only 401, ja/zh-TW 399, de/ko/ru/tr 0.
- git diff --quiet v4.0.54 HEAD -- docs/release-notes src/whats-new/4.0.54.json: passed — Upstream v4.0.54 release notes (en/ja/zh) and whats-new file are byte-identical to the tag; git merge-base --is-ancestor 06f197cf6 HEAD is false (unpublished commits absent).
- grep for updater and stream_check reachability: passed — tauri-plugin-updater / auto_update_enabled / mod app_update: 0 hits in src-tauri/src, Cargo.toml, tauri.conf.json, Cargo.lock. stream_check_provider / mod stream_check / useStreamCheck: 0 hits; stream_check only remains as schema table definition and backup orphan-table references. tray.rs keeps set_show_menu_on_left_click(false) and tray/tests.rs keeps tray_left_click_never_opens_the_menu; tauri.conf.json has createUpdaterArtifacts false; Cargo.toml has repository tunecc/cc-switch and codegen-units = 1.
- pnpm install --frozen-lockfile: passed — Completed without lockfile changes.
- pnpm typecheck: passed — tsc --noEmit exit 0 (re-run after final documentation edits).
- pnpm format:check: passed — Prettier: all matched files use Prettier code style (re-run after final documentation edits).
- pnpm knip: passed — knip exit 0.
- pnpm exec vitest run --maxWorkers=2 --minWorkers=1: passed — Full run: 402 test files / 5638 tests passed, 0 failed, 231s. After the last documentation-only edits, tests/config was re-run: 50 files / 1420 tests passed.
- cargo fmt --check: passed — exit 0 in src-tauri.
- cargo check --all-targets (unlocked): passed — Finished dev profile; Cargo.lock was not rewritten (still only the cc-switch version line differs).
- cargo check --locked --all-targets: passed — exit 0.
- cargo clippy --locked --all-targets -- -D warnings: passed — exit 0, no warnings.
- cargo test --locked --all-targets -- --test-threads=4: passed — 6017 passed / 0 failed / 14 ignored across lib (5763 passed, 14 ignored) and integration suites (254 passed).
- git status in main checkout and no push/tag: passed — Main checkout still only shows the untracked scripts/clean-target.sh, untouched. No push, tag, PR, merge or worktree cleanup was performed during Build.
- 已知限制: The application was not launched manually; upstream v4.0.54 behaviour is verified through source, the unit and integration test suites, and the fidelity comparison against the tag, not through interactive use.
- 已知限制: The Rust and frontend test runs happened before the final documentation-only edits (README, CHANGELOG, sync guide, forkOnlyLocaleKeys comment); after those edits, typecheck, format:check, knip, the tests/config suite and the fidelity script were re-run. No Rust or TypeScript source changed after the full runs.

## 阻塞项

_无。_

## 风险与跳过的工作

- 未手动启动桌面应用做交互验收；A3/A5 的行为结论来自源码、聚焦单测与全量单测，不是实机 UI 验收。
- Windows 专属路径（Tern 管理 OMP 的两条 #[cfg(target_os = "windows")] 用例、Windows MSI 打包、WSL2 job）未在本机 macOS 执行；本次只核对源码与 workflow 与同步前逐字节一致，未声称 Windows 实机通过。
- 侧栏面板显隐（visibleSidebarPanels）没有专门回归用例，本次仅核对 App.tsx / Sidebar.tsx / GeneralSection.tsx 的接线与全量测试未回归。
- scripts/fidelity-v454.py 的“候选”口径是 HEAD 加工作区未提交改动；归档后若再产生提交，该脚本的 265+1 提交边界断言需要重新评估，本次结论只对应候选 f346d7837。
- release.yml 的 fork 守卫（repository=tunecc/cc-switch 且 tag 含 '-'）与未签名产物范围未在 CI 上实跑，只做了文件级一致性核对。

## 之前的迭代

| 目标周期 | 迭代 | 尝试 | 结果 | 未解决项 | 摘要 | 完成时间 |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 1 | 1 | pass | — | 候选 f346d7837 在 v4.0.54^{} 之上完整重放 265 个 fork 提交并追加 1 个收尾提交；上游 16 个提交落地、50 个上游独有文件与 tag 逐字节一致、2 个未发布提交排除；fork 613 个差异文件状态全保持，6 个前端批次共 570 条聚焦用例、10 条上游 Rust 回归、托盘左键契约与全量 Build 日志均通过；版本 4.0.54-1、发布物料、locale 与保真脚本全部复核 PASS。未推送、未打 tag、未清理工作区，主工作区受保护文件未动。 | 2026-12-14T08:32:44.730Z |



## 结论

候选 f346d7837 在 v4.0.54^{} 之上完整重放 265 个 fork 提交并追加 1 个收尾提交；上游 16 个提交落地、50 个上游独有文件与 tag 逐字节一致、2 个未发布提交排除；fork 613 个差异文件状态全保持，6 个前端批次共 570 条聚焦用例、10 条上游 Rust 回归、托盘左键契约与全量 Build 日志均通过；版本 4.0.54-1、发布物料、locale 与保真脚本全部复核 PASS。未推送、未打 tag、未清理工作区，主工作区受保护文件未动。
