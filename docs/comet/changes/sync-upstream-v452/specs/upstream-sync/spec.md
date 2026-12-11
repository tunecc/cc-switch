# 完整目标规格：upstream-sync（v4.0.52 轮）

> 本文件描述 `sync-upstream-v452` 完成后的 upstream-sync 完整状态。上一轮完整状态保存在 `docs/comet/archive/2026-12-08-sync-upstream-v450/`。

## 概述

fork `tunecc/cc-switch` 保持可干净 rebase 到上游已发布版本之上的同步状态。本轮将 main 从 `v4.0.51` 推进到 `v4.0.52`，peeled 基线为 `74136b06f997d59f3f5847bb4529596e30b52ba9`，fork 版本从 `4.0.51-1` 更新为 `4.0.52-1`。

同步前 `v4.0.51..main` 的 253 个 fork 提交按原顺序重放，不 cherry-pick、不 merge；上游 27 个提交、172 个文件（+10,643/−1,478）的变更全部落地，fork 已明确关闭的 updater、stream_check、Linux release 裁剪域不恢复。同步后保留 fork 全部自有功能与用户可见行为。

## Git 与重放终态

- 候选分支的 merge-base 与 `v4.0.52^{}` 精确等于 `74136b06f`。
- `v4.0.52..候选分支` 只包含重放后的 fork 作者提交、本轮同步/文档/归档提交与 Comet 正式产物。
- 安全参照 `pre-sync-v452` 指向同步前 `03d86bca8`，仅本地保存，不推送。
- 重放映射见 `replay-map.tsv`：253 行，patch-id 239 相同、13 不同、判空丢弃 1；主题序列与 pre-sync 一致。
  - 丢弃：#251 `7a2b3bdf3` 为 merge 提交（父 `ddabfc6e4` + `53d25c999` = `v4.0.51^{}`），rebase 压平，其上游内容已含于 `v4.0.52` 基线。
  - 仅上下文位移：#5、#42、#46、#233（#233 为 rerere 复用历轮解法）。
  - 归属位移：`ProviderList.tsx` +1/−2 由 #216 前移至 #67，总量不变。
  - 被上游现行实现消化：#34、#177 的 Sidebar（上游改用 `useAppDisplayOrder`，弃用 `orderAppIds` import）。
  - locale 冲突取 HEAD：#177 四主语言保留上游 `pace`，fork 增量缩为 4/4（zh 5/5）。
  - 版本流转：#241 统一 `4.0.52-1`（`ci.yml`/`ciWorkflow.test.ts` rerere 复用，Cargo.lock 剪枝前移）；#243/#246/#250/#253 版本四文件退出文件集；#253 CHANGELOG 两侧段落并集。
- 只锁已发布 tag，不纳入 `v4.0.52` 后 `upstream/main` 的 5 个未发布提交；取证 fetch 不使用 prune。

## 上游能力与修复终态

以下能力保持上游实现位置、数据模型与 UI 入口，不额外复制一套 fork 版本：

1. **额度时间进度线**：`QuotaMeter`、`QuotaPaceBadge`、`quotaPace`；授权中心、展开额度条、供应商卡片额度列（`--w-quota-pace`）与托盘面板（`formatTrayPaceHint`、`usePanelClock`）显示进度对比；后端 `PaceWindow`、`PanelTexts.pace_*`。
2. **WorkBuddy 国际版/国内版**：`WorkBuddyEdition`、`workbuddy_edition`、`workbuddy_ai_config_dir`、`config/workbuddy.ts`、`useWorkBuddyEdition`；WorkBuddy 5.13 授权目录与 Windows 检测修复。
3. **Claude**：Max 20x 显示 Ultra、Max 5x 显示 Max；models.dev 带点号定价行兜底匹配，新增 Claude Mythos 5.2 定价。
4. **深链接 `fableModel`**：Claude / Claude Desktop 链接可选 Fable 模型，写入 `ANTHROPIC_DEFAULT_FABLE_MODEL`。
5. **Codex 聚合官方子代理**：OpenAI Official 为默认供应商时可选其公开模型作为子代理。
6. **修复**：聚合 Antigravity 卡片删除死锁、Antigravity Skills Windows 复制、Codex 改名后图片输入、LiteLLM 后的 Bedrock、Copilot MAI Code、OpenCode Muse、Gemini CLI 个人账号停服说明、Command Code 空余额、Codex 插件列表超时、Ghostty 会话恢复、用量筛选排序、深链接生成器无障碍标签、桌面应用「未检测到」。

