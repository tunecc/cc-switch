<div align="center">

# CC Switch (Fork)

### 基于 [farion1231/cc-switch](https://github.com/farion1231/cc-switch) 的个人 fork

[![Version](https://img.shields.io/github/v/release/tunecc/cc-switch?color=blue&label=version)](https://github.com/tunecc/cc-switch/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%20x64%20%7C%20macOS%20arm64-lightgrey.svg)](https://github.com/tunecc/cc-switch/releases)
[![Built with Tauri](https://img.shields.io/badge/built%20with-Tauri%202-orange.svg)](https://tauri.app/)

本仓库是上游 [CC Switch](https://github.com/farion1231/cc-switch) 的 fork，仅记录**与上游的差别**。
完整功能介绍、使用文档请参考上游 [README](https://github.com/farion1231/cc-switch#readme)。

</div>

---

## 与上游的差别

### 1. 构建标识与开发预览

- 引入编译期常量 `IS_FORK_BUILD`（vite define 注入），所有 fork 专属行为通过它门控，上游构建不受影响。
- 应用标题与 `productName` 为 `CC Switch`（与上游一致），fork 仅通过版本号后缀与 `IS_FORK_BUILD` 行为区分；macOS 窗口标题在 `IS_FORK_BUILD && isTauri()` 双守卫下设置。
- 新增 `dev:fork` 脚本：通过 `CCS_DEV_PANEL=1` + `CC_SWITCH_TEST_HOME=~/.cc-switch-fork-dev` 隔离出一个独立的开发预览环境，**不干扰本机正在使用的正式版 CC Switch**。
- DevPanel 开发面板与 Fork 角标仅在 `dev:fork` 模式下显示（`DEV_PANEL_ENABLED`），正式 build 恒为关闭。

### 2. 添加供应商：左键直达自定义，右键选预设

所有应用一致（页头按钮、列表为空时的按钮都按鼠标键分流；托盘菜单的「添加供应商」等同左键）：

| 操作                              | 结果                                                                        |
| --------------------------------- | --------------------------------------------------------------------------- |
| 左键单击                          | 跳过预设选择页，直接进入自定义供应商表单（等同在选择页点了一下「自定义配置」） |
| 右键单击                          | 与上游一致：停在预设选择页，列出该应用的全部上游预设；不弹出系统右键菜单     |
| 表单里的「更换」/「返回选择预设」 | 回到同一份完整的预设选择页                                                  |

- 预设列表与上游完全一致：fork 原先的预设白名单（`forkOfficialAllowlist` / `forkPresetFilter`，只留官方与本机推理预设）已删除，第三方预设全部恢复可选；预设 id 仍按上游原始数组的下标编号，`hidden` 预设照旧不显示。
- 按钮带悬停提示「左键：自定义供应商 · 右键：选择预设」（仅 en / zh，其余语种回退英文）；新手引导第「添加供应商」一步的说明同步改写（8 个语种）。

### 3. Claude 表单调整

- 「上游格式 / apiFormat」选择器从折叠的高级面板移到请求地址输入框旁边，同一行展示。
- 删除 apiFormat 的长篇说明文字（老玩家已知用法）。
- 1M 支持新增表头一键全选勾选（tri-state：全选 / 部分选中 / 未选）。
- Claude Desktop 表单新增「完整 URL」开关（随上游 v4.0.45 #8713）：模型映射卡可避免版本段被重复拼接；切回直连或更换预设时复位，官方 / 托管登录不显示。fork 没有 competing 实现，按上游接纳。

### 4. 模型搜索

从上游主线移植 `SearchableModelPicker`，替换原有的 `ModelDropdown`：

- Claude 表单、Copilot 模型选择、模型输入组件统一改用可搜索的选择器。

### 5. 主页模型展示与快速切换

- 供应商卡片显示当前使用的模型徽标。
- 卡片上一键「拉取模型 → 搜索选择 → 应用到所有角色字段」的快速切换弹窗；Claude 可在此流程内一键追加 1M 标记。
- 新增纯函数模块 `providerModelUtils`（覆盖 Claude / Codex / Gemini / GrokBuild 四类应用的模型读写语义；单测与被测文件同目录）。
- Grok Build 按它自己的配置格式读写：徽章显示 `[models] default` 所指 `[model."<别名>"]` 表里的真实模型，应用模型时把 `default` 指向该模型的表（没有这样的表就以当前表为模板新建一张，其他表保留）；Grok 官方登录卡不提供快捷切换。实现在 fork 专属模块 `grokBuildModelConfig`。
- 模型拉取随上游 v4.0.44 #10026 过滤非对话模型（图片 / 视频 / 向量 / 重排）；快捷切换与连通性测试共用同一后端接口，fork 不增加绕过参数。

### 6. 侧边栏面板显隐设置

设置页新增五个开关，可分别隐藏主页右侧入口：

- Skills（技能）
- MCP servers
- Sessions（会话历史）
- Prompts（提示词管理）
- 批量检测（顶栏批量连通性测试入口；关闭时若检测正在进行则停止。只作用于顶栏按钮，供应商卡片上的单个测试入口不受影响。未配置或旧数据缺少该字段时默认显示）

采用紧凑 pill toggle 风格，状态由后端 `AppSettings.visibleSidebarPanels` 持久化。

### 7. 关闭应用内自动更新

- 移除 `tauri-plugin-updater` 依赖及全部自动更新链路。
- 「检查更新」按钮改为直接打开 GitHub Releases 页，由用户手动下载新版。
- 数据库版本过新的恢复界面去掉下载进度条，统一引导到发布页。

### 8. 打包范围

- 仅构建 **Windows x64** 与 **macOS arm64** 两个平台。
- 不做代码签名与 Apple 公证，按未签名分发（macOS 需右键打开绕过 Gatekeeper）。
- CI 不再生成 `latest.json` 与 `.sig` 签名产物。

### 9. 供应商列表右键完整菜单 与 新增插入顶部

- 供应商列表项右键菜单提供「一键置顶」「一键置底」，并合并卡片「更多」菜单中的编辑、复制、删除、连通性测试、用量配置与打开终端等当前可用动作；复用现有 mutation 落库后重写全部 `sortIndex`，并 invalidate `["providers", appId]` 与 `["failoverQueue", appId]`、刷新托盘菜单，不新增后端命令。
- 已在顶部/底部时 `toast.info` 提示且不重复操作；菜单点击外部 / 滚动 / 缩放 / Esc 时自动关闭，删除动作经同一受控菜单回调执行。
- 新增供应商（`useAddProviderMutation`，未显式指定 `sortIndex` 的所有添加路径）默认插入到列表**顶部**（index 0）：现有各项 `sortIndex+1` 让位，新供应商 `sortIndex=0`，同时把所有现有项 `sortIndex` 显式化（解决 `useDragSort` 的 defined-first 排序陷阱，避免新项被排到最前）。
- 空列表新增不触发让位，新供应商落库为首位；复制路径因显式传 `sortIndex` 不受影响。
- 补齐 zh-CN / en / zh-TW / ja 四语言 `quickMove*` 文案（`quickMoveTop` / `quickMoveBottom` / `quickMoveAlreadyTop` / `quickMoveAlreadyBottom`）。

### 10. 供应商连通性测试

供应商列表新增连通性测试能力，直接用供应商配置发起真实请求，验证可用性与延迟：

- 测试弹窗为单一模型表格：打开即加载全部模型（待测试态），支持行勾选 / 表头全选（含半选态）与 5 格统计卡；一轮测完自动勾选失败项。
- 实时拉取模型：通过 `/v1/models` 拉取，采用「搜索添加」多选选择器把模型加入测试表格并自动勾选；拉取结果仅会话内有效，不写回供应商配置。拉取结果随上游 v4.0.44 #10026 过滤图片 / 视频 / 向量 / 重排等非对话模型。
- 勾选即测试范围：逐模型独立并行请求 + 行级流式更新结果。
- 后端直连执行器（reqwest + SSE 流式）：总超时 / 空闲超时控制，度量首字延迟等指标并识别错误类型。
- 探测目标按供应商 API 格式对齐真实转发链路：按 anthropic / openai_chat / openai_responses / gemini_native 分派端点并做协议转换，鉴权头与 adapter 出站请求同源。
- 批量探针徽标：供应商列表批量检测入口在 header 图标组，逐个供应商打徽标显示结果，可随时停止（runId 代次守卫丢弃在途迟到写入）。
- 测试参数与默认测试模型持久化；打开弹窗自动勾选已保存默认模型 → 供应商当前使用模型 → 清单首个。
- 移除上游旧的 stream_check 可达性探测全链路（保留表结构）。
- 与上游自带能力并存：上游 v4.0.25 起 MCP 页另有「检查连通性」，用 MCP initialize 握手（stdio / Streamable HTTP / legacy SSE）检测已启用的 MCP 服务器。它测的是 MCP 服务器、不是 AI 供应商，后端服务、Tauri 命令与文案键段都与本节的逐模型测试互不重叠，两者同时保留。
- zh-CN / en / zh-TW / ja 四语言文案。

### 11. 供应商双官网链接

- 供应商支持第二个官网链接（`websiteUrl2`，SQLite schema v18→v19 幂等迁移，旧 config.json 同步迁移）。
- 统一供应商表单新增第二个链接输入框（zod 同第一链接规则校验）；主页供应商卡片两个链接横排展示，逐链接打开默认浏览器，同值去重。
- 复制供应商、搜索匹配、统一供应商生成 claude/codex/gemini 时第二链接随行透传。

### 12. 其他小幅调整

- Claude 表单高级面板仅在模型映射真正自定义时自动展开；快捷设置产生的统一映射（含 1M 标记剥离后比较）不再触发展开。
- 修复模型快捷切换弹窗内模型列表滚轮无法滚动的问题。
- 兜底模型快捷设置按钮与模型输入框右缘对齐。

### 13. 从其他应用导入供应商

新建或编辑供应商时，可以从其他已启用应用里挑一个已有供应商，把配置预填进当前表单：

- 新建时，来源应用按钮出现在预设供应商区域；编辑时，同一组按钮出现在表单顶部。只列出已启用、至少有一个供应商、且不是当前应用的来源。
- 选中后预填名称、备注、官网链接、API Key、请求地址、默认模型名，以及目标应用支持的上游 API 格式。请求地址原样复制，不自动补 `/v1`。
- 只改当前表单，不直接保存；编辑模式下会覆盖上述已填字段，其余配置（图标、第二个官网链接、模型表等）保持原样。
- 来源与目标覆盖全部 10 个应用。默认模型名只在 Claude / Codex / Gemini 之间迁移。
- zh-CN / en / zh-TW / ja 四语言文案。

### 14. 托盘图标左键切换主窗口

- 托盘图标左键单击切换主窗口显隐：窗口隐藏或最小化时单击即显示、置前并聚焦；窗口可见时再次单击隐藏到托盘，稳定往返。
- 隐藏时平台处理与「关闭到托盘」完全一致：macOS 同步隐藏 Dock 图标、Windows 隐藏任务栏项；显示时还原并聚焦，与「打开主界面」菜单项行为一致。
- 左键不再弹出托盘菜单，每次点击仅触发一次切换；面板已经弹出时，左键先收起面板，再点一次才切换主窗口。
- 右键单击的行为随「设置 → 通用 → 托盘样式」而定：面板（上游 v4.0.16 起的默认样式）下右键弹出/收起托盘面板，展示各应用在用的供应商、额度与用量并支持搜索与切换；原生菜单下右键弹出托盘菜单（打开主界面 / 官网 / 供应商与项目切换 / 轻量模式 / 退出），菜单结构与行为不变。
- 上游 v4.0.17 把 Windows 的托盘左键改成「收起面板并打开主界面」；fork 保留上述左键切换语义，macOS 与 Windows 行为一致。
- 仅 macOS 与 Windows 生效；Linux 系统托盘不产生点击事件，行为保持现状（平台限制）。

### 15. 上游 v4.0.44–v4.0.45 终态与 fork 边界

本轮同步把上游 `v4.0.43..v4.0.45` 的 91 个提交完整落地，fork 的 234 个提交按原顺序重放；以下是与 fork 现状直接相关的终态：

- **ZCode 新应用**：上游 v4.0.44 新增第 18 个受管应用（`~/.zcode/v2/provider_config.json`、MCP、Prompts、会话、用量、深链接、GLM Coding Plan 额度）。fork 在所有穷尽匹配处补齐 AppId/AppType；预设与上游一致，全部可选（见第 2 节）。
- **Antigravity（agy）改造**：上游改为添加账号走 `agy` 终端登录、额度只读 `agy /usage`、桌面登录令牌同步、第三方卡写 Enterprise Gateway 并支持模型列表；fork 不恢复上游已删除的 OAuth / 直连额度链路。agy 仍不进入 fork 的模型徽章与快捷切换。
- **托盘边界**：上游 agy 托盘卡片、Copilot 额度、面板高度等修复落地；fork 的托盘左键切换、`panel_visible` 与四分支契约保持不变。
- **Claude Desktop 完整 URL**：见第 3 节，按上游接纳。
- **模型过滤**：见第 5 / 10 节，快捷切换与连通性测试统一接受上游 #10026 过滤。
- **数据库**：schema v28→v29 增加 `enabled_zcode`；fork 的 `website_url_2` 列、解码、更新守卫与测试继续保留。
- **发布范围**：上游 Linux AppImage 修复不进入 fork；仍只发布 Windows x64 与 macOS arm64 未签名包。macOS 构建使用 `macos-15-intel` runner 交叉编译 `aarch64-apple-darwin`，以避开 GitHub `macos-15` arm64 runner 的容量问题。

### 16. 上游 v4.0.46–v4.0.47 终态与 fork 边界

本轮同步把上游 `v4.0.45..v4.0.47` 的 71 个提交完整落地，fork 的 240 个提交按原顺序重放；以下是与 fork 现状直接相关的终态：

- **Antigravity 路由与模型选项**：agy 接入路由、故障转移和聚合模式，模型行支持显示名、上下文/输出上限、思考等级、图片输入与自定义请求头；agy 仍不进入 fork 的模型徽章/快捷切换。
- **Codex 每模型 Fast/Lite**：按上游替换卡片级 Fast 开关；与 fork 的模型快捷切换和 Claude 1M 控制互不覆盖。
- **云同步加密**：WebDAV/S3 支持本机 AES-256-GCM 加密与密钥不匹配保护；不改变 fork 本地数据库迁移。
- **用量、Skills 与托盘**：热力图原地详情/范围选择、CodeBuddy IDE 用量、Skills 三页签、托盘紧凑额度与应用顺序均按上游落地；fork 托盘左键四分支与 `panel_visible` 保持不变。
- **账号与供应商修复**：授权中心显式收录、OMO 失败回滚、OpenClaw 模型注册、WorkBuddy 图片模型例外按上游；fork 跨应用供应商导入与其并存。
- **CI 与发布**：采纳上游 backend 分层，同时保留 fork 独立 WSL2 job、nextest、restore-only 缓存、`continue-on-error`、裁剪发布范围与 `macos-15-intel`。

### 17. 上游 v4.0.48–v4.0.49 终态与 fork 边界

本轮同步把上游 `v4.0.47..v4.0.49` 的 83 个提交完整落地，fork 的 242 个提交按原顺序重放；以下是与 fork 现状直接相关的终态：

- **Qoder CLI（第 19 个应用）**：国际版与国内版同一应用管理；供应商写入所选版本的 `settings.json`，官方账号卡走授权中心。预设与上游一致，全部可选（见第 2 节）。
- **引导教程与欢迎流程**：`OnboardingTour` 分步教程替换欢迎框，老用户更新后看一次；fork 的侧栏面板显隐不影响教程锚点。
- **托盘列出全部应用**：托盘应用行跟随应用页可见性与顺序，累加式应用子菜单可直接添加；fork 左键切换契约（`set_show_menu_on_left_click(false)`、四分支）叠加保留。
- **Codex 思考开关字段选择器**：fork 的 `thinkingParam` 数据字段补上了上游 UI（thinking / enable_thinking / reasoning_split / 不发送）；fork 预设默认值不变。
- **界面文字默认不可选中**：全局 `user-select: none` + 白名单；fork 的供应商右键菜单是 React 自绘菜单不受影响，连通性详情/快捷切换等可复制面按需加 `.selectable`。
- **全应用配置目录**：`directoryApps` 12→21 项；与 fork 各应用目录解析互不冲突。
- **Antigravity**：ACP 应用内登录、深链接 OpenAI 网关导入、卡片额度列密度变量按上游；`AGY_CLI_DISABLE_AUTO_UPDATE` 只禁 agy CLI 自更新，与 fork 已移除的应用内 updater 无关。
- **代理/终端/WSL/用量修复**：导入后全局代理重载、`~/.codex/sqlite/` 候选、WSL 登录 shell、GPT-6.2 缓存键、空 `finish_reason`、文本附件透传等按上游；`rustls-platform-verifier` 随 updater 传递树继续缺席。
- **CI 与发布**：接受上游 `host_open.rs` 一行与 nextest Windows 专项 override；其余 fork 裁剪（独立 WSL2 job、`macos-15-intel`、无 Linux bundle/签名/latest.json）保持。

### 18. 上游 v4.0.49–v4.0.50 终态与 fork 边界

本轮同步把上游 `v4.0.49..v4.0.50` 的 23 个提交完整落地，fork 的 245 个提交按原顺序重放；以下是与 fork 现状直接相关的终态：

- **Antigravity 思考等级**：直连第三方供应商也支持 Gemini 4 的 low/medium/high，xhigh 仅 genai 协议 Hydrogen/Neon；路由与聚合模式支持命令行 `/effort` 切档。34 个预设自动填好 Gemini 4 模型表，深链接可携带模型表与思考等级。fork 的模型徽章/快捷切换仍不覆盖 agy。
- **Antigravity 系统网关提醒**：系统 `admin_settings.json` 启用网关时显示只读提醒；CC Switch 不修改该文件。
- **WorkBuddy 预设与检测**：新增 73 条 Chat Completions 预设（总计 143 条），并识别 WorkBuddy 5.12.1 改名后的 Windows 进程；已安装但未启动的 ZCode/WorkBuddy 通过 `.app` 包/卸载注册表识别。WorkBuddy 的预设与上游一致，全部可选（见第 2 节）。
- **应用页检测重试**：工具检测失败后自动重试，状态显示「未检测到」并提供「重试」；与 fork 的供应商连通性测试是两条独立链路。
- **模型与预设**：New API 按 Gemini 协议返回的模型列表可解析；中转预设主力 GPT 模型改为 `gpt-6.2-sol`，88API 迁至 `88api.net`。
- **Claude / 会话 / DSH / OpenCode / WebDAV**：Claude 桌面版自带 CLI 插件回退、Claude Code 分叉会话目录恢复、DSH 压缩用量、OpenCode 保存失败回滚、WebDAV 上传重试、Gemini/Antigravity 请求地址尾斜杠可输入均按上游。
- **CI 与发布**：接受上游 backend 快速通道的 `desktop_app.rs` 一行；其余 fork 裁剪（独立 WSL2 job、nextest、`macos-15-intel`、无 Linux bundle/签名/latest.json）保持。本轮无数据库 schema 升级（保持 v31），无新增运行时依赖。

### 19. 上游 v4.0.51–v4.0.52 终态与 fork 边界

本轮同步把上游 `v4.0.51..v4.0.52` 的 27 个提交完整落地，fork 的 253 个提交按原顺序重放；以下是与 fork 现状直接相关的终态：

- **额度时间进度线**：授权中心、展开额度条、供应商卡片额度列（`--w-quota-pace`）与托盘面板显示时间进度对比；fork 卡片的模型徽章、快捷切换、连通性入口与双官网链接保持，托盘面板仍无更新下载按钮。
- **WorkBuddy 国际版 / 国内版**：切换版本时重写 MCP/Skills/提示词并刷新托盘，含 WorkBuddy 5.13 授权目录与 Windows 检测修复。
- **Claude**：Max 20x 显示 Ultra、Max 5x 显示 Max；models.dev 带点号定价行兜底匹配，新增 Claude Mythos 5.2 定价。
- **深链接 `fableModel`**：Claude / Claude Desktop 链接可选 Fable 模型，与 fork 供应商表单的 Fable 档互补。
- **Codex / Copilot / 代理与其他修复**：官方模型可作聚合子代理、Copilot MAI Code、OpenCode Muse、Bedrock、Gemini CLI 个人账号停服说明、Command Code 空余额、Ghostty 会话恢复、Antigravity 技能复制与聚合卡删除死锁等均按上游。
- **本地化**：上游 `quota.pace` 与 fork 专属 `quota.balanceUsedUp` 在同一 `quota` 对象内并存。
- **CI 与发布**：fork 保持 `codegen-units = 1`（不采纳上游 16）、独立 WSL2 job（`continue-on-error`）、nextest 与裁剪发布范围。本轮无数据库 schema 升级，无新增运行时依赖。

### 24. 上游 v4.0.59–v4.0.60 终态与 fork 边界

本轮同步把上游 `v4.0.59..v4.0.60` 的 24 个提交完整落地（含上轮未随 tag 发布的 3 个），fork 的 275 个提交按原顺序重放；目标锁定已发布 tag `v4.0.60^{}`，tag 后没有未发布提交。

- **桌面与安装**：Codex / Claude Desktop / Antigravity 一键重启（含确认与超时结束）、Apps 页折叠安装的待更新数量、工具升级确认弹窗对齐、npm/pnpm 的 Node 版本检查按上游落地。fork 的托盘左键、侧栏显隐与更新器裁剪不变。
- **协议与修复**：Codex TOML 数字分隔符与上下文限制编辑、MCP 超时秒数换算、无工具时去掉 `tool_choice`、大请求压缩、OpenClaw SQLite 实时会话、CSP blob 图片、AGY 网关校验和栈模型、Antigravity 用量轮询停止按上游。
- **预设**：Anthropic API / Gemini API 新预设、APIKEY.FUN 端点迁移、停用的 Gemini 4 Argon 替换；fork 继续只过滤 `hidden`。
- **没有二选一重叠**：24 个上游提交与 54 个共同文件里没有上游新增 fork 已有功能的实现；更新按钮修复与已关闭的更新器并存（保留 fork 裁剪），文档刷新删除的两条不可达前端路径不影响 fork 供应商列表与菜单。
- **fork 行为保持**：模型徽章与快捷切换（Grok Build 原生格式）、Claude 自动审查模型同步、逐模型连通性测试、六个字段的跨应用导入、双官网、供应商右键菜单与置顶置底、左键直达自定义且只应用一次、侧栏显隐和托盘左键切换均保留。
- **裁剪与发布边界**：updater 与 `stream_check` 仍不可达；`createUpdaterArtifacts` 为 `false`，`codegen-units = 1`、tunecc 仓库、fork CI 和未签名发布范围保持。四处版本统一为 `4.0.60-1`；CHANGELOG 同时保留上游 `4.0.60` 与 fork `4.0.60-1` 段落。locale：`en`/`zh` fork-only 各 397 键，8 个文件按对象作用域查重 dup=0。

### 23. 上游 v4.0.58–v4.0.59 终态与 fork 边界

本轮同步把上游 `v4.0.58..v4.0.59` 的 16 个提交完整落地，fork 的 272 个提交按原顺序重放；目标锁定已发布 tag `v4.0.59^{}`，tag 后 `upstream/main` 的 3 个未发布提交不纳入本轮。

- **计价与预设**：DeepSeek 峰谷计价、请求日志长上下文图标、Gemini Helium 定价，以及 GLM-5.4、Step 5、Qwen4 Max、OpenDesign、Vercel Token Pass、GPT-6.3 Astra 和 1M 预设上下文按上游落地。fork 的 Claude `[1M]` 徽章与预设里的 1M 上下文不是同一功能，都保留；预设继续只过滤 `hidden`。
- **协议与修复**：Codex 原生压缩透传上游 compaction、隐藏 DeepSeek Harness 子会话、CodeBuddy 缺少 CLI 的说明、POSIX 工具路径加引号、Linux 终端不再依赖外部 `which`，均按上游。
- **没有二选一重叠**：共同改动的 30 个文件里，峰谷计价与第二官网、侧栏、导入和审查模型并存；上游对应用内更新器的 RPM 6 修复不恢复已关闭的更新器。
- **fork 行为保持**：模型徽章与快捷切换（Grok Build 原生格式）、Claude 自动审查模型同步、逐模型连通性测试、六个字段的跨应用导入、双官网、供应商右键菜单与置顶置底、左键直达自定义且只应用一次、侧栏显隐和托盘左键切换均保留。
- **裁剪与发布边界**：updater 与 `stream_check` 仍不可达；`createUpdaterArtifacts` 为 `false`，`codegen-units = 1`、tunecc 仓库、fork CI 和未签名发布范围保持。四处版本统一为 `4.0.59-1`；CHANGELOG 同时保留上游 `4.0.59` 与 fork `4.0.59-1` 段落。

### 22. 上游 v4.0.55–v4.0.58 终态与 fork 边界

本轮同步把上游 `v4.0.54..v4.0.58` 的 130 个提交完整落地，fork 的 267 个提交按原顺序重放；目标锁定已发布 tag `v4.0.58^{}`，tag 后 `upstream/main` 的 1 个未发布提交 `0b7e5cba5` 不纳入本轮。

- **应用安装与 CLI 副本**：应用页按官方渠道列出安装命令，识别并分别管理每个已安装副本，按实际包管理器升级/卸载；Codex 可回到官方客户端自带 CLI，新增 DeepSeek Harness Desktop 检测，版本探测在受限网络下带 2 秒回退。fork 仍只发布 Windows x64 / macOS arm64 未签名包，不恢复 Linux bundle 与 updater。
- **供应商表单与账号**：保存按钮不再因校验失败直接置灰，改为一次列出全部问题并在可疑配置保存前确认；统一上下文/输出输入、Pi / Oh My Pi 供应商 key 改名、授权中心服务隐藏与排序、安装渠道文案按上游落地。fork 的跨应用导入、双官网链接、Claude 1M 与模型快捷切换、连通性测试接线继续叠加。
- **模型、定价与用量**：新增 modelinfo.dev 定价源与模型目录切换、额度节奏显示开关和更清晰的 pace 徽标、每请求 reasoning effort、Codex Fast / 长上下文定价标记；ModelGo / OpenKodo 预设、Kimi K3.1 Pro、LongCat-2.5 与 Qwen / StepFun 等定价按上游。fork 的模型徽章与快捷切换（含 Grok Build 原生格式）保持。
- **协议与客户端修复**：Codex / Grok Build 路由与聚合支持 Gemini Native 上游，Chat / Anthropic / Responses 转换、Codex prompt cache、严格 Chat 上游工具结果顺序、Copilot `/model` 校验、Gemini 非字符串工具枚举、Antigravity Skills 复制与统一登录、Sessions 导出与若干安装/设置修复均按上游。
- **预设与冲突处理**：上游新增 ModelGo 预设后，fork 的旧「全部预设可见」测试目录快照需排除该新增项；这是测试适配，不是产品取舍。本轮未发现与 fork 功能发生用户可见的直接二选一重叠，全部并存落地。
- **fork 行为保持**：模型徽章与快捷切换（Grok Build 原生 `[models] default`）、Claude 自动审查模型同步、逐模型供应商连通性测试与批量探针、跨应用导入、双官网、供应商右键菜单/置顶置底/顶部插入、添加供应商左键直达自定义/右键打开完整预设、侧栏显隐和托盘左键切换均保留。
- **裁剪与发布边界**：updater 与 `stream_check` 仍不可达；`createUpdaterArtifacts` 为 `false`，`codegen-units = 1`、tunecc 仓库、fork CI 和未签名发布范围保持。四处版本统一为 `4.0.58-1`；CHANGELOG 同时保留上游 `4.0.55`–`4.0.58` 与 fork `4.0.58-1` 段落。
- **locale**：8 个 locale 对象作用域重复键均为 0，键序通过；`en`/`zh` fork-only 各 401 键，`ja`/`zh-TW` 各 399 键，按 `v4.0.58` 的 `en.json` 差集复算。上游删除 `quota.balanceUsedUp` 后该无引用 fork 键不再保留；上游删除但 fork 仍在使用的 `providerForm.requiredFields` 已补回并登记。

### 21. 上游 v4.0.53–v4.0.54 终态与 fork 边界

本轮同步把上游 `v4.0.53..v4.0.54` 的 16 个提交完整落地，fork 的 265 个提交按原顺序重放；目标锁定已发布 tag `v4.0.54^{}`，tag 后 `upstream/main` 的 2 个未发布提交不纳入本轮。

- **Antigravity 官方卡与额度**：第三方网关卡遮住官方卡时补回 `agy-official` 本机登录卡；额度查询更快并按成功/失败与手动刷新区分缓存，网关卡刷新时解释需切回官方卡，托盘刷新同步 React Query 缓存。
- **Sessions 与 Skills**：从侧栏进入或启动恢复 Sessions 默认显示全部应用；只有应用页的“查看会话”按应用过滤。同一仓库存在同名 Skill 时显示仓库内相对路径。
- **Codex**：按 JWT `exp` 判断登录过期，不能读取时回退原有规则；过期账号只复用同账号、同版本缓存模型列表，不刷新过期 token；兼容 Codex 0.177，并保留有效登录账号的模型目录。
- **代理与运行时修复**：DeepSeek plaintext reasoning、GPT-6.3 Astra prompt cache、Claude 完整 endpoint 后缀清理、只扫描直接 `input[]` 的 nested-tools 发现均按上游落地；SQLite/FTS5/Codex replay cache 空闲回收与 Windows Tern 管理的 OMP 排除按上游落地。
- **fork 行为保持**：模型徽章与快捷切换（Grok Build 原生 `[models] default`）、Claude 自动审查模型同步、逐模型供应商连通性测试与批量探针、跨应用导入、双官网、供应商右键菜单/置顶置底/顶部插入、添加供应商左键直达自定义/右键打开完整预设、侧栏显隐和托盘左键切换均保留。MCP 自身连通性检测是上游独立能力，与供应商逐模型探测不同。
- **裁剪与发布边界**：updater 与 `stream_check` 仍不可达；`createUpdaterArtifacts` 为 `false`，`codegen-units = 1`、tunecc 仓库、fork CI 和未签名发布范围保持。四处版本统一为 `4.0.54-1`；CHANGELOG 同时保留上游 `4.0.54` 与 fork `4.0.54-1`、`4.0.53-2` 历史。
- **locale**：8 个 locale 对象作用域重复键均为 0，键序通过；`en`/`zh` fork-only 各 401 键，`ja`/`zh-TW` 各 399 键，按 `v4.0.54` 的 `en.json` 差集复算。

### 20. 上游 v4.0.52–v4.0.53 终态与 fork 边界

本轮同步把上游 `v4.0.52..v4.0.53` 的 44 个提交完整落地，fork 的 256 个提交按原顺序重放；以下是与 fork 现状直接相关的终态：

- **官方账号独立卡片**：授权中心的每个官方账号在 Claude Code、Codex、Grok Build、Antigravity、Copilot CLI、WorkBuddy、CodeBuddy 下各成一张卡；账号不在本机的卡在列表与托盘中隐藏而不删除；已绑定的官方卡不能从列表或编辑表单删除、改绑；选择官方预设跳转授权中心。fork 的右键菜单继续复用上游 `ProviderMenuItems`，置顶/置底与顶部插入保持。
- **上游流式覆盖**：`ProviderMeta.upstream_stream_mode`（`stream` / `nonStream`）只改发往上游的请求形态，返回时还原客户端要的形态；Claude Code、Claude Desktop、Codex、Grok Build 的供应商表单可选。fork 的 `stream_check` 仍不可达，`streamCheck.*` 文案键继续缺席。
- **Grok Build / Codex**：官方卡编辑页的 `config.toml` 编辑器（按语法校验）、Chat/Anthropic 上游合成 Responses SSE 时补 `sequence_number` 与错误码；Codex 保留用户自选的 `model_provider` id、跟踪 0.177、系统托管的 `node_repl` / `computer-use` 不进 MCP 同步。fork 快捷切换原先对 grokbuild 读写顶层 `model`，与上游 `[models] default` 的结构不符，点「应用」必失败；已由 `fix-grokbuild-quick-switch` 改为按 Grok Build 原生格式读写，见第 5 节。
- **MCP 与会话**：导入前发现未托管的本地 MCP（`McpDiscoveryImportDialog`）、OpenCode v2 读写 `mcp.servers`；大纲「只看章节」、首屏各应用计数显示加载态。
- **列表、表单与无障碍**：全屏面板遮挡时屏蔽隐藏列表的 Cmd/Ctrl+F 与 Escape；`IconButton` / `SelectTrigger` 读屏名称契约。fork 的跨应用导入入口通过 `ProviderPresetSelector` 的 `extraActions` 叠加在上游 `presetSelector` 常量之上，新建表单与官方账号新增步骤都可见。
- **应用与安装包**：`.cc-switch` 目录 0700；Scoop 用 `scoop update` 升级；应用更名 CodeBuddy CLI（「CodeBuddy IDE」用量来源名不变）；`bundle.publisher` / `homepage` / `copyright` / `category` / `shortDescription` / `longDescription` 随上游取值，`createUpdaterArtifacts` 保持 `false`，无 updater 插件。
- **预设与定价**：WorkBuddy 新增 AICodeMirror 与 AWS Bedrock（API Key）预设；GPT-6.3 Astra、Codex Fast、超 272K 长上下文计价等按上游。
- **本地化**：8 个 locale 以 `v4.0.53` 为基线各 +36 / −1 叶键、6 处取值改写；`codex.followCodexLoginDescription` 删除后零引用；`forkOnlyLocaleKeys.ts` 按 v4.0.53 的 en.json 重算仍为 400 个（ja / zh-TW 399 个），8 个文件按对象作用域查重 dup=0，`de/ko/ru/tr` 与上游逐字节一致。
- **CI 与发布**：fork 保持 `codegen-units = 1`（不采纳上游 16）、独立 WSL2 job（`continue-on-error`）、nextest 与裁剪发布范围；`ci.yml` 随上游在 `wsl` 与 `macos_full` 登记 `src-tauri/src/config.rs`。本轮无数据库 schema 升级（保持 31），无新增运行时依赖。

---

## 版本号

采用 `4.0.60-1` 形式（合法 semver，且 Windows MSI 的第 4 位版本号为 1），与上游版本号明确区分。

## 与上游同步

fork 始终保持可干净 rebase 到上游 `main`。同步流程、冲突处理约定与 fork 专属文件白名单见：

👉 [docs/HOW_TO_REBASE_UPSTREAM.md](docs/HOW_TO_REBASE_UPSTREAM.md)
