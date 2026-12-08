# 目标

将 fork `tunecc/cc-switch` 的 `main` 从上游已发布 tag `v4.0.49` 同步到 `v4.0.50`，最终基线为 peeled commit `b0950d3d7aec1bdc25b23ec89fb401349e533609`。按原顺序重放 `v4.0.49..main` 的 245 个 fork 提交，fork 版本号从 `4.0.49-1` 更新为 `4.0.50-1`。上游本轮功能与修复全部落地（fork 已裁剪或已移除的功能域除外），fork 全部魔改保留且可用，无丢失、无行为回归。

用户要求：继续同步上游更新并保留自己的修改；如果上游实现了 fork 已有功能，必须先询问用户，分析保留上游实现、fork 实现或混合实现哪一种更好，再按用户决定执行。

# 范围

## 同步区间与取证

- 目标基线：已发布 annotated tag `v4.0.50`（tag object `e1712360cba44fba91a3ea5302f11efb0aa8cc53`），peeled commit `b0950d3d7aec1bdc25b23ec89fb401349e533609`。
- 本轮区间：`v4.0.49..v4.0.50`，共 23 个提交、109 个文件、+4,828/−737；其中新增 10、修改 99、删除 0。
- 同步前 fork main：`ab5bd2195`（`chore(native): archive sync-upstream-v448`）；`v4.0.49..main` 共 245 个 fork 提交。
- `v4.0.50` 之后的 `upstream/main` 有 2 个未发布提交（`e79658f92` 韩语 UI/托盘翻译细化、`091f425b2` macOS 后端检查拆分与增量 codegen），本轮不纳入，沿用历轮「只锁已发布 tag」口径。
- 两侧共同改动 27 个文件：`.github/workflows/ci.yml`、`CHANGELOG.md`、`README.md`、`package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json`、`src-tauri/src/{lib.rs,deeplink/provider.rs,services/provider/mod.rs}`、`src/components/providers/forms/ProviderForm.tsx`、`src/config/{gemini,grokBuild,hermes,openclaw,opencode,pi}ProviderPresets.ts`、`src/i18n/locales/{zh,en,ja,zh-TW}.json`、`src/lib/api/settings.ts`、`tests/components/{AppsPage.upgrades,DeepLinkImportDialog,GrokBuildProviderForm,SwitchModePanel}.test.tsx`、`tests/components/__snapshots__/ProviderForm.presetRows.golden.test.tsx.snap`。共享文件按 `docs/HOW_TO_REBASE_UPSTREAM.md` §3/§4 合并，保留 fork 语义并接纳上游新增。
- 取证性 fetch 只允许 `git fetch upstream --tags`（不带 prune）或 `git fetch upstream tag v4.0.50`。
- 工作区：独立 worktree `.worktrees/sync-upstream-v450`，分支 `comet/sync-upstream-v450`；主目录未跟踪的 `scripts/clean-target.sh` 保持原样，不纳入本轮提交。
- 同步方式沿用完整 `git rebase v4.0.50`，重放全部 245 个 fork 提交，不 cherry-pick、不 merge；冲突共享文件取上游结构并叠加 fork 必要语义。
- rebase 前的安全参照分支 `pre-sync-v450` 指向同步前 main `ab5bd2195`，不推送。

## 上游主题（v4.0.49–v4.0.50）

