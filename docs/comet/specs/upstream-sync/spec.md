# 完整目标规格：upstream-sync（v4.0.50 轮）

> 本文件描述 `sync-upstream-v450` 完成后的 upstream-sync 完整状态。上一轮完整状态保存在 `docs/comet/archive/2026-12-07-sync-upstream-v448/`。

## 概述

fork `tunecc/cc-switch` 保持可干净 rebase 到上游已发布版本之上的同步状态。本轮将 main 从 `v4.0.49` 推进到 `v4.0.50`，peeled 基线为 `b0950d3d7aec1bdc25b23ec89fb401349e533609`，fork 版本从 `4.0.49-1` 更新为 `4.0.50-1`。

同步前 `v4.0.49..main` 的 245 个 fork 提交按原顺序重放，不 cherry-pick、不 merge；上游 23 个提交、109 个文件（+4,828/−737）的变更全部落地，但 fork 已明确关闭的 updater、stream_check、Linux release 裁剪域不恢复。同步后保留 fork 全部自有功能与用户可见行为。

## Git 与重放终态

- 候选分支的 merge-base 与 `v4.0.50^{}` 精确等于 `b0950d3d7`。
- `v4.0.50..候选分支` 只包含重放后的 fork 作者提交、本轮同步/文档/归档提交与 Comet 正式产物。
- 安全参照 `pre-sync-v450` 指向同步前 `ab5bd2195`，仅本地保存，不推送。
- 245 个同步前提交的主题序列与 pre-sync 一致；无判空丢弃；patch-id 差异逐条归因（冲突停车叠加、locale 联合解析、overlay 被上游现行文本取代、版本流转）。
- 只锁已发布 tag，不纳入 `v4.0.50` 后 `upstream/main` 的 2 个提交；取证 fetch 不使用 prune。

## 上游能力与修复终态

以下能力保持上游实现位置、数据模型与 UI 入口，不额外复制一套 fork 版本：

1. **Antigravity 思考等级**：直连第三方供应商可为 Gemini 4 Argon/Carbon/Hydrogen/Neon 选择 low/medium/high；xhigh 仅在 genai 协议下对 Hydrogen/Neon 可用，max 不可用；中转模型按模型 ID 识别。DeepSeek/Claude/GPT 等其他模型直连仍不生效，路由或聚合模式可用。
2. **Antigravity 路由/聚合 `/effort`**：模型选有两档以上思考等级时，Antigravity 命令行 `/effort` 可直接切换；桌面版沿用「Thinking effort」子菜单；升级后旧会话回到默认档位。
3. **Antigravity 预设模型表**：34 个提供 Gemini 4 的预填模型、上下文、输出上限与思考等级；填写模型列表后 Antigravity 只显示列表中的模型，清空则显示上游全部。
4. **Antigravity 深链接模型表**：链接 `gateway.models/defaultModel/modelOptions` 被导入为模型表，Gemini 4 型号自动补全思考等级；确认窗口逐模型展示显示名、上下文、输出上限、思考等级与图片支持；链接生成器提供对应模板。
5. **Antigravity 系统级网关提醒**：系统目录 `admin_settings.json` 启用网关时，Antigravity 页面显示文件位置与处理办法；CC Switch 不修改该文件。
6. **WorkBuddy 预设与检测**：`workbuddyChatPresets.ts` 新增 73 条仅 WorkBuddy 的 OpenAI Chat Completions 预设（总计 143 条），复用 Pi 预设的端点与元数据；识别 WorkBuddy 5.12.1 改名后的 Windows 进程；已安装但未启动的 ZCode/WorkBuddy 通过 macOS `.app` 包或 Windows 卸载注册表识别，Linux 仍依赖配置文件；「WorkBuddy AI」不误判为 WorkBuddy。
7. **应用页工具检测重试**：检测失败后自动重试一次，重新进入页面或切回窗口时重查；状态显示「未检测到」并提供「重试」；不再约 10 分钟内持续显示「未安装」。
8. **模型列表与预设**：New API 中转按 Gemini 协议返回的模型名被正确解析；中转预设主力 GPT 模型改为 `gpt-6.2-sol`；88API 端点迁至 `88api.net`；新增 FastAIToken 预设。
9. **Claude 与会话**：Windows 仅安装 Claude 桌面版时，插件页使用桌面版自带的 Claude Code；Claude Code 分叉/续接会话可从开头快照记录恢复项目目录，不再归入「未知目录」。
10. **DeepSeek Harness 用量**：`/compact` 与自动压缩请求计入用量统计；升级前已扫描会话的压缩用量不回溯补齐。
11. **OpenCode 保存一致性**：live 配置写失败时恢复数据库行（本次新建则删除）；并发更新已改写该行时放弃回滚，保留对方写入。
12. **WebDAV 与请求地址**：上传遇到服务器提前关闭连接时自动重试一次；Gemini CLI / Antigravity 的「请求地址」输入不再剥除尾部 `/`，可直接键入。
13. **既有能力保持**：Qoder、OnboardingTour、托盘全部应用、Codex thinkingParam、全局 user-select 白名单、全应用配置目录、agy ACP/路由/聚合、代理与终端修复等上一轮能力继续有效。

