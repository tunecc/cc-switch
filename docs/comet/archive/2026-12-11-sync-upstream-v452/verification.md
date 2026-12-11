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
- 完成时间: 2026-12-11T11:28:12.987Z
- 摘要: 全部 15 项验收通过：v4.0.52 同步基线与 253 条重放映射完整，fork 魔改与上游 v4.0.51–v4.0.52 能力均落地，功能交集无直接重复，updater/stream_check 边界与 schema 不变，locale 集合经 400 条精确复核，全量前端/后端检查与四 ref 保真通过，文档一致且尚未推送/打 tag。

## 验收

| 编号 | 结果 | 来源 | 验收项 | 原因 |
| --- | --- | --- | --- | --- |
| A1 | passed | brief.md | A1: 同步基线与重放完整：候选分支与 `v4.0.52^{}` 的 merge-base 为 `74136b06f`；253 个 fork 提交按原顺序重放，判空丢弃逐个登记，patch-id 差异逐条归因于 `replay-map.tsv`。 | merge-base = 74136b06f（v4.0.52^{}）；replay-map.tsv 253 行：239 identical / 13 different / 1 dropped，14 条非 identical 均有 attribution；pre-sync-v452 = 03d86bca8。 |
| A2 | passed | brief.md | A2: fork 魔改保留：`IS_FORK_BUILD`、白名单/过滤器、DevPanel、connectivity 前后端与命令注册、模型徽章/快捷切换、`websiteUrl2` 全链路、`VisibleSidebarPanels`、托盘左键契约、跨应用导入、右键菜单与顶部插入均存在且回归检查通过。 | IS_FORK_BUILD、白名单/过滤器、DevPanel、connectivity（lib.rs:1880-1881 注册 connectivity_test_provider_models/connectivity_probe_provider）、ModelQuickSwitch、websiteUrl2、VisibleSidebarPanels、跨应用导入、右键移动与顶部插入均在；vitest 5452 + cargo 5636 用例通过。 |
| A3 | passed | brief.md | A3: 上游 v4.0.51–v4.0.52 能力落地：额度进度线、WorkBuddy 双版本、Claude 套餐名与定价、deeplink `fableModel`、Codex/Copilot/代理修复、Gemini 停服说明、Command Code 余额、「未检测到」、用量筛选排序、Ghostty、Antigravity 技能复制、agy 死锁修复均在上游实现位置落地。 | 上游提交 be22dca0b/0c1f4d334/20e027f00/c2825a3cb/aa7a42f5a 均为 HEAD 祖先；claudePlan Ultra/Max、QuotaPace、WorkBuddyEdition、fableModel（deeplink/provider.rs:715/785）、Gemini 停服文案、notDetected、usedUp 均实测存在。 |
| A4 | passed | brief.md | A4: 功能交集处理正确：本轮已确认无直接重复；rebase 中出现未覆盖的直接重叠时，未取得用户决定前不得替换。 | brief/§4.24 记录本轮无直接重复；en.json 中上游 quota.pace 与 fork 专属 quota.balanceUsedUp 并存；rebase 未出现未覆盖的直接重叠，无需取得用户替换决定。 |
| A5 | passed | brief.md | A5: 更新器域保持 fork 现状：不复活 updater 插件/依赖/命令/托盘菜单项/面板下载按钮；`commands/settings.rs`、`lib/api/settings.ts`、`tray.rs`、`TrayPanel.tsx` 中 updater 相关符号零命中。 | commands/settings.rs、lib/api/settings.ts、tray.rs、TrayPanel.tsx 中 updater 插件/依赖/命令符号零命中；仅保留白名单桩 check_app_update_available。 |
| A6 | passed | brief.md | A6: `stream_check` 保持不可达。 | lib.rs 与 commands/mod.rs 无 stream_check 注册；命中仅为孤儿表 schema/backup、测试与说明注释，services/stream_check.rs 未接线。 |
| A7 | passed | brief.md | A7: 本地化：上游 locale 增改落地，fork 专属键不丢、键序保持，`forkOnlyLocaleKeys.ts` 按 v4.0.52 重新生成，各 locale 作用域查重 dup=0。 | 最终树复跑 localeParity：45 tests passed；FORK_ONLY_LOCALE_KEYS 400 条与 en.json − v4.0.52 en.json 差集完全一致（含 quota.balanceUsedUp），FORK_REMOVED 5 条；8 个 locale JSON dup=0；文档/头注计数已修正为 400（4de219604）。 |
| A8 | passed | brief.md | A8: 数据库与设置：保持当前 `SCHEMA_VERSION`；新增 `workbuddy_edition`、`workbuddy_ai_config_dir` 落地；fork `website_url_2`、`visible_sidebar_panels` 等持久化字段不变。 | SCHEMA_VERSION = 31 未升级；workbuddy_edition/workbuddy_ai_config_dir 在 workbuddy_config.rs/settings.rs 落地；website_url_2（schema.rs:64/490）与 visible_sidebar_panels（settings.rs:721）保持。 |
| A9 | passed | brief.md | A9: 托盘：fork `set_show_menu_on_left_click(false)` 与四分支保持，`tray_left_click_never_opens_the_menu` 通过；上游 pace 与 Gemini 停服文案落地。 | tray.rs:3567 set_show_menu_on_left_click(false)；tray_left_click_never_opens_the_menu 测试存在且 cargo test 全量通过；tray_panel.rs pace_* 与 formatTrayPaceHint 落地，面板无 updater 下载按钮。 |
| A10 | passed | brief.md | A10: 供应商卡片：额度列宽包含 `--w-quota-pace`，fork 卡片新增内容（徽标、快捷切换、连通性入口、双官网链接）保持。 | ProviderCard.tsx:802 额度列宽含 --w-quota-pace；模型徽章、ModelQuickSwitch、双官网链接、连通性入口均保留。 |
| A11 | passed | brief.md | A11: CI 与物料：`Cargo.toml` 保持 tunecc repository、`codegen-units=1`、无 updater；先无锁 `cargo check --all-targets` 剪枝 lock，再 `--locked` 确认；四处版本均为 `4.0.52-1`。 | package.json/tauri.conf.json/Cargo.toml/Cargo.lock 版本均 4.0.52-1；repository=tunecc、codegen-units=1、无 tauri-plugin-updater；cargo check --locked --all-targets 通过。 |
| A12 | passed | brief.md | A12: 全量检查通过：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`、`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked --all-targets`；重负载串行，vitest 限 2 forks、Rust 测试限 4 threads；共享 node_modules 缺 picomatch 导致的 `ciWorkflow.test.ts` 环境失败按既有口径排除并列为风险。 | 9 项检查全部 passed：install/typecheck/format:check/knip/vitest（392 files, 5452 tests）/cargo fmt/check/clippy/test（5636 + 247 passed, 0 failed, 14 ignored）；最终树重跑 typecheck/format/localeParity 仍通过。 |
| A13 | passed | brief.md | A13: 落地保真：运行 `scripts/fidelity-v452.py`，上游侧与 fork 侧缺失逐行归因，无非预期残余。 | 最终树复跑 scripts/fidelity-v452.py：方向 A TOTAL 9 行（Cargo.toml 3、四 locale 尾逗号各 1、TrayPanel 2）全部归因；方向 B TOTAL 4 行版本流转；无非预期残余。 |
| A14 | passed | brief.md | A14: 更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4 与 README fork 差别清单，与本轮终态一致。 | README.md 新增第 19 节、HOW_TO_REBASE_UPSTREAM.md 新增 §4.24 并修正 locale 计数 400，与终态一致。 |
| A15 | passed | brief.md | A15: Build/Verify 不推送、不打 tag；接受并归档后，在 worktree 内执行 `git push --force-with-lease=refs/heads/main:<远端旧sha> origin HEAD:refs/heads/main`，创建并推送 annotated tag `v4.0.52-1`，不创建 PR、不使用 `--force`；交付后核对远端 main/tag 并同步主工作区。 | git ls-remote origin main = 03d86bca8（同步前值）；refs/tags/v4.0.52-1 未创建；本阶段未 push、未打 tag，交付留待归档后按 A15 执行。 |

## 检查

| Agent 报告的检查 | 结果 | 执行与证据 | 验收项 | 执行原因 |
| --- | --- | --- | --- | --- |
| A1 同步基线与重放映射 | passed | 目录 .worktrees/sync-upstream-v452；`git merge-base HEAD v4.0.52^{}` = 74136b06f997d59f3f5847bb4529596e30b52ba9，`pre-sync-v452` = 03d86bca8，`git rev-list --count v4.0.51..pre-sync-v452` = 253；replay-map.tsv 253 行：239 identical / 13 different / 1 dropped（#251 merge 7a2b3bdf3，父含 v4.0.51^{}）；14 处非 identical 均在表内逐条归因。 | A1 | — |
| A2 fork 魔改保留 | passed | 目录同上；grep 实测：IS_FORK_BUILD 7 文件、forkOfficialAllowlist/filterForkPresets 11、DevPanel 3、connectivity 前后端 21、ModelQuickSwitch 2、websiteUrl2 19、VisibleSidebarPanels 6、跨应用导入 ProviderImportEntry/useProviderImportApply、右键 ProviderList moveProviderToTopQuick/onMoveTop/onMoveBottom、新增插入顶部 mutations.ts、托盘左键契约测试 1；全量测试回归通过。 | A2 | — |
| A3 上游 v4.0.51–v4.0.52 能力落地 | passed | 上游提交均已在 HEAD 祖先链：be22dca0b（Claude Ultra/Max）、0c1f4d334（Command Code 空余额）、20e027f00（Ghostty）、c2825a3cb（Antigravity 技能复制）、aa7a42f5a（agy 死锁）；代码实测 src/lib/claudePlan.ts 输出 Ultra/Max、QuotaPaceBadge/quotaPace 8 文件、WorkBuddyEdition 30 文件、fableModel/FABLE_MODEL 25 文件、quota.pace/pace_ 50 文件、Gemini 个人账号停服文案、usedUp 余额文案、UsageDashboard 使用 useAppDisplayOrder。 | A3 | — |
| A4 功能交集处理 | passed | 本轮无直接重复功能；en.json 中上游 `quota.pace` 与 fork 专属 `quota.balanceUsedUp` 在同一 quota 对象内并存（5269/5283 行）；rebase 未出现未覆盖的直接重叠，无需替换既有实现。 | A4 | — |
| A5 更新器域零命中 | passed | grep 'tauri_plugin_updater\|plugin_updater\|tauri-plugin-updater' 于 src-tauri/src/commands/settings.rs、src/lib/api/settings.ts、src-tauri/src/tray.rs、src/tray-panel/TrayPanel.tsx：零命中；commands/settings.rs 仅保留白名单桩 check_app_update_available（返回当前版本号，不联网）。 | A5 | — |
| A6 stream_check 不可达 | passed | `grep stream_check\|streamCheck src-tauri/src/lib.rs src-tauri/src/commands/mod.rs`：无命令注册；命中仅 database/schema.rs 与 backup 的孤儿表、测试与说明注释；services/stream_check.rs 为未接线孤儿文件。 | A6 | — |
| A7 locale 终态 | passed | `pnpm exec vitest run tests/config/localeParity.test.ts`：45 tests passed；FORK_ONLY_LOCALE_KEYS 按 v4.0.52 en.json 重算恰为 400 条（与 en.json 叶键差集完全一致，含 quota.balanceUsedUp），FORK_REMOVED 5 条；8 个 locale JSON object_pairs_hook 查重 dup=0。已把文件头注/§4.24/spec 中的 399 修正为 400（4de219604）。 | A7 | 最终树 4de219604 复跑 localeParity + 集合重算 |
| A8 数据库与设置字段 | passed | SCHEMA_VERSION = 31（src-tauri/src/database/mod.rs:58）未升级；workbuddy_edition/workbuddy_ai_config_dir 在 src-tauri/src/workbuddy_config.rs 与 settings.rs:759 落地；fork website_url_2（schema.rs:64/490）与 visible_sidebar_panels（settings.rs:721）保持。 | A8 | — |
| A9 托盘契约与上游文案 | passed | src-tauri/src/tray.rs:3567 `set_show_menu_on_left_click(false)`；tray_left_click_never_opens_the_menu 测试在 tray/tests.rs:22，cargo test 全量通过；tray_panel.rs pace_* 与 formatTrayPaceHint 落地，TrayPanel.tsx 保留无 updater 下载按钮。 | A9 | — |
| A10 供应商卡片 | passed | ProviderCard.tsx:802 额度列宽包含 `--w-quota-pace`；同文件模型徽章 extractModelBadgeForProvider、ModelQuickSwitchDialog、websiteUrl2、连通性入口均保留。 | A10 | — |
| A11 版本与 Cargo 物料 | passed | package.json/tauri.conf.json/Cargo.toml/Cargo.lock 版本均 4.0.52-1；Cargo.toml repository=https://github.com/tunecc/cc-switch、含 `codegen-units = 1`、无 tauri-plugin-updater；`cargo check --locked --all-targets` 通过，lock 已按 fork 依赖图剪枝一致。 | A11 | — |
| pnpm install --frozen-lockfile | passed | 目录 .worktrees/sync-upstream-v452（2026-12-10 19:36 轮次，代码树此后仅 docs/注释变更）；Lockfile is up to date, resolution step is skipped；Done in 556ms。 | A12 | — |
| pnpm typecheck | passed | tsc --noEmit 无错误；在最终树（4de219604，含 locale 计数修正）复跑一次仍通过。 | A12, A7 | 最终树 4de219604 重跑（locale 计数注释修正后） |
| pnpm format:check | passed | prettier --check src/tests：All matched files use Prettier code style!；最终树复跑通过。 | A12, A7 | 最终树 4de219604 重跑 |
| pnpm knip | passed | knip 无死代码/死依赖报告，退出码 0。 | A12 | — |
| pnpm test:unit（vitest --maxWorkers=2 --minWorkers=1） | passed | Test Files 392 passed (392)，Tests 5452 passed (5452)，Duration 214.94s；未排除任何文件，既有 picomatch 环境风险本轮未触发。 | A12, A2, A9, A10 | — |
| cargo fmt --check | passed | src-tauri 下无格式差异。 | A12 | — |
| cargo check --locked --all-targets | passed | Finished dev profile in 1m 04s，无错误。 | A12, A11 | — |
| cargo clippy --locked --all-targets -- -D warnings | passed | Finished dev profile in 1m 04s，零警告（-D warnings 生效）。 | A12 | — |
| cargo test --locked --all-targets -- --test-threads=4 | passed | test result: ok. 5636 passed; 0 failed; 14 ignored；附属 bin 247 passed; 0 failed；含 tray_left_click_never_opens_the_menu。 | A12, A9 | — |
| scripts/fidelity-v452.py 落地保真 | passed | python3 -I scripts/fidelity-v452.py（四 ref v4.0.52/v4.0.51/pre-sync-v452/HEAD）：方向 A TOTAL 9 行全部归因（Cargo.toml codegen-units 3、四主 locale 尾逗号各 1、TrayPanel.tsx cn( 残差 2）；方向 B TOTAL 4 行（版本流转 4.0.51-1→4.0.52-1），无未归因残余。 | A13 | 最终树 4de219604 复跑（A=9/B=4 未变） |
| A14 fork 文档更新 | passed | docs/HOW_TO_REBASE_UPSTREAM.md 新增 §4.24（v4.0.51–v4.0.52 叠加要点）并修正 locale 计数 400；README.md 新增第 19 节并更新版本号说明；与终态一致。 | A14 | — |
| A15 未推送、未打 tag | passed | `git ls-remote origin refs/heads/main` = 03d86bca8（与同步前一致）；refs/tags/v4.0.52-1 本地不存在、远端未创建；本 change 的 push/tag 留待接受并归档后按 A15 执行。 | A15 | — |

### Builder 报告的证据

以下为 Builder 报告，不等同于 Runtime 检查凭据或独立验收结果。

- A1 同步基线与重放映射: passed — 目录 .worktrees/sync-upstream-v452；`git merge-base HEAD v4.0.52^{}` = 74136b06f997d59f3f5847bb4529596e30b52ba9，`pre-sync-v452` = 03d86bca8，`git rev-list --count v4.0.51..pre-sync-v452` = 253；replay-map.tsv 253 行：239 identical / 13 different / 1 dropped（#251 merge 7a2b3bdf3，父含 v4.0.51^{}）；14 处非 identical 均在表内逐条归因。
- A2 fork 魔改保留: passed — 目录同上；grep 实测：IS_FORK_BUILD 7 文件、forkOfficialAllowlist/filterForkPresets 11、DevPanel 3、connectivity 前后端 21、ModelQuickSwitch 2、websiteUrl2 19、VisibleSidebarPanels 6、跨应用导入 ProviderImportEntry/useProviderImportApply、右键 ProviderList moveProviderToTopQuick/onMoveTop/onMoveBottom、新增插入顶部 mutations.ts、托盘左键契约测试 1；全量测试回归通过。
- A3 上游 v4.0.51–v4.0.52 能力落地: passed — 上游提交均已在 HEAD 祖先链：be22dca0b（Claude Ultra/Max）、0c1f4d334（Command Code 空余额）、20e027f00（Ghostty）、c2825a3cb（Antigravity 技能复制）、aa7a42f5a（agy 死锁）；代码实测 src/lib/claudePlan.ts 输出 Ultra/Max、QuotaPaceBadge/quotaPace 8 文件、WorkBuddyEdition 30 文件、fableModel/FABLE_MODEL 25 文件、quota.pace/pace_ 50 文件、Gemini 个人账号停服文案、usedUp 余额文案、UsageDashboard 使用 useAppDisplayOrder。
- A4 功能交集处理: passed — 本轮无直接重复功能；en.json 中上游 `quota.pace` 与 fork 专属 `quota.balanceUsedUp` 在同一 quota 对象内并存（5269/5283 行）；rebase 未出现未覆盖的直接重叠，无需替换既有实现。
- A5 更新器域零命中: passed — grep 'tauri_plugin_updater|plugin_updater|tauri-plugin-updater' 于 src-tauri/src/commands/settings.rs、src/lib/api/settings.ts、src-tauri/src/tray.rs、src/tray-panel/TrayPanel.tsx：零命中；commands/settings.rs 仅保留白名单桩 check_app_update_available（返回当前版本号，不联网）。
- A6 stream_check 不可达: passed — `grep stream_check|streamCheck src-tauri/src/lib.rs src-tauri/src/commands/mod.rs`：无命令注册；命中仅 database/schema.rs 与 backup 的孤儿表、测试与说明注释；services/stream_check.rs 为未接线孤儿文件。
- A7 locale 终态: passed — `pnpm exec vitest run tests/config/localeParity.test.ts`：45 tests passed；FORK_ONLY_LOCALE_KEYS 按 v4.0.52 en.json 重算恰为 400 条（与 en.json 叶键差集完全一致，含 quota.balanceUsedUp），FORK_REMOVED 5 条；8 个 locale JSON object_pairs_hook 查重 dup=0。已把文件头注/§4.24/spec 中的 399 修正为 400（4de219604）。
- A8 数据库与设置字段: passed — SCHEMA_VERSION = 31（src-tauri/src/database/mod.rs:58）未升级；workbuddy_edition/workbuddy_ai_config_dir 在 src-tauri/src/workbuddy_config.rs 与 settings.rs:759 落地；fork website_url_2（schema.rs:64/490）与 visible_sidebar_panels（settings.rs:721）保持。
- A9 托盘契约与上游文案: passed — src-tauri/src/tray.rs:3567 `set_show_menu_on_left_click(false)`；tray_left_click_never_opens_the_menu 测试在 tray/tests.rs:22，cargo test 全量通过；tray_panel.rs pace_* 与 formatTrayPaceHint 落地，TrayPanel.tsx 保留无 updater 下载按钮。
- A10 供应商卡片: passed — ProviderCard.tsx:802 额度列宽包含 `--w-quota-pace`；同文件模型徽章 extractModelBadgeForProvider、ModelQuickSwitchDialog、websiteUrl2、连通性入口均保留。
- A11 版本与 Cargo 物料: passed — package.json/tauri.conf.json/Cargo.toml/Cargo.lock 版本均 4.0.52-1；Cargo.toml repository=https://github.com/tunecc/cc-switch、含 `codegen-units = 1`、无 tauri-plugin-updater；`cargo check --locked --all-targets` 通过，lock 已按 fork 依赖图剪枝一致。
- pnpm install --frozen-lockfile: passed — 目录 .worktrees/sync-upstream-v452（2026-12-10 19:36 轮次，代码树此后仅 docs/注释变更）；Lockfile is up to date, resolution step is skipped；Done in 556ms。
- pnpm typecheck: passed — tsc --noEmit 无错误；在最终树（4de219604，含 locale 计数修正）复跑一次仍通过。
- pnpm format:check: passed — prettier --check src/tests：All matched files use Prettier code style!；最终树复跑通过。
- pnpm knip: passed — knip 无死代码/死依赖报告，退出码 0。
- pnpm test:unit（vitest --maxWorkers=2 --minWorkers=1）: passed — Test Files 392 passed (392)，Tests 5452 passed (5452)，Duration 214.94s；未排除任何文件，既有 picomatch 环境风险本轮未触发。
- cargo fmt --check: passed — src-tauri 下无格式差异。
- cargo check --locked --all-targets: passed — Finished dev profile in 1m 04s，无错误。
- cargo clippy --locked --all-targets -- -D warnings: passed — Finished dev profile in 1m 04s，零警告（-D warnings 生效）。
- cargo test --locked --all-targets -- --test-threads=4: passed — test result: ok. 5636 passed; 0 failed; 14 ignored；附属 bin 247 passed; 0 failed；含 tray_left_click_never_opens_the_menu。
- scripts/fidelity-v452.py 落地保真: passed — python3 -I scripts/fidelity-v452.py（四 ref v4.0.52/v4.0.51/pre-sync-v452/HEAD）：方向 A TOTAL 9 行全部归因（Cargo.toml codegen-units 3、四主 locale 尾逗号各 1、TrayPanel.tsx cn( 残差 2）；方向 B TOTAL 4 行（版本流转 4.0.51-1→4.0.52-1），无未归因残余。
- A14 fork 文档更新: passed — docs/HOW_TO_REBASE_UPSTREAM.md 新增 §4.24（v4.0.51–v4.0.52 叠加要点）并修正 locale 计数 400；README.md 新增第 19 节并更新版本号说明；与终态一致。
- A15 未推送、未打 tag: passed — `git ls-remote origin refs/heads/main` = 03d86bca8（与同步前一致）；refs/tags/v4.0.52-1 本地不存在、远端未创建；本 change 的 push/tag 留待接受并归档后按 A15 执行。
- 已知限制: 原 Builder 会话 b35596c0-7e36-41e5-8c43-1a8df5363803 在提交回报前被中断；本报告由接手会话 a4720d4e-f503-4af5-a99f-459b4c3c7a12 按 builderResults 的 recover-result 协议补录：核对工作区与候选提交未变、读取原会话实际检查输出，并在最终树复跑 typecheck/format:check/localeParity。
- 已知限制: vitest 与 cargo 全量套件在收尾文档提交 fca6ef46a 之前执行；其后的差异仅 README/HOW_TO/spec/replay-map/保真脚本与 locale 计数的注释修正，不涉及应用代码。
- 已知限制: 全量 vitest 未排除 ciWorkflow.test.ts（该环境风险本轮未触发）；本轮无失败或跳过的验收项。

## 阻塞项

_无。_

## 风险与跳过的工作

- 原 Builder 会话中断后由接手会话按 recover-result 补录；全量 vitest/cargo 套件在 docs-only 收尾提交前执行，最终树仅重跑 typecheck/format/localeParity/fidelity（应用代码未变）。
- comet-state.yaml 在验收过程中由 Runtime 更新，属流程状态文件，不是实现改动。

## 之前的迭代

| 目标周期 | 迭代 | 尝试 | 结果 | 未解决项 | 摘要 | 完成时间 |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 1 | 1 | pass | — | 全部 15 项验收通过：v4.0.52 同步基线与 253 条重放映射完整，fork 魔改与上游 v4.0.51–v4.0.52 能力均落地，功能交集无直接重复，updater/stream_check 边界与 schema 不变，locale 集合经 400 条精确复核，全量前端/后端检查与四 ref 保真通过，文档一致且尚未推送/打 tag。 | 2026-12-11T11:28:12.987Z |



## 结论

全部 15 项验收通过：v4.0.52 同步基线与 253 条重放映射完整，fork 魔改与上游 v4.0.51–v4.0.52 能力均落地，功能交集无直接重复，updater/stream_check 边界与 schema 不变，locale 集合经 400 条精确复核，全量前端/后端检查与四 ref 保真通过，文档一致且尚未推送/打 tag。