1. **Antigravity 思考等级与模型表**：直连第三方供应商支持 Gemini 4 Argon/Carbon/Hydrogen/Neon 的 low/medium/high（xhigh 仅 genai 协议 Hydrogen/Neon），路由与聚合模式支持 `/effort` 切档；`agyPresetModels.ts` 为 34 个预设预填模型、上下文、输出上限与思考等级；genai 路由放开 xhigh（#10355）。
2. **Antigravity 深链接模型表**：`deeplink/provider.rs` 支持链接携带 `gateway.models/defaultModel/modelOptions`，导入时补全 Gemini 4 思考等级；`deepLinkConfigPreview` 与 `DeepLinkImportDialog` 展示逐模型选项；链接生成器模板与接入指南更新。
3. **Antigravity 系统级网关提醒**：`desktop_app` 新增 `get_agy_admin_gateway_path`，Antigravity 页面在系统 `admin_settings.json` 启用网关时显示路径与处理办法，不修改该文件。
4. **WorkBuddy 预设与检测**：新增 `workbuddyChatPresets.ts` 73 条 Chat Completions 预设（总计 71→143）；识别 WorkBuddy 5.12.1 改名后的 Windows 进程；未启动过但已安装的 ZCode/WorkBuddy 通过 `.app` 包/卸载注册表识别（`desktop_app.rs`、`is_desktop_app_installed`）。
5. **应用页工具检测重试**：`useToolManagement` 检测失败后自动重试，重新进入页面或切回窗口时重查，状态改为「未检测到」并提供「重试」（#8396）。
6. **模型列表与预设**：按 Gemini 协议从 New API 中转读取模型列表时兼容其命名；中转预设主力 GPT 模型换成 `gpt-6.2-sol`；88API 地址迁至 `88api.net`；新增 FastAIToken。
7. **Claude / 插件与会话**：Windows 仅安装 Claude 桌面版时插件页使用其自带 Claude Code；Claude Code 分叉/续接会话从开头快照记录恢复项目目录（#10341）。
8. **DeepSeek Harness 用量**：`/compact` 与自动压缩请求计入用量（#10361）。
9. **OpenCode 保存一致性**：live 写失败时回滚数据库行，且并发更新已落库时放弃回滚（#7829）。
10. **WebDAV**：服务器提前关闭连接时上传自动重试一次（#10320）。
11. **Gemini/Antigravity 请求地址**：输入过程中不再剥除尾部 `/`，可正常键入（#10336）。
12. **发布与物料**：CHANGELOG、四语言 release notes、`whats-new/4.0.50.json`、用户手册与深链接指南更新；`.github/workflows/ci.yml` 仅在 backend 快速通道补 `src-tauri/src/desktop_app.rs` 一行。本轮无数据库 schema 升级（保持 v31），无新增运行时依赖（`Cargo.lock` 仅版本号一行）。

## 功能交集调查结论

按目标对象、执行链路、UI 入口三个维度核对，不以功能名或关键词命中直接判重。

- **直接重复功能：本轮未发现。** 逐项核对 fork 的构建标识/DevPanel、预设白名单、Claude 表单布局与 1M 全选、模型搜索、模型徽章/快捷切换、侧栏面板显隐、关闭应用内更新器、右键完整菜单与顶部插入、逐模型/批量连通性测试、双官网链接、跨应用导入、托盘左键契约；上游 `v4.0.49..v4.0.50` diff 中这些实现的关键词（`IS_FORK_BUILD`、`forkOfficialAllowlist`、`website_url_2`、`VisibleSidebarPanels`、`connectivity_test`、`ModelQuickSwitch`、`DevPanel` 等）零命中。
- **WorkBuddy 73 条预设 ≠ fork 预设裁剪冲突**：`WorkBuddyProviderForm` 已对 `workbuddyProviderPresets` 调用 `filterForkPresets("workbuddy", …)`，fork 白名单仅保留 Ollama / LM Studio / vLLM；新增的第三方 Chat Completions 预设按既有政策在 fork 构建下不显示，上游构建不受影响，无需另写一套过滤。
- **应用页工具检测重试 ≠ fork 连通性测试**：前者检测 CLI/应用是否安装，后者测试供应商真实请求；对象与链路不同，直接接纳。
- **New API Gemini 模型列表 ≠ fork 模型搜索/快捷切换**：fork 的搜索与快捷切换复用同一后端模型列表接口，本轮只改后端解析，无 competing 实现。
- **Claude 桌面版自带 CLI ≠ fork Claude Desktop 表单完整 URL**：前者是插件页的 CLI 定位回退，后者是表单模型映射开关，互不相干。
- **agy 思考等级/深链接模型表 ≠ fork 模型徽章/快捷切换与跨应用导入**：fork 的徽章/快捷切换只覆盖 claude/codex，agy 明确不进入；深链接（`ccswitch://`）与跨应用供应商导入是两条入口，无重叠。
- **预设模型改名/88API 迁移 ≠ fork 白名单**：fork 白名单按预设 `name` 精确匹配，被改的是端点与模型元数据；`hidden?` 字段与「原下标编号 → hidden → 白名单过滤」顺序保持。
- **OpenCode 行回滚/WebDAV 重试/DSH 用量/会话目录**：均为上游独有修复，fork 无对应实现。
- 若完整 rebase 中发现本表未覆盖的直接功能重叠，暂停实现并向用户展示保 fork、取上游、混合三种方案，等待明确选择。

