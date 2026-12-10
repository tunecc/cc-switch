# 目标

将 fork `tunecc/cc-switch` 的 `main` 从上游已发布 tag `v4.0.51` 同步到 `v4.0.52`，最终基线为 peeled commit `74136b06f997d59f3f5847bb4529596e30b52ba9`。按原顺序重放 `v4.0.51..main` 的 253 个 fork 提交，fork 版本号从 `4.0.51-1` 更新为 `4.0.52-1`。上游本轮功能与修复全部落地（fork 已裁剪或已移除的功能域除外），fork 全部魔改保留且可用，无丢失、无行为回归。

用户要求：继续同步上游更新并保留自己的修改；如果上游实现了 fork 已有功能，必须先询问用户，分析保留上游实现、fork 实现或混合实现哪一种更好，再按用户决定执行。

# 范围

## 同步区间与取证

- 目标基线：已发布 annotated tag `v4.0.52`（tag object `72972818bf2567c6894a78ddfe64b6714ab1938d`），peeled commit `74136b06f997d59f3f5847bb4529596e30b52ba9`。
- 本轮区间：`v4.0.51..v4.0.52`，共 27 个提交、172 个文件、+10,643/−1,478；新增 11、修改 161、删除 0。
- 同步前 fork main：`03d86bca8`（`chore(release): v4.0.51-1`），merge-base 为 `53d25c999`（`v4.0.51^{}`）；`v4.0.51..main` 共 253 个 fork 提交。
- `v4.0.52` 之后 `upstream/main` 有 5 个未发布提交（`32607bfbb` `.cc-switch` 0700 权限、`c30eb4080` 隐藏列表搜索快捷键、`c91b52a74` OpenCode 空显示名回退、`7c69ecbf7` 流式 message start content、`9c1d7091e` Windows MSI 元数据），本轮不纳入，沿用「只锁已发布 tag」口径。
- 两侧共同改动 39 个文件，主要为 `ci.yml`、`CHANGELOG.md`、`package.json`、`Cargo.{toml,lock}`、`tauri.conf.json`、`lib.rs`、`tray.rs`、`tray_panel.rs`、`tray/tests.rs`、`settings.rs`、`commands/settings.rs`、`deeplink/provider.rs`、`database/{schema,tests}.rs`、`provider.rs`、`services/provider/{live,mod}.rs`、`mode/stack.rs`、`ProviderCard.tsx`、`WorkBuddyProviderForm.tsx`、`TrayPanel.tsx`、`tray-panel/api.ts`、`lib/api/settings.ts`、`lib/query/mutations.ts`、`types.ts`、6 个预设目录、4 个 locale 与相关测试；按 `docs/HOW_TO_REBASE_UPSTREAM.md` §3/§4 合并。
- 取证性 fetch 只允许 `git fetch upstream --tags`（不带 prune）或 `git fetch upstream tag v4.0.52`。
- 工作区：独立 worktree `.worktrees/sync-upstream-v452`，分支 `comet/sync-upstream-v452`；主目录未跟踪的 `scripts/clean-target.sh` 保持原样，不纳入本轮提交。
- 同步方式沿用完整 `git rebase v4.0.52`，重放全部 253 个 fork 提交，不 cherry-pick、不 merge。
- rebase 前保留安全参照：既有本地分支 `pre-sync-v450` 不动；新建 `pre-sync-v452` 指向 `03d86bca8`，不推送。

## 上游主题（v4.0.51–v4.0.52）