每项由上游新增/更新测试或本轮新增回归覆盖；fork 不把同名功能迁移到另一入口。

## 功能交集终态（无二选一）

- WorkBuddy 73 条预设：走既有 `filterForkPresets("workbuddy", …)`，fork 构建仅显示 Ollama / LM Studio / vLLM；不新增第二套过滤。
- 应用页检测重试 vs fork 连通性测试：安装检测与供应商真实请求测试是两条链路，直接共存。
- New API Gemini 模型列表：后端解析修复，fork 模型搜索/快捷切换复用同一接口，无并行实现。
- Claude 桌面版 CLI 回退 vs fork Claude Desktop 完整 URL：插件页定位与表单模型映射互不影响。
- agy 思考等级/深链接模型表 vs fork 模型徽章/快捷切换与跨应用导入：agy 不进入徽章/快捷切换；深链接与跨应用导入入口不同。
- 预设模型改名/88API 迁移：改端点与模型元数据，fork 白名单按 `name` 匹配不受影响。
- 若 rebase 出现未覆盖的直接重叠，未取得用户决定前不得替换；按保 fork、取上游、混合三种方案由用户选择。

## fork 保留域终态

- **构建标识**：`IS_FORK_BUILD`/`__CCS_FORK_BUILD__`、DevPanel、fork 角标、`dev:fork` 隔离预览。
- **预设白名单**：`forkOfficialAllowlist`（`workbuddy` 仍为 Ollama/LM Studio/vLLM 三条）+ `filterForkPresets`；原数组下标编号 → hidden → 白名单过滤顺序不变。
- **表单与模型**：Claude 表单布局、1M 全选、模型搜索、模型徽章/快捷切换（含 `[1M]`）、grokbuild Key 读取；agy 不进入徽章/快捷切换。
- **主页**：双官网链接全链路（`websiteUrl2`/`website_url_2` 列/DAO 守卫）、跨应用供应商导入、右键完整菜单（置顶/置底/删除）、新增默认顶部插入、批量连通性探针与逐模型连通性测试（前后端命令注册）、侧栏面板显隐（`visibleSidebarPanels`）。
- **托盘**：左键切换主窗口、`set_show_menu_on_left_click(false)`、`panel_visible` 四分支与 `tray_left_click_never_opens_the_menu` 护栏。
- **更新器**：无 updater 插件/依赖/capability/自动下载 UI；简化 `UpdateContext`、`lib/updater.ts` 恒 up-to-date、`check_app_update_available` 白名单桩、关于页 tunecc Releases 跳转。
- **stream_check**：命令/模块/DAO 不可达，仅孤儿文件与既有 schema 表；不接入连通性测试链。
- **CI/发布**：`ci.yml` 独立 `backend-windows-wsl2`（`continue-on-error`）、nextest、restore-only 缓存，backend 快速通道仅接受上游 `desktop_app.rs` 一行；`release.yml` 仅 Windows x64 + macOS arm64（`macos-15-intel` 交叉编译），无 Linux bundle、签名、latest.json；`codegen-units = 1`；Cargo.toml `repository = tunecc`。
- **文档**：`docs/HOW_TO_REBASE_UPSTREAM.md` §4 新增 4.23 轮记录；README 差别清单新增第 18 节。

## locale 终态

- 四主语言以 `v4.0.50` 上游内容为基线，上游本轮新增键（agy 系统网关提醒等）合入；fork 专属键（`connectivityTest`、`connectivityCheck`、`devpanel` 等）插回。
- 根级重复块按对象作用域查重清零。
- `forkOnlyLocaleKeys.ts` 按 v4.0.50 重新生成；fork 专属键集合与 fork 已移除键集合保持准确。
- `de/ko/ru/tr` 与 `v4.0.50` 逐字节一致；8 文件 dup=0。

## 版本与锁文件终态

- `package.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock` 的 cc-switch 版本统一 `4.0.50-1`。
- `Cargo.lock` 仅比上游少 `tauri-plugin-updater` 及其传递树；`pnpm-lock.yaml` 仅少 updater 相关段落。先无锁 `cargo check --all-targets` 剪枝，再 `--locked` 确认。
- CHANGELOG 保留上游 v4.0.50 条目并插回 fork 版本条目。

## 验证与保真终态

- 前端：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`（vitest 限 2 forks）全部通过。
- 后端：`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked --all-targets -- --test-threads=4` 全部通过。
- 保真：`scripts/fidelity-v450.py`（`v4.0.50`/`v4.0.49`/`pre-sync-v450`/`HEAD` 四 ref）差异逐行归因，无非预期残余。
- 交付：Build/Verify 不推送、不打 tag；归档后 `git push --force-with-lease origin main` + annotated tag `v4.0.50-1`。