## 功能交集终态（无二选一）

- 本轮已确认无直接重复功能；rebase 中未出现未覆盖的直接重叠。
- 上游 `quota.pace` 与 fork 专属 `quota.balanceUsedUp` 在同一 `quota` 对象内并存。
- 若出现未覆盖的直接重叠，未取得用户决定前不得替换；按保 fork、取上游、混合三种方案由用户选择。

## fork 保留域终态

- **构建标识**：`IS_FORK_BUILD`/`__CCS_FORK_BUILD__`、DevPanel、fork 角标、`dev:fork` 隔离预览。
- **预设白名单**：`forkOfficialAllowlist` + `filterForkPresets`，顺序不变。
- **表单与模型**：模型徽章/快捷切换、1M 全选、模型搜索。
- **主页**：双官网链接全链路、跨应用导入、右键完整菜单、顶部插入、批量连通性探针与逐模型连通性测试、侧栏面板显隐。
- **托盘**：左键切换主窗口、`set_show_menu_on_left_click(false)`、`panel_visible` 四分支与 `tray_left_click_never_opens_the_menu`；托盘面板无 updater 下载按钮。
- **更新器**：无 updater 插件/依赖/命令/托盘菜单项/面板下载按钮。
- **stream_check**：不可达。
- **CI/发布**：WSL2 步骤非阻塞（`continue-on-error`）；`codegen-units = 1`（不采纳上游 16）；Cargo.toml `repository = tunecc`。

## locale 终态

- 四主语言以 `v4.0.52` 上游内容为基线，上游新增键（`quota.pace.*` 等）合入，fork 专属键插回。
- `forkOnlyLocaleKeys.ts` 补登 fork 专属 `quota.balanceUsedUp`（a0b722c34），按 v4.0.52 en.json 复核 fork 专属共 400 个（含 v4.0.50 后 auto-review 轮新增的 `providerForm.quickSetSuccessWithReview`）；`localeParity.test.ts` 45 用例通过。

## 版本与锁文件终态

- `package.json`、`tauri.conf.json`、`Cargo.toml`、`Cargo.lock` 的 cc-switch 版本统一 `4.0.52-1`。
- CHANGELOG 新增 `[4.0.52-1]`，保留上游 `[4.0.52]`，fork 版本段落按版本从新到旧排列（`4.0.50-2`/`4.0.50-1` 置于 `4.0.50` 前，`4.0.49-1` 置于 `4.0.49` 前）。

## 验证与保真终态

- 前端：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`（vitest 限 2 forks）全部通过。
- 后端：`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked --all-targets -- --test-threads=4` 全部通过。
- 保真：`scripts/fidelity-v452.py`（`v4.0.52`/`v4.0.51`/`pre-sync-v452`/`HEAD`）。方向 A = 9 行：`Cargo.toml` 3（fork 保持 `codegen-units = 1`）、四主 locale 各 1（`quota.pace` 闭合行后接 fork `balanceUsedUp` 产生的尾逗号差异）、`TrayPanel.tsx` 2（fork 删除 updater 下载按钮的 `cn(` 残差）。方向 B = 4 行：版本流转 `4.0.51-1 → 4.0.52-1`。无未归因残余。
- 交付：Build/Verify 不推送、不打 tag；归档后 `git push --force-with-lease=refs/heads/main:<远端旧sha> origin HEAD:refs/heads/main` + annotated tag `v4.0.52-1`，不建 PR、不用 `--force`。
