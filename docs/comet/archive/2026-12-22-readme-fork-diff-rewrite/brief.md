# 目标

把 `README.md` 重写为**只记录 fork 与上游差异**的稳定文档：按主题分组、以用户可见行为为主；移除逐轮同步长段落（当前第 15–24 节）；同步历史只保留在 `docs/HOW_TO_REBASE_UPSTREAM.md` §4.x 与 `CHANGELOG.md`，并固化「同步记录不进 README」的维护规则。

# 范围

## 目录结构

### 修改

- `README.md`：重写差异章节为主题分组（供应商管理 / 模型与检测 / 界面与托盘 / 构建发布与边界 / 其他小调整），保留 fork 定位、安装/上游链接、版本号与同步入口；删除第 15–24 节逐轮「终态与 fork 边界」记录；补充一行维护规则说明。
- `docs/HOW_TO_REBASE_UPSTREAM.md`：新增文档维护约定——同步轮次只记录在本文 §4.x 与 `CHANGELOG.md`，README 不再追加轮次章节。

### 新建

- 无。

### 明确不建

- 不新建 `FORK.md` 或对照表章节（用户已选择「主题分组」，不含额外对照表）。

# 必须保留的差异（rewrite 不得丢失）

- 构建标识与开发预览：`IS_FORK_BUILD`、`dev:fork`、DevPanel/Fork 角标仅开发模式。
- 添加供应商：左键直达自定义、右键选择预设；预设只过滤 `hidden`。
- Claude 表单：apiFormat 移到地址行、删除长说明、1M 三态全选、完整 URL 开关。
- 可搜索模型选择器（`SearchableModelPicker`）。
- 模型徽章与快捷切换：Claude/Codex/Gemini/Grok Build；Grok Build 原生 `[models] default` 语义；agy 与 Grok 官方登录卡例外；随上游过滤非对话模型。
- 侧边栏五个面板显隐（Skills / MCP / Sessions / Prompts / 批量检测），`visibleSidebarPanels` 持久化。
- 关闭应用内自动更新：无 `tauri-plugin-updater`，检查更新跳转 GitHub Releases，恢复界面无下载进度。
- 打包与发布：仅 Windows x64 + macOS arm64、未签名、无 `latest.json`/`.sig`；`createUpdaterArtifacts: false`；`codegen-units = 1`；tunecc 仓库；CI 采用 `macos-15-intel` 并保留 fork 裁剪（独立 WSL2 job、nextest 等）；自动重跑零步骤取消的 job。
- 供应商右键完整菜单（置顶/置底）+ 新增默认插入顶部。
- 供应商逐模型连通性测试（含批量探针、模型拉取、真实转发链路）；`stream_check` 移除且不可达；与上游 MCP 连通性检查并存。
- 双官网链接（`websiteUrl2`，schema 迁移）。
- 跨应用导入供应商（只预填当前表单，不直接保存）。
- 托盘左键切换主窗口；右键面板/原生菜单按设置；Windows 与上游 v4.0.17 行为不同。
- 其他小调整：高级面板自动展开条件、快捷切换滚动修复、兜底按钮对齐。
- 长期边界：Linux bundle / updater / 签名不进 fork；上游新增应用与功能随同步落地，但 agy 不进入模型徽章与快捷切换。

# 非目标

- 不修改 `README_ZH.md` / `README_DE.md` / `README_KO.md` / `README_TR.md`（上游文件）。
- 不修改代码、测试、CI、发布配置或 `CHANGELOG.md` 历史内容。
- 不做功能取舍、不新增功能、不更新上游版本。
- Build/Verify 不执行 push、tag、merge 或工作区清理。

# 约束

- 中文；Markdown；相对链接必须指向真实存在的文件。
- 版本声明与四处版本文件一致（当前 `4.0.60-1`）。
- 不保留逐轮同步记录；实现细节（模块名/函数名/机制）除必要标识外移除。
- 不写易漂移的数字或断言（如“10 个应用”），除非已从当前代码/配置核实。
- 维护规则需同时体现在 README 同步段（一句）与 HOW_TO 的维护约定中。

# Open questions

无。已确认决定：

- Q1：同步轮次全部移出 README，历史只留在 HOW_TO §4.x 与 CHANGELOG。
- Q2：差异按主题分组。
- Q3：以用户可见行为为主，保留少量必要实现标识。
- Q4：写入「同步记录不进 README」维护规则。

# 验收示例

- A1：`README.md` 不再包含逐轮同步记录（无「上游 v4.0.x–v4.0.y 终态 / 本轮同步」段落，无 15–24 编号章节），只保留差异、fork 定位、版本号与同步入口。
- A2：差异按主题分组，条目以用户可见行为为主；编号连续无倒序、无重复。
- A3：现有 1–14 节仍有效的 fork 差异逐项保留（构建标识/DevPanel、左键自定义右键预设、Claude 表单、可搜索模型、模型徽章与快捷切换含 Grok Build、侧栏显隐、关闭自动更新、打包范围、右键菜单与顶部插入、连通性测试、双官网、跨应用导入、托盘左键、其他小调整）。
- A4：第 15–24 节中的长期边界仍可见（updater/`stream_check` 不可达、`createUpdaterArtifacts: false`、`codegen-units = 1`、tunecc 仓库、CI/发布裁剪、`macos-15-intel`、agy 例外、版本 `4.0.60-1`），归入相应主题，不丢失。
- A5：`docs/HOW_TO_REBASE_UPSTREAM.md` 新增维护约定（同步轮次只记录在 HOW_TO §4.x 与 CHANGELOG），README 同步段与该约定一致。
- A6：文档检查通过：相对链接目标存在、`git diff --check` 无空白错误、README 版本与四处版本文件一致；保留的差异断言与当前源码/测试一致（抽查取证）。