## 目录结构

### 新建

- 本 change 正式产物：`docs/comet/changes/sync-upstream-v450/{brief.md,specs/upstream-sync/spec.md,replay-map.tsv}`。
- 本轮落地保真脚本 `scripts/fidelity-v450.py`，四 ref 为 `v4.0.50` / `v4.0.49` / `pre-sync-v450` / `HEAD`，沿用原始文本行多重集差集口径。
- 重放映射与归因证据 `docs/comet/changes/sync-upstream-v450/replay-map.tsv`，逐行记录 245 个原提交、重放提交、patch-id 状态与差异原因。
- 随上游落地的新增源码、测试、文档与物料：`src-tauri/src/desktop_app.rs`、`src/config/agyPresetModels.ts`、`src/config/workbuddyChatPresets.ts`、`tests/hooks/useToolManagement.recovery.test.ts`、`tests/config/agyPresetModels.test.ts`、`docs/release-notes/v4.0.50-{zh,en,ja}.md`、`src/whats-new/4.0.50.json` 等。

### 修改

- 重放全部 245 个 fork 提交；27 个共享文件按 §3/§4 合并。
- 版本与物料：`package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json` 终态统一 `4.0.50-1`。
- 后端：`lib.rs`（新模块/命令注册叠加 fork 无 updater、托盘左键语义）、`deeplink/provider.rs`（agy 模型表 + fork `website_url_2`）、`services/provider/mod.rs`（OpenCode 回滚 + fork 测试字段）、`commands/config.rs`、`desktop_app.rs`、`live/project/agy.rs`、`agy_config.rs`、`proxy/providers/agy.rs`、`session_manager/providers/claude.rs`、`services/session_usage_dsh.rs`、`services/model_fetch.rs`、`services/webdav.rs`、`mode/stack.rs` 等。
- 前端：`ProviderForm.tsx`（agy 预设设置 + fork 白名单/官方卡下标）、`WorkBuddyProviderForm`、`AppsPage.tsx`、`useToolManagement.ts`、`SwitchModePanel.tsx`、`DeepLinkImportDialog.tsx`、`deepLinkConfigPreview.ts`、`settings.ts`、预设目录与 8 个 locale。
- 预设目录：WorkBuddy Chat Completions、FastAIToken、`gpt-6.2-sol`、88API 等内容取上游；fork `hidden?`、原下标编号与白名单过滤保持。
- CI：接受上游 `desktop_app.rs` 一行；`ci.yml` 保持 fork 独立 WSL2/nextest/裁剪语义，`release.yml` 保持 fork 裁剪与 `macos-15-intel`。
- fork 文档：按既定口径更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4（新增 4.23 节）与 README fork 差别清单（新增第 18 节）。

### 删除

- 上游本轮无文件删除；fork 已删除的 updater 与 `stream_check` 可达链路不得被重放带回。

### 明确不建

- 不纳入 `v4.0.50` 后 2 个未发布提交。
- 不创建 PR；Build/Verify 不执行 push 或打 tag。
- 不改变 fork 功能形态，不做同步之外的功能开发。
- 不修改主目录未跟踪的 `scripts/clean-target.sh`。

# 非目标

- 不将上游 2 个未发布提交纳入同步区间。
- 不恢复上游已删除的 OAuth/直连额度链路，不恢复 fork 已移除的应用内 updater 与 `stream_check`。
- 不扩展 fork 功能范围（不新增模型徽章/快捷切换对 agy 的支持，不扩充预设白名单）。
- 不在本轮处理与本同步无关的 fork 新需求。

# 验收示例