1. **额度时间进度基准线（闸刀）**：新增 `QuotaMeter`、`QuotaPaceBadge`、`quotaPace`，授权中心、展开额度条、供应商卡片与托盘面板显示时间进度对比；后端 `PaceWindow`、`PanelTexts.pace_*`（#10388）。
2. **WorkBuddy 国际版 / 国内版**：`WorkBuddyEdition`、`workbuddy_edition`、`workbuddy_ai_config_dir`，切换版本时重写 MCP/Skills/提示词并刷新托盘；新增 `config/workbuddy.ts`、`useWorkBuddyEdition`；WorkBuddy 5.13 授权目录与 Windows 检测修复（#10154）。
3. **Claude**：Max 20x 显示 Ultra、Max 5x 显示 Max（#10435）；用量按 models.dev 带点号的定价行计价，新增 Claude Mythos 5.2 定价。
4. **deeplink**：Claude / Claude Desktop 链接接受 `fableModel`（`ANTHROPIC_DEFAULT_FABLE_MODEL`）；deeplink 生成器 Base64 输入补可访问名称（#10443）。
5. **Codex / Copilot / 代理**：OpenCode 路由 Muse 模型扁平化 namespace tools（#10432）；官方模型可作聚合子代理（#8776）；目录行换模型时清除 image-input；Copilot MAI Code 走 Responses；Bedrock「invalid encrypted reasoning」识别。
6. **Gemini / 额度 / 应用**：Gemini CLI 个人账号停服说明；Command Code 空余额显示用尽；桌面应用未安装显示「未检测到」；用量应用筛选与 `useAppDisplayOrder` 对齐（#10439）。
7. **其他修复**：Ghostty 会话恢复（#5572）、Windows 下 Antigravity 技能真实目录复制（#10422）、agy 聚合卡删除死锁、Codex 插件列表网络超时、AICodeMirror 预设根域与备用端点。
8. **发布物料**：CHANGELOG、三语 release notes、`whats-new/4.0.52.json`；无 schema 升级、无新增依赖。

## 功能交集调查结论

按目标对象、执行链路、UI 入口核对；fork 专属关键词（`IS_FORK_BUILD`、`forkOfficialAllowlist`、`website_url_2`/`websiteUrl2`、`VisibleSidebarPanels`、`connectivity_test`、`ModelQuickSwitch`、`DevPanel`、`tauri_plugin_updater`、`stream_check`）在上游 diff 中零命中。

- **直接重复功能：本轮未发现。**
- **deeplink `fableModel` ≠ fork Fable 档位**：fork 在供应商表单已支持 Fable 档；上游补的是 deeplink 导入链路，互补，取上游。fork 在 `deeplink/provider.rs` 仅有 `website_url_2: None`，保留。
- **WorkBuddy 版本切换 ≠ fork 更新器裁剪**：fork 在 `commands/settings.rs`、`lib/api/settings.ts`、`tray.rs` 删除的是应用内 updater 链路；接纳上游 WorkBuddy 版本逻辑，updater 不得复活。
- **额度进度线 ≠ fork 托盘/卡片改动**：fork 在 `TrayPanel.tsx` 只删「下载更新」按钮；`ProviderCard.tsx` 的 fork 改动为模型徽章/快捷切换/连通性入口，冲突仅额度列宽一行，合入 `--w-quota-pace`。
- 若完整 rebase 中发现本表未覆盖的直接功能重叠，暂停实现并向用户展示保 fork、取上游、混合三种方案，等待明确选择。

## 目录结构

### 新建

- 本 change 正式产物：`docs/comet/changes/sync-upstream-v452/{brief.md,specs/upstream-sync/spec.md,replay-map.tsv}`。
- 落地保真脚本 `scripts/fidelity-v452.py`，四 ref 为 `v4.0.52` / `v4.0.51` / `pre-sync-v452` / `HEAD`，沿用原始文本行多重集差集口径。
- 随上游落地的 11 个新增文件：`src/components/quota/{QuotaMeter.tsx,QuotaPaceBadge.tsx,quotaPace.ts}`、`src/config/workbuddy.ts`、`src/hooks/useWorkBuddyEdition.ts`、`tests/components/quotaPace.test.tsx`、`tests/config/workbuddy.test.ts`、`docs/release-notes/v4.0.52-{zh,en,ja}.md`、`src/whats-new/4.0.52.json`。

### 修改

- 重放全部 253 个 fork 提交；39 个共享文件按 §3/§4 合并。
- 版本：`package.json`、`Cargo.toml`、`Cargo.lock`、`tauri.conf.json` 终态统一 `4.0.52-1`。
- 后端：`tray.rs`/`tray_panel.rs`（pace 与 Gemini 停服文案 + fork 无 updater、左键契约）、`settings.rs`/`commands/settings.rs`（WorkBuddy 版本 + fork 无 updater）、`deeplink/provider.rs`、`database/schema.rs`、`provider.rs`、`services/provider/*`、`mode/stack.rs`、`lib.rs` 等。
- 前端：`ProviderCard.tsx`、`TrayPanel.tsx`、`tray-panel/api.ts`、`WorkBuddyProviderForm.tsx`、`lib/api/settings.ts`、`lib/query/mutations.ts`、`types.ts`、预设目录与 locale。
- CI：接受上游本轮改动；`ci.yml`/`release.yml` 保持 fork 独立 WSL2（continue-on-error）、nextest、裁剪与 `macos-15` 语义。
- fork 文档：更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4（新增本轮小节）与 README fork 差别清单。