- A1: 同步基线与重放完整：候选分支与 `v4.0.50^{}` 的 merge-base 为 `b0950d3d7`；245 个同步前 fork 提交按原顺序重放，判空丢弃逐个登记，主题序列一致，patch-id 差异逐条归因。
- A2: fork 魔改保留：`IS_FORK_BUILD`/`forkBuild`、白名单/过滤器、DevPanel、connectivity 前后端与两个命令注册、模型徽章/快捷切换、`websiteUrl2` 全链路、`VisibleSidebarPanels`、托盘左键四分支与源码护栏、跨应用导入、右键完整菜单、默认顶部插入均存在且回归检查通过。
- A3: 上游 v4.0.49–v4.0.50 能力落地：agy Gemini 4 思考等级/34 预设/`/effort`/深链接模型表/系统网关提醒、WorkBuddy 73 预设与进程名/首启检测、New API Gemini 模型列表、DSH 压缩用量、Claude 分叉会话、Claude 桌面版 CLI 回退、WebDAV 重试、OpenCode 回滚、工具检测重试均在上游实现位置落地。
- A4: 功能交集处理正确：本轮已确认无直接重复；若 rebase 出现未覆盖的直接重叠，未取得用户决定前不得替换；同文件相邻项按上游结构加 fork 语义合并。
- A5: 更新器域保持 fork 现状：不复活 updater 插件/依赖/能力/自动下载 UI；保留简化 `UpdateContext`、`lib/updater.ts` 恒 up-to-date、`check_app_update_available` 白名单桩与关于页 tunecc Releases 跳转。
- A6: `stream_check` 保持不可达：命令/模块声明/DAO 读取/调用链零命中；仅保留既有 schema 表与孤儿文件；不接入 fork 逐模型测试链。
- A7: 本地化正确：8 个 locale 的上游 +5/−2 增删改落地，fork 专属叶键不丢且保持原键序与空对象；`forkOnlyLocaleKeys.ts` 按 v4.0.50 重新生成；所有 locale 按对象作用域查重 dup=0；`de/ko/ru/tr` 与上游 tag 逐字节一致；locale 相关检查通过。
- A8: 数据库与设置：上游本轮无 schema 升级（保持 `SCHEMA_VERSION=31`）；fork `website_url_2` 的 SELECT、解码、UPDATE/INSERT 守卫与测试保留；`visible_sidebar_panels`、`visible_apps` 等持久化字段不变。
- A9: 托盘与窗口：fork `set_show_menu_on_left_click(false)`、`panel_visible` 与四分支保持；`tray_left_click_never_opens_the_menu` 通过；上游本轮托盘/窗口相关改动不覆盖 fork 契约。
- A10: 预设与模型能力：WorkBuddy 73 条 Chat Completions 预设、FastAIToken、`gpt-6.2-sol`、88API 迁移落地；fork 原下标编号→hidden→白名单过滤顺序、`hidden?` 字段与模型徽章/快捷切换判据保持；agy 新增预设不进入 fork 徽章/快捷切换。
- A11: agy 集成完整：直连 Gemini 4 思考等级（xhigh 仅 genai Hydrogen/Neon）、路由/聚合 `/effort` 切档、34 预设模型表、深链接模型表与预览、系统级 admin gateway 提醒落地；不恢复 OAuth/直连额度链路。
- A12: 其他上游修复完整：应用页检测重试与「未检测到/重试」、ZCode/WorkBuddy 首启检测与改名进程、New API Gemini 模型列表、Claude Code 分叉会话目录、DSH 压缩用量、Claude 桌面版 CLI 回退、OpenCode 保存回滚、WebDAV 重试、Gemini/Antigravity 请求地址尾斜杠均落地并有上游测试覆盖。
- A13: CI 与物料：接受上游 `desktop_app.rs` 一行；`ci.yml`/`release.yml` 保持 fork 裁剪与 `macos-15-intel`；`Cargo.toml` 保持 tunecc repository、`codegen-units=1`、无 updater；依赖与锁文件一致；四处版本均为 `4.0.50-1`。
- A14: 全量检查通过：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`、`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked --all-targets`；重负载检查串行执行，vitest 限 2 forks、Rust 测试限 4 threads。
- A15: 落地保真：最终态提交后运行 `scripts/fidelity-v450.py`（`v4.0.50`/`v4.0.49`/`pre-sync-v450`/`HEAD` 四 ref，原始文本行多重集差集）；上游侧缺失扣除 pre-sync 既有分歧后逐行归因，fork 侧缺失逐行归因，无非预期残余。
- A16: 更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4（新增 4.23 节）与 README fork 差别清单（第 18 节），使文档与本轮终态一致。
- A17: Build/Verify 不推送、不打 tag；接受结果并归档后执行 `git push --force-with-lease origin main` 并创建、推送 annotated tag `v4.0.50-1`，不创建 PR、不使用 `--force`；交付后核对 main/tag 远端状态。