### 删除

- 上游本轮无文件删除；fork 已删除的 updater 与 `stream_check` 可达链路不得被重放带回。

### 明确不建

- 不纳入 `v4.0.52` 后 5 个未发布提交。
- 不创建 PR；Build/Verify 不执行 push 或打 tag。
- 不做同步之外的功能开发，不修改 `scripts/clean-target.sh`。

# 非目标

- 不纳入上游未发布提交。
- 不恢复 fork 已移除的应用内 updater 与 `stream_check`。
- 不扩展 fork 功能范围（不扩充预设白名单，不把额度进度线接入 fork 专属组件之外的新入口）。
- 不处理与本同步无关的 fork 新需求。

# 验收示例

- A1: 同步基线与重放完整：候选分支与 `v4.0.52^{}` 的 merge-base 为 `74136b06f`；253 个 fork 提交按原顺序重放，判空丢弃逐个登记，patch-id 差异逐条归因于 `replay-map.tsv`。
- A2: fork 魔改保留：`IS_FORK_BUILD`、白名单/过滤器、DevPanel、connectivity 前后端与命令注册、模型徽章/快捷切换、`websiteUrl2` 全链路、`VisibleSidebarPanels`、托盘左键契约、跨应用导入、右键菜单与顶部插入均存在且回归检查通过。
- A3: 上游 v4.0.51–v4.0.52 能力落地：额度进度线、WorkBuddy 双版本、Claude 套餐名与定价、deeplink `fableModel`、Codex/Copilot/代理修复、Gemini 停服说明、Command Code 余额、「未检测到」、用量筛选排序、Ghostty、Antigravity 技能复制、agy 死锁修复均在上游实现位置落地。
- A4: 功能交集处理正确：本轮已确认无直接重复；rebase 中出现未覆盖的直接重叠时，未取得用户决定前不得替换。
- A5: 更新器域保持 fork 现状：不复活 updater 插件/依赖/命令/托盘菜单项/面板下载按钮；`commands/settings.rs`、`lib/api/settings.ts`、`tray.rs`、`TrayPanel.tsx` 中 updater 相关符号零命中。
- A6: `stream_check` 保持不可达。
- A7: 本地化：上游 locale 增改落地，fork 专属键不丢、键序保持，`forkOnlyLocaleKeys.ts` 按 v4.0.52 重新生成，各 locale 作用域查重 dup=0。
- A8: 数据库与设置：保持当前 `SCHEMA_VERSION`；新增 `workbuddy_edition`、`workbuddy_ai_config_dir` 落地；fork `website_url_2`、`visible_sidebar_panels` 等持久化字段不变。
- A9: 托盘：fork `set_show_menu_on_left_click(false)` 与四分支保持，`tray_left_click_never_opens_the_menu` 通过；上游 pace 与 Gemini 停服文案落地。
- A10: 供应商卡片：额度列宽包含 `--w-quota-pace`，fork 卡片新增内容（徽标、快捷切换、连通性入口、双官网链接）保持。
- A11: CI 与物料：`Cargo.toml` 保持 tunecc repository、`codegen-units=1`、无 updater；先无锁 `cargo check --all-targets` 剪枝 lock，再 `--locked` 确认；四处版本均为 `4.0.52-1`。
- A12: 全量检查通过：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`、`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked --all-targets`；重负载串行，vitest 限 2 forks、Rust 测试限 4 threads；共享 node_modules 缺 picomatch 导致的 `ciWorkflow.test.ts` 环境失败按既有口径排除并列为风险。
- A13: 落地保真：运行 `scripts/fidelity-v452.py`，上游侧与 fork 侧缺失逐行归因，无非预期残余。
- A14: 更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4 与 README fork 差别清单，与本轮终态一致。
- A15: Build/Verify 不推送、不打 tag；接受并归档后，在 worktree 内执行 `git push --force-with-lease=refs/heads/main:<远端旧sha> origin HEAD:refs/heads/main`，创建并推送 annotated tag `v4.0.52-1`，不创建 PR、不使用 `--force`；交付后核对远端 main/tag 并同步主工作区。
