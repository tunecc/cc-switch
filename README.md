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

采用 `4.0.58-2` 形式（合法 semver，且 Windows MSI 的第 4 位版本号为 2），与上游版本号明确区分。

## 与上游同步

fork 始终保持可干净 rebase 到上游 `main`。同步流程、冲突处理约定与 fork 专属文件白名单见：

👉 [docs/HOW_TO_REBASE_UPSTREAM.md](docs/HOW_TO_REBASE_UPSTREAM.md)

<tr>
<td width="180"><a href="https://modelflare.dev/sign-up?utm_source=github&utm_campaign=ccswitch"><img src="assets/partners/logos/modelflare-banner.png" alt="Modelflare" width="150"></a></td>
<td>Thanks to Modelflare for sponsoring this project! Modelflare: full-strength, stable, never watered down, with the world's SOTA models at low cost. The site is operated by Havenbyte LLC, a US limited liability company, and supports GPT, Claude, Gemini, Grok, and other leading models over common compatible protocols, plus 40+ image and video models. Formal business partnerships in mainland China are supported.
<b>Cache compensation is a highlight:</b> some of the OpenAI price-first, stable, and premium groups guarantee a daily cache hit rate of 65%, 75%, and 85% respectively. When eligible requests fall short of the target, the platform compensates the difference, which you can see on the usage dashboard after settlement.
<b>Special offer:</b> a single top-up of US$20 unlocks the GPT discount group at a 0.015× price multiplier, and a single top-up of US$50 unlocks the Claude discount group at a 0.03× price multiplier. <a href="https://modelflare.dev/sign-up?utm_source=github&utm_campaign=ccswitch">Sign up via the exclusive link</a> to take part.</td>
</tr>

<tr>
<td width="180"><a href="https://hao.ai/invite/DTBZS3OR"><img src="assets/partners/logos/haoai-banner.png" alt="hao.ai" width="150"></a></td>
<td>Thanks to hao.ai for sponsoring this project! hao.ai is a fast, stable unified LLM API gateway for developers and teams. With one API key and a unified interface, you can access GPT, Claude, xAI Grok, and other leading models, compatible with common protocols and SDKs such as OpenAI and Anthropic. The platform offers model routing, failover, team management, and complete request logs, with model prices as low as 15% of official reference prices, making it simpler, more stable, and cheaper to build AI applications. hao.ai offers CC Switch users a special perk: register via <a href="https://hao.ai/invite/DTBZS3OR">this link</a> to get 5% bonus credit on your first order!</td>
</tr>

<tr>
<td width="180"><a href="https://www.string.ink/register?ref=661AE533A60AF110"><img src="assets/partners/logos/stringai-banner.png" alt="StringAI" width="150"></a></td>
<td>Thanks to StringAI for sponsoring this project! StringAI is a cost-effective, fast, and stable model API platform that offers one-stop access to four capabilities: AI coding, image generation, text-to-speech (TTS), and video generation. It brings together many well-known models from around the world, with a choice of self-hosted, cloud-provider, and official API resources to fit universities, enterprises, individual developers, and startup teams, and a professional team provides onboarding guidance and technical support. StringAI offers CC Switch users a special perk: register via <a href="https://www.string.ink/register?ref=661AE533A60AF110">this link</a> and your first top-up of $3.74 earns an extra $3.74 in bonus credit!</td>
</tr>

<tr>
<td width="180"><a href="https://api.fenno.ai/register?redirect=/purchase?tab=subscription%26group=16&aff=P9MR3D3PLCNL"><img src="assets/partners/logos/fenno-banner.png" alt="Fenno.ai" width="150"></a></td>
<td>Thanks to Fenno.ai for sponsoring this project! Fenno.ai is a stable and efficient API relay service provider, currently focused on Codex relay. It is compatible with the OpenAI and Anthropic protocols and can be flexibly used from Codex, Claude Code, OpenCode, and other mainstream coding tools. It reliably supports enterprise-grade workloads of hundreds of billions of tokens per day, with corporate (B2B) settlement and invoicing for both domestic and overseas entities. Fenno.ai offers an exclusive benefit for CC Switch users: subscribe via <a href="https://api.fenno.ai/register?redirect=/purchase?tab=subscription%26group=16&aff=P9MR3D3PLCNL">this link</a> to the $1.99 Trial Plan worth $50 in credits (valid for 7 days), and earn up to 20% in referral rewards — invite more, earn more!</td>
</tr>

<tr>
<td width="180"><a href="https://modelgo.ai/?utm_source=cc-switch&utm_medium=sponsorship&utm_content=readme&campaign_id=cc-switch&ad_group_id=readme"><img src="assets/partners/logos/modelgo-banner.svg" alt="ModelGo" width="150"></a></td>
<td>Thanks to ModelGo for sponsoring this project! ModelGo is a one-stop AI model aggregation platform. A single API key gives you access to Claude, GPT, Gemini, DeepSeek, and other popular models, as well as image, speech, and video models. It is compatible with the OpenAI and Anthropic protocols and plugs seamlessly into tools such as Claude Code, Codex, and Cursor. The platform offers 99.99% service availability and 24/7 technical support. Every call's cost is itemized, with a visual dashboard plus budget and spending-limit management. 🎁 Register via <a href="https://modelgo.ai/?utm_source=cc-switch&utm_medium=sponsorship&utm_content=readme&campaign_id=cc-switch&ad_group_id=readme">this link</a> to get 50% off the latest DeepSeek V4.1 Flash (1214 release), plus a bonus of up to $25 on your first top-up!</td>
</tr>

<tr>
<td width="180"><a href="https://www.openmodel.ai?ref=cc-switch"><img src="assets/partners/logos/openmodel-banner.jpg" alt="OpenModel" width="150"></a></td>
<td>Thanks to OpenModel for sponsoring this project! OpenModel offers client-specific discounts of up to 90% for Codex and 60% for Claude Code across supported models, helping developers cut API costs without changing how they work. Just connect your OpenModel API key and keep using Codex or Claude Code as usual — supported clients are detected automatically and discounted routes are applied with no extra parameters or manual routing required. You can also configure fallback behavior per API key, choosing whether to continue at standard pricing or stop when a discounted route is temporarily unavailable. CC Switch users can register via <a href="https://www.openmodel.ai?ref=cc-switch">this link</a> and use promo code <strong>"cc-switch"</strong> to get 10% off their first top-up.</td>
</tr>

<tr>
<td width="180"><a href="https://grooroute.pro/sign-up?aff=qqm9"><img src="assets/partners/logos/grooroute-banner.jpg" alt="GrooRoute Pro" width="150"></a></td>
<td>Thanks to GrooRoute Pro for sponsoring this project! GrooRoute Pro is a reliable, smooth AI API relay platform with access to OpenAI, Claude, DeepSeek, and other mainstream models. Deployed on overseas servers, it lets you choose your own pricing-multiplier tier and offers both pay-as-you-go billing and subscription plans, so you can use it however suits you best — with stable routes and fast responses that make calling all kinds of AI capabilities easier. Exclusive benefit for CC Switch users: register via <a href="https://grooroute.pro/sign-up?aff=qqm9">this link</a> to get ¥5 in free trial credit!</td>
</tr>

<tr>
<td width="180"><a href="https://buytoken.work/sign-up?aff=cc-switch"><img src="assets/partners/logos/buytoken-banner.png" alt="BuyToken" width="150"></a></td>
<td>Thanks to BuyToken for sponsoring this project! BuyToken offers relay services for Claude Code, Codex, DeepSeek, and more, with enterprise-grade concurrency and fast invoicing — built to be a stable, long-running service. BuyToken also offers CC Switch users a special deal: register via <a href="https://buytoken.work/sign-up?aff=cc-switch">this link</a> to get ¥3 in trial credit, plus 10% off your first top-up!</td>
</tr>

<tr>
<td width="180"><a href="https://agentmarket.fluxapay.xyz/marketplace/tokenplans"><img src="assets/partners/logos/fluxa-banner.png" alt="FluxA TokenPlan" width="150"></a></td>
<td>Thanks to FluxA &amp; Baidu AI Cloud for sponsoring this project! FluxA and Baidu AI Cloud jointly launched AgenticPlan, which gives AI agents the ability to buy, manage and use models, APIs and tools on their own. It includes Baidu Qianfan TokenPlan at up to 40% off, with access to flagship models such as DeepSeek V4, GLM 5.2 and Kimi, plus bonus FluxA AgentMarket API credits that unlock 13,000+ paid APIs for search, data scraping, social media, finance, crypto, image generation, video and more.<br>With the user's authorization, an AI agent can also pay with the official Visa card to procure resources on its own, manage API keys, monitor usage and plan renewals — taking agents from "completing tasks autonomously" to genuinely "planning their own budget and completing tasks". Buy via <a href="https://agentmarket.fluxapay.xyz/marketplace/tokenplans">this link</a>!</td>
</tr>

<tr>
<td width="180"><a href="https://links.sudocode.chat/cc-switch-web"><img src="assets/partners/logos/sudocode-banner.png" alt="SudoCode" width="150"></a></td>
<td>Thanks to SudoCode for sponsoring this project! SudoCode gives Claude Code and Codex one shared API endpoint, so a single key works with both tools. Its console breaks down the token usage and cost of every request by model, so you always know where your spend goes. SudoCode offers CC Switch users a special perk: sign up via <a href="https://links.sudocode.chat/cc-switch-web">this link</a> to get CNY ¥10, and team plans start at 10% off. Join QQ group 1030742788 for more offers and to swap tips with other users!</td>
</tr>

<tr>
<td width="180"><a href="https://aigocode.net/invite/CC-SWITCH"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/partners/logos/aigocode-dark.png"><img src="assets/partners/logos/aigocode-light.png" alt="AIGoCode" width="150"></picture></a></td>
<td>Thanks to AIGoCode for sponsoring this project! AIGoCode is a subscription-based AI coding platform, not just pay-per-token. One account, one monthly plan for Claude Code, Codex and Gemini, with direct connection on the mainland and fast responses. Subscribe via <a href="https://aigocode.net/invite/CC-SWITCH">this link</a> to get an extra 10% credits!</td>
</tr>

<tr>
<td width="180"><a href="https://teamorouter.com/?utm_source=cc_switch&utm_medium=referral&utm_campaign=ai_directory"><img src="assets/partners/logos/TeamoRouter-banner.png" alt="TeamoRouter" width="150"></a></td>
<td>Thanks to TeamoRouter for sponsoring this project! TeamoRouter is an enterprise-grade Agentic LLM gateway built for developers, AI teams, and businesses. Without requiring any subscriptions, it lets you access Claude Code, Codex, Gemini CLI, OpenAI Codex, and other popular AI agents through a single unified API, while offering API pricing at discounts of up to 90%.
Unlike typical API relay services, TeamoRouter aggregates hundreds of official model providers and trusted infrastructure partners, including OpenAI, Anthropic, Vertex, Azure, and AWS bedrock. Every provider is verified for 100% Agent protocol compatibility, cache performance, and request traceability, ensuring stable quality instead of reverse-engineered or diluted endpoints. The platform delivers near-official TTFT, 99.6% SLA, enterprise-scale throughput up to 5,000 QPM, and industry-leading cache hit rates that dramatically reduce token costs for long-running agent workflows.
TeamoRouter also offers enterprise features including centralized billing, team management, BYOK, smart routing, usage analytics, dynamic provider optimization, and dedicated support. For an even simpler experience, Teamo Desktop lets you use Claude Code, Codex, Gemini CLI, and other popular AI agents with one-click setup—no API key management or manual gateway configuration required. Register via <a href="https://teamorouter.com/?utm_source=cc_switch&utm_medium=referral&utm_campaign=ai_directory">this link</a> as a new user to receive 10% off your first top-up.</td>
</tr>

<tr>
<td width="180"><a href="https://aicoding.inc/i/CCSWITCH"><img src="assets/partners/logos/aicoding.jpg" alt="AICoding" width="150"></a></td>
<td>Thanks to AICoding for sponsoring this project! AICoding — Global AI Model API Relay Service at Unbeatable Prices! Claude Code at 19% of original price, GPT at just 1%! Trusted by hundreds of enterprises for cost-effective AI services. Supports Claude Code, GPT, Gemini and major domestic models, with enterprise-grade high concurrency, fast invoicing, and 24/7 dedicated technical support. CC Switch users who register via <a href="https://aicoding.inc/i/CCSWITCH">this link</a> get 10% off their first top-up!</td>
</tr>

<tr>
<td width="180"><a href="https://subrouter.ai/register?aff=l3ri"><img src="assets/partners/logos/subrouter-banner.png" alt="SubRouter" width="150"></a></td>
<td>Thanks to SubRouter for sponsoring this project! SubRouter is a marketplace and smart routing platform for AI service operators. Merchants can launch operating sites, publish packages, manage users, models, and pricing, while users discover services and access reliable AI models through one unified API. Register via <a href="https://subrouter.ai/register?aff=l3ri">this link</a>!</td>
</tr>

<tr>
<td width="180"><a href="https://runapi.site/register?aff=iOKB"><img src="assets/partners/logos/runapi.jpg" alt="RunAPI" width="150"></a></td>
<td>Thanks to RunAPI for sponsoring this project! RunAPI is a high-performance and reliable AI model API gateway — one API key gives you access to 150+ mainstream models including OpenAI, Claude, Gemini, DeepSeek, and Grok, with prices as low as 10% of the official rate and excellent stability. It works seamlessly with Claude Code, OpenClaw, and other tools. Exclusive benefit for CC Switch users: register via <a href="https://runapi.site/register?aff=iOKB">this link</a> and enjoy a 10% discount on your first top-up!</td>
</tr>

<tr>
<td width="180"><a href="https://open.ospreyai.cn"><img src="assets/partners/logos/ospreyai-banner.png" alt="OspreyAI" width="150"></a></td>
<td>Thanks to OspreyAI for sponsoring this project! ACS OspreyAI is a one-stop multi-model API platform for developers and businesses. A single API key gives you access to leading Chinese and international models, including Claude, Gemini, GPT, GLM, Kimi, Qwen, DeepSeek, and Tencent Hunyuan. The platform is compatible with OpenAI, Anthropic, and other mainstream API protocols, and works with popular AI tools such as Claude Code, Codex, OpenCode, Pi, and Hermes. International models cost 20–40% less than official prices, and Chinese models 30–50% less. Unified top-ups, unified billing, usage tracking, and flexible model switching make it a fit for AI app development, content production, and automated workflows. Create an account via <a href="https://open.ospreyai.cn">this link</a> to get a discount and quickly connect to leading models from China and abroad.</td>
</tr>

<tr>
<td width="180"><a href="https://www.shengsuanyun.com/?from=CH_4HHXMRYF"><img src="assets/partners/logos/shengsuanyun.png" alt="Shengsuanyun" width="150"></a></td>
<td>Thanks to Shengsuanyun for sponsoring this project! Shengsuanyun is a super factory serving AI Native Teams — an industrial-grade AI task parallel execution platform. Its model marketplace aggregates Claude, ChatGPT, Gemini, and other domestic and international LLM and multimedia model capabilities with direct supply. Absolutely no reverse engineering or dilution — platform-wide model SLA availability reaches 99.7%, with <a href="https://watch.shengsuanyun.com/status/shengsuanyun">monitoring dashboards</a> showing green across the board. It also offers enterprise-grade custom gateways for fine-grained team cost and permission management, smart routing, security protection, and BYOK (Bring Your Own Key) hosting. The platform charges on a pay-per-use and tokens plan (coming soon) basis, with invoicing available. Register via <a href="https://www.shengsuanyun.com/?from=CH_4HHXMRYF">this link</a> as a new user to receive ¥10 in credits plus a 10% bonus on your first top-up.</td>
</tr>

<tr>
<td width="180"><a href="https://88api.net/sign-up?aff=HSGY"><img src="assets/partners/logos/88api-banner-en.jpg" alt="88API" width="150"></a></td>
<td>Thanks to 88API Token Aggregation Platform for sponsoring this project! 88API is a one-stop multi-model API platform operated by a Hong Kong company, built mainly for developers, creators and AI application users. A unified interface gives access to text, image, speech and video models, covering common workflows such as AI coding, smart translation, content creation, voice-over, image generation and video generation. You can add it as a provider and switch to it right inside CC Switch. 88API supports major international payment methods, can issue invoices, and provides enterprise-grade stable service. Register via <a href="https://88api.net/sign-up?aff=HSGY">this link</a> to receive exclusive bonus credits!</td>
</tr>

<tr>
<td width="180"><a href="https://apikey.fan/register?aff=CCSwitch"><img src="assets/partners/logos/apikey_banner.png" alt="APIKEY.FUN" width="150"></a></td>
<td>Thanks to APIKEY.FUN for sponsoring this project! APIKEY.FUN is a professional enterprise-grade AI relay platform dedicated to providing stable, efficient, and low-cost AI model API access for enterprises and individual developers. The platform supports popular mainstream models such as Claude, OpenAI, and Gemini, with prices as low as 7% of official rates. Register through this project's <a href="https://apikey.fan/register?aff=CCSwitch">exclusive link</a> to enjoy an exclusive offer of up to <strong>permanent 5% off top-ups</strong>.</td>
</tr>

<tr>
<td width="180"><a href="https://9527code.fun/register?channel=ccs"><img src="assets/partners/logos/9527-banner.png" alt="9527CODE" width="150"></a></td>
<td>Thanks to 9527CODE for sponsoring this project! 9527 CODE is an enterprise-grade, full-capability AI relay platform focused on stability and service quality, providing fast, stable, and high-quality relay services for Claude Code, Codex, and other mainstream AI models. It places greater emphasis on long-term stability, route quality, and sustained availability, offering enterprises and heavy AI users a stable and efficient one-stop model access solution. With one year of continuous operation, 99.9% service stability, and 7×24 human technical support. Register through this project's <a href="https://9527code.fun/register?channel=ccs">exclusive link</a>; new users can contact customer service to receive trial credit, and referral cashback is unlimited!</td>
</tr>

<tr>
<td width="180"><a href="https://ppio.com/activity/ccswitch"><img src="assets/partners/logos/ppio-banner.png" alt="PPIO" width="150"></a></td>
<td>Thanks to PPIO for sponsoring this project! PPIO is a leading independent Agentic Cloud provider in China, co-founded in 2018 by PPTV founder Yao Xin and former PPTV chief architect Wang Wenyu. A single API key gives you access to every flagship open-source model, including DeepSeek-V4-Flash, Kimi-K3, GLM-5.2, and MiniMax-M3; the enterprise Token Plan is available at up to 40% off and supports 200 seats, and the Fusion blended model matches Fable5 at one-tenth of the price. Register via <a href="https://ppio.com/activity/ccswitch">this link</a> and complete identity verification to receive a ¥10 credit voucher — invite friends to top up and earn up to 15% cashback on their spend.</td>
</tr>

<tr>
<td width="180"><a href="https://www.newapi.ai/"><img src="assets/partners/logos/newapi-banner.png" alt="new-api" width="150"></a></td>
<td>Thanks to the open-source AI infrastructure project <a href="https://www.newapi.ai/">new-api</a> for its strong support of this project! new-api is an open-source AI infrastructure project from QuantumNous and one of the leading unified LLM access-and-distribution projects by activity and adoption, focused on helping developers, teams, and enterprises build manageable, scalable AI service platforms at lower cost. As a fellow project rooted in the open-source ecosystem, new-api hopes to sponsor and support the continued growth of more outstanding open-source projects. 🌟 Star new-api to show your support: <a href="https://github.com/QuantumNous/new-api">https://github.com/QuantumNous/new-api</a>. Website: <a href="https://www.newapi.ai/">https://www.newapi.ai/</a>.</td>
</tr>

<tr>
<td width="180"><a href="https://claudecn.ai/register?aff=HEL9"><img src="assets/partners/logos/claudecn.jpg" alt="ClaudeCN" width="150"></a></td>
<td>Thanks to ClaudeCN for sponsoring this project! ClaudeCN is an enterprise-grade AI gateway platform operated by a registered company. It delivers high-availability commercial API access to popular models including Claude, GPT, and DeepSeek, and is built around formal enterprise procurement workflows — corporate bank transfers, signed contracts, and full compliance. Register via <a href="https://claudecn.ai/register?aff=HEL9">this link</a>!</td>
</tr>

<tr>
<td width="180"><a href="https://www.byteplus.com/en/product/modelark?utm_campaign=hw&utm_content=ccswitch&utm_medium=devrel_tool_web&utm_source=OWO&utm_term=ccswitch"><img src="assets/partners/logos/byteplus.png" alt="BytePlus" width="150"></a></td>
<td>Thanks to Dola seed for sponsoring this project! Dola Seed 2.0 is a full‑modal general large model independently developed by ByteDance for the global market. Built on a unified multimodal architecture, it supports joint understanding and generation of text, images, audio, and video. It natively enables agent collaboration, with strong reasoning, long‑task execution, tool integration, and coding capabilities. It is widely applicable to smart cockpits, personal assistants, education, customer support, marketing, retail, and other scenarios. It excels in multimodal perception, end‑to‑end complex task delivery, stable interaction, and data security, and is readily accessible and deployable via the ModelArk platform. Register via <a href="https://www.byteplus.com/en/product/modelark?utm_campaign=hw&utm_content=ccswitch&utm_medium=devrel_tool_web&utm_source=OWO&utm_term=ccswitch">this link</a> to get 500,000 tokens of free inference quota per model.<a href="https://www.volcengine.com/activity/ai618?utm_campaign=hw&utm_content=hw&utm_medium=devrel_tool_web&utm_source=OWO&utm_term=ccswitch"> >>中国大陆地区的开发者请点击这里</a></td>
</tr>

<tr>
<td width="180"><a href="https://cloud.siliconflow.cn/i/YflgU2Ve"><img src="assets/partners/logos/silicon_en.jpg" alt="SiliconFlow" width="150"></a></td>
<td>Thanks to SiliconFlow for sponsoring this project! SiliconFlow is a high-performance AI infrastructure and model API platform, providing fast and reliable access to language, speech, image, and video models in one place. With pay-as-you-go billing, broad multimodal model support, high-speed inference, and enterprise-grade stability, SiliconFlow helps developers and teams build and scale AI applications more efficiently. Register via <a href="https://cloud.siliconflow.cn/i/YflgU2Ve">this link</a> and complete real-name verification to receive ¥16 in bonus credit, usable across models on the platform. SiliconFlow is also now compatible with OpenClaw, allowing users to connect a SiliconFlow API key and call major AI models for free.</td>
</tr>

<tr>
<td width="180"><a href="https://a6api.vip/register?aff=AqNr"><img src="assets/partners/logos/a6-banner-en.jpg" alt="A6API" width="150"></a></td>
<td>Thanks to <a href="https://a6api.vip/register?aff=AqNr">A6API</a> for sponsoring this project! A6API is a one-stop AI model API aggregation platform covering Claude, GPT, Gemini, Codex, and other mainstream models. Multiple vendors can list their supply on the platform, so the same model can be quoted competitively by several upstream providers. Smart routing automatically picks the more stable, lower-priced route available and fails over automatically, helping you reduce failed requests, cut costs, and improve stability. Whether you are an individual developer, an AI product team, or a studio, you can integrate quickly through a unified interface — compatible with all formats, with low migration cost. New users who register via <a href="https://a6api.vip/register?aff=AqNr">this link</a> receive free trial credits: try it first, then use it at a low price.</td>
</tr>

<tr>
<td width="180"><a href="https://www.compshare.cn/coding-plan?ytag=GPU_YY_YX_git_cc-switch"><img src="assets/partners/logos/ucloud.png" alt="Compshare" width="150"></a></td>
<td>Thanks to Compshare for sponsoring this project! Compshare is UCloud's AI cloud platform, providing stable and comprehensive domestic and international model APIs with just one key. Featuring cost-effective monthly and per-use domestic-model Coding Plan packages, alongside stable officially-relayed overseas models. Supports Claude Code, Codex, and API access. Enterprise-grade high concurrency, 24/7 technical support, and self-service invoicing. Users who register via <a href="https://www.compshare.cn/coding-plan?ytag=GPU_YY_YX_git_cc-switch">this link</a> will receive a free 5 CNY platform trial credit!</td>
</tr>

<tr>
<td width="180"><a href="https://sssaicodeapi.com/register?ref=DCP0SM"><img src="assets/partners/logos/sssaicode.png" alt="SSSAiCode" width="150"></a></td>
<td>Thanks to SSSAiCode for sponsoring this project! SSSAiCode is a stable and reliable API relay service, dedicated to providing stable, reliable, and affordable Claude and Codex model services, with same-day fast invoicing. SSSAiCode offers a special deal for CC Switch users: register via <a href="https://sssaicodeapi.com/register?ref=DCP0SM">this link</a> to enjoy $10 extra credit on every top-up!</td>
</tr>

<tr>
<td width="180"><a href="https://soleapi.com/r/ccswitch"><img src="assets/partners/logos/soleapi-banner.png" alt="SoleAPI" width="150"></a></td>
<td>Thanks to SoleAPI for supporting this project! SoleAPI is an AI model gateway for developers and enterprises: one API key gives you access to 30+ leading models including Claude, GPT and Gemini. It is natively compatible with the OpenAI and Anthropic protocols, so Claude Code, Codex, Cursor and your existing SDKs work by simply changing the Base URL. Requests are routed in real time by latency and upstream health, with millisecond-level automatic failover to backup channels, 99.99% service availability and 24/7 technical support. Every call lands on a single bill with per-request token and cost breakdowns you can inspect at any time. Sign up through this project's <a href="https://soleapi.com/r/ccswitch">referral link</a> to receive free trial credits, and earn ongoing cashback by inviting friends who top up!</td>
</tr>

<tr>
<td width="180"><a href="https://www.micuapi.ai/register?aff=aOYQ"><img src="assets/partners/logos/mikubanner.svg" alt="Micu" width="150"></a></td>
<td>Thanks to Micu API for sponsoring this project! Micu API is a global LLM relay service provider dedicated to delivering the best cost-performance ratio with high stability. Backed by a registered enterprise for core assurance, eliminating any risk of service discontinuation, with fast official invoicing support! We champion "zero cost to try": top up from as low as ¥1 with no minimum, and get fee-free refunds anytime! Micu API offers an exclusive deal for CC Switch users: register via <a href="https://www.micuapi.ai/register?aff=aOYQ">this link</a> and enter promo code "ccswitch" when topping up to enjoy a <strong>10% discount</strong>!</td>
</tr>

<tr>
<td width="180"><a href="https://cubence.com/signup?code=CCSWITCH&source=ccs"><img src="assets/partners/logos/cubence.png" alt="Cubence" width="150"></a></td>
<td>Thanks to Cubence for sponsoring this project! Cubence is a reliable and efficient API relay service provider, offering relay services for Claude Code, Codex, Gemini, and more with flexible billing options including pay-as-you-go and monthly plans. Cubence provides special discounts for CC Switch users: register using <a href="https://cubence.com/signup?code=CCSWITCH&source=ccs">this link</a> and enter the "CCSWITCH" promo code during recharge to get 10% off every top-up!</td>
</tr>

<tr>
<td width="180"><a href="https://crazyrouter.com/register?aff=OZcm&ref=cc-switch"><img src="assets/partners/logos/crazyrouter.png" alt="Crazyrouter" width="150"></a></td>
<td>Thanks to Crazyrouter for sponsoring this project! Crazyrouter is a high-performance AI API aggregation platform — one API key for 300+ models including Claude Code, Codex, Gemini CLI, and more. All models at 55% of official pricing with auto-failover, smart routing, and unlimited concurrency. Crazyrouter offers an exclusive deal for CC Switch users: register via <a href="https://crazyrouter.com/register?aff=OZcm&ref=cc-switch">this link</a> and contact customer support to claim <strong>$2 free credit</strong>, plus enter promo code `CCSWITCH` on your first top-up for an extra <strong>30% bonus credit</strong>! </td>
</tr>

</table>

</details>

## Why CC Switch?

AI coding tools like Claude Code, Codex, and Gemini CLI each have their own configuration format. Switching API providers means hand-editing JSON, TOML, YAML, or `.env` files, and MCP, Skills, and prompts have to be maintained separately in every tool.

**CC Switch** brings all of this into a single desktop app: pick a preset, enter your key, and switch in one click. Switching replaces only the connection details — endpoint, key, and model — so plugins, hooks, MCP, and comments you added yourself stay as they are.

- **One App, Nineteen Tools** — Claude Code, Claude Desktop, Codex, Gemini CLI, Grok Build, OpenCode, OpenClaw, Hermes, Pi, MiniMax Code, Kimi Code, DeepSeek Harness, Antigravity, Oh My Pi, GitHub Copilot CLI, WorkBuddy, CodeBuddy CLI, ZCode, and Qoder CLI
- **No More Manual Editing** — 90+ provider presets including AWS Bedrock, NVIDIA NIM, and community relays
- **Direct, Routing, or Aggregation — Your Choice** — Direct connects the tool straight to the provider; Routing forwards requests through your machine, converting API formats and failing over automatically, so you can use GPT in Claude Code and Claude in Codex; Aggregation puts models from several providers into one model list in Claude Code, Claude Desktop, Codex, or Antigravity, and each request goes to the provider of the model you pick
- **Centralized MCP, Skills & Prompts** — Add MCP servers and Skills once, then choose which tools to sync them to; prompts are maintained separately for each tool
- **Sessions You Can Read** — Turns each tool's session logs into a reading view: what each turn did, which files changed, and which step failed, all at a glance
- **Usage & Quotas at a Glance** — Track token usage and spending even without local routing; remaining subscription quota and account balances show right on provider cards and in the tray
- **Cross-Platform** — Native desktop app for Windows, macOS, and Linux, built with Tauri 2

## Screenshots

<table>
<tr>
<td align="center" width="50%"><img src="assets/release-notes/v4.0.0/main-en.png" alt="Main interface: sidebar, Direct / Routing / Aggregation tabs, and provider cards" width="400"><br>Main Interface</td>
<td align="center" width="50%"><img src="assets/release-notes/v4.0.0/apps-en.png" alt="Apps page: versions, installation, and upgrades for every AI coding tool in one place" width="400"><br>Apps Page</td>
</tr>
<tr>
<td align="center"><img src="assets/release-notes/v4.0.0/agg-en.png" alt="Aggregation mode: one default provider plus several added providers" width="400"><br>Aggregation Mode</td>
<td align="center"><img src="assets/release-notes/v4.0.0/agg-codex-en.png" alt="Codex's model picker listing models from several providers" width="400"><br>Aggregated Model List in Codex</td>
</tr>
<tr>
<td align="center"><img src="assets/release-notes/v4.0.0/session-en.png" alt="Session reading view: step summaries, tool call details, and conversation outline" width="400"><br>Session Reading View</td>
<td align="center"><img src="assets/release-notes/v4.0.0/usage-en.png" alt="Usage: heatmap and request logs" width="400"><br>Usage</td>
</tr>
</table>

## Download & Installation

### System Requirements

- **Windows**: Windows 10 and above
- **macOS**: macOS 12 (Monterey) and above
- **Linux**: x86_64 or ARM64 with glibc 2.35+ and WebKitGTK 4.1 — e.g. Ubuntu 22.04+, Debian 12+, and recent Fedora releases; RHEL / Rocky / Alma 8–9 are not supported yet

### Windows Users

Download the latest `CC-Switch-v{version}-Windows.msi` installer or `CC-Switch-v{version}-Windows-Portable.zip` portable version from the [Releases](../../releases) page. On Windows on ARM, download `CC-Switch-v{version}-Windows-arm64.msi` or `CC-Switch-v{version}-Windows-arm64-Portable.zip`.

### macOS Users

**Method 1: Install via Homebrew (Recommended)**

```bash
brew install --cask cc-switch
```

Update:

```bash
brew upgrade --cask cc-switch
```

**Method 2: Manual Download**

Download `CC-Switch-v{version}-macOS.dmg` (recommended) or `.zip` from the [Releases](../../releases) page. It's a Universal build that runs natively on both Apple Silicon and Intel Macs.

> **Note**: CC Switch for macOS is code-signed and notarized by Apple. You can install and open it directly.

### Arch Linux Users

**Install via paru (Recommended)**

```bash
paru -S cc-switch-bin
```

### Linux Users

Download the latest Linux build from the [Releases](../../releases) page:

- `CC-Switch-v{version}-Linux-x86_64.deb` / `-Linux-arm64.deb` (Debian/Ubuntu)
- `CC-Switch-v{version}-Linux-x86_64.rpm` / `-Linux-arm64.rpm` (Fedora and other RPM distros that ship WebKitGTK 4.1)
- `CC-Switch-v{version}-Linux-x86_64.AppImage` / `-Linux-arm64.AppImage` (any distro meeting the requirements above)

> **Flatpak**: Not included in official releases. You can build it yourself from the `.deb` — see [`flatpak/README.md`](flatpak/README.md) for instructions.

## Quick Start

### Basic Usage

1. **Add Provider**: Select the tool you want to manage in the sidebar, then click "+" (Add Provider) in the top-right corner of the page → Choose a preset or create a custom configuration
2. **Switch Provider**:
   - Main UI: Select provider → Click "Enable" (coexist-mode tools use "Add" / "Remove" instead, and Pi and Oh My Pi use "Enable" / "Remove"; they can hold several providers at once — the table below shows which tools are coexist-mode)
   - System Tray: One row per tool (switch-mode tools show "name · mode · provider · quota", coexist-mode tools show how many providers are added); click a provider name in its submenu to switch to it, or, for a coexist-mode tool, to add it (removing stays in the main window)
3. **Takes Effect**: Claude Code needs no restart; for Codex, Gemini CLI, and Grok Build, restart your terminal or the CLI tool; for Antigravity, a newly started `agy` picks it up right away, while the desktop app needs a restart; for Claude Desktop, restart the app itself (see FAQ)
4. **Back to Official Login**: Switch to the built-in official provider in the list (e.g. "Claude Official"), restart the tool, then follow its login/OAuth flow
5. **Routing & Aggregation (optional)**: The Claude Code, Claude Desktop, Codex, Gemini CLI, Grok Build, and Antigravity pages have "Direct" / "Routing" tabs at the top, and Claude Code, Claude Desktop, Codex, and Antigravity also have "Aggregation". Clicking a tab only changes what you're looking at and doesn't touch your configuration; to actually switch, click "Start routing" or "Switch to Aggregation" on the page, and click "Back to direct" to return. Use Routing to use OpenAI- or Gemini-format providers in Claude Code, or Claude in Codex; use Aggregation to mix models from several providers in one model list
6. **Manage Tools**: The "Apps" page in the sidebar shows each AI coding tool's version, install location, and source in one place; you can install, upgrade, or upgrade all, and choose which tools appear in the sidebar

### MCP, Prompts, Skills, Projects & Sessions

- **MCP**: Click "MCP" in the sidebar → Add servers via templates or custom config (or "Import Existing") → Toggle sync for each tool
- **Prompts**: Click "Prompts" in the sidebar → Create prompts with the Markdown editor → Enable one to write it to that tool's prompt file
- **Skills**: Click "Skills" in the sidebar → "Discover Skills" → Search skills.sh or browse GitHub repos → One-click install to supported tools
- **Projects**: First turn on "Show project switcher" in "Settings → General", then on the Claude Code, Claude Desktop, or Codex page, open the project switcher at the top → "New project" to save the current configuration; later, pick it from the switcher to switch the whole setup at once
- **Sessions**: Click "Sessions" in the sidebar → Browse and search conversation history, open the reading view, or restore each tool's sessions
- **Accounts**: Click "Accounts" in the sidebar to manage sign-ins for Claude, GitHub Copilot, ChatGPT, xAI (Grok), Kimi Code, DeepSeek Harness, Antigravity, WorkBuddy, CodeBuddy, and Qoder accounts, and use your subscriptions as providers. Kimi Code supports multiple official accounts, each with separate credentials and a native provider; the first login uses Kimi's native default credential slot. Manage sign-in, reauthentication and sign-out here. Official Kimi OAuth nodes still present in the native configuration are protected on the provider page; saved profiles can be deleted after their native nodes are removed.

> **Note**: On first launch, CC Switch automatically imports your existing Claude Code, Codex, Gemini CLI, Grok Build, and Antigravity configuration as a provider named `default` and adds an official provider for each of these tools and Claude Desktop, so nothing you had configured is lost.

For detailed guides on every feature, check out the **[User Manual](docs/user-manual/en/README.md)**, covering provider management, MCP/Prompts/Skills, local routing & failover, and more.

## Features

[Full Changelog](CHANGELOG.md) | [v4.0 Release Notes](docs/release-notes/v4.0.4-en.md)

### Supported Features by Tool

| Tool | Providers | Local Routing | Aggregation | Tray | MCP | Skills | Prompts | Sessions | Usage Stats |
| --- | --- | :---: | :---: | :---: | :---: | :---: | --- | :---: | :---: |
| Claude Code | Switch | ✓ | ✓ | Switch | ✓ | ✓ | CLAUDE.md | ✓ | ✓ |
| Claude Desktop | Switch | ✓ | ✓ | Switch | – | – | – | – | Routing only |
| Codex | Switch | ✓ | ✓ | Switch | ✓ | ✓ | AGENTS.md | ✓ | ✓ |
| Gemini CLI | Switch | ✓ | – | Switch | ✓ | ✓ | GEMINI.md | ✓ | ✓ |
| Grok Build | Switch | ✓ | – | Switch | ✓ | ✓ | AGENTS.md | ✓ | ✓ |
| OpenCode | Coexist | – | – | Add | ✓ | ✓ | AGENTS.md | ✓ | ✓ |
| OpenClaw | Coexist | – | – | Add | – | – | Workspace editor | ✓ | – |
| Hermes | Coexist | – | – | Add | ✓ | ✓ | SOUL.md, Memory | ✓ | – |
| Pi | Coexist | – | – | Add | ✓ | ✓ | AGENTS.md, SYSTEM.md, prompt templates | ✓ | ✓ |
| MiniMax Code | Coexist | – | – | Add | ✓ | ✓ | AGENTS.md | ✓ | ✓ |
| Kimi Code | Coexist | – | – | Add | ✓ | ✓ | AGENTS.md | ✓ | ✓ |
| DeepSeek Harness | Coexist | – | – | Add | ✓ | ✓ | AGENTS.md | ✓ | ✓ |
| Antigravity | Switch | ✓ | ✓ | Switch | ✓ | ✓ | AGENTS.md | ✓ | ✓ |
| Oh My Pi | Coexist | – | – | Add | ✓ | ✓ | AGENTS.md | ✓ | ✓ |
| GitHub Copilot CLI | Coexist / Open terminal | – | – | Add | ✓ | ✓ | copilot-instructions.md | ✓ | ✓ |
| WorkBuddy | Coexist | – | – | Add | ✓ | ✓ | MEMORY.md | ✓ | ✓ |
| CodeBuddy CLI | Coexist | – | – | Add | ✓ | ✓ | CODEBUDDY.md | ✓ | ✓ |
| ZCode | Coexist | – | – | Add | ✓ | ✓ | AGENTS.md | ✓ | ✓ |
| Qoder CLI | Coexist | – | – | Add | ✓ | ✓ | AGENTS.md | ✓ | ✓ |

- **Switch**: only one provider is active at a time; **Coexist**: multiple providers are written into the tool's own config at the same time, and you pick one inside the tool. GitHub Copilot CLI's bring-your-own-model (BYOK) cards coexist, while its official login card only opens a terminal: the card doesn't write the tool's config, and the terminal opened from it starts the tool with that card.
- **Local Routing**: CC Switch forwards requests on your machine and converts API formats; see [Local Routing & Failover](#local-routing--failover) below. Claude Desktop also has Direct and Routing modes and goes through the same local routing, but without failover; "Model Mapping" providers (non-Claude models) only work in Routing mode.
- **Aggregation**: Puts models from several providers into one model list and sends each request to the provider of the model you pick; see [Aggregation Mode](#aggregation-mode) below.
- **Tray**: Switch-mode tools switch providers from the tray; coexist-mode tools add providers from the tray, and removing them stays in the main window.
- **Sessions**: Browse and search conversation history, open the reading view, and copy a resume command to continue a conversation (resuming OpenClaw, Hermes, DeepSeek Harness, WorkBuddy, and ZCode sessions isn't supported yet). Hermes shows only the 500 most recent sessions.
- **Usage Stats**: Without local routing, usage is collected from each tool's local session logs; requests that go through local routing are counted as well.
- The MCP, Skills, Prompts, and Sessions panels opened from the Claude Desktop page apply to Claude Code.

### Provider Management

- **90+ provider presets** — Pick a preset and enter your key to add a provider, or create a custom configuration. The add panel lets you search by name (including Chinese names) and domain, and a vendor's different plans and regions are merged into one row
- **Key fields only** — Switching replaces only the connection details such as the endpoint, key, and model; plugins, hooks, MCP, settings you added yourself, and comments stay as they are. The editor shows what the config file will look like after switching, and CC Switch automatically backs up each config file before rewriting it for the first time
- **Projects** — Save Claude Code's or Codex's current provider, MCP, Skills, and prompt files as a project (for Claude Desktop, only the provider is saved), then switch the whole setup in one click from the project switcher at the top of the page or from the tray; when you switch to another project, the current state is automatically saved back to the previous project. The project switcher is hidden by default; turn on "Show project switcher" in "Settings → General"
- **Accounts (Beta)** — Sign in to multiple accounts across Claude, GitHub Copilot, ChatGPT, xAI (Grok), Kimi Code, Antigravity, WorkBuddy, CodeBuddy, and Qoder — as well as official sign-in for DeepSeek Harness (single account) — under "Accounts" in the sidebar and use those subscriptions as providers (reverse-proxy subscription cards such as Copilot, Codex OAuth, and xAI OAuth in Claude Code / Claude Desktop / Codex require Routing mode). Using a subscription outside the official client may violate the vendor's terms of service; assess the risk yourself
- **Third-party providers for Claude Desktop** — Connect directly to Anthropic-compatible endpoints; for non-Claude models, choose "Model Mapping" to map tiers like Sonnet, Opus, and Haiku to the provider's actual models through local routing
- **Universal providers** — One config syncs to Claude Code, Codex, and Gemini CLI
- One-click switching, system tray quick switching (switch-mode tools switch providers, coexist-mode tools add them), drag-and-drop sorting, import/export

### Local Routing & Failover

- **API format conversion** — Local routing converts requests between Anthropic Messages, OpenAI Chat Completions, OpenAI Responses, and Gemini Native: Claude Code and Claude Desktop can use OpenAI- or Gemini-format providers, and Codex and Grok Build can use Chat Completions, Anthropic Messages, or Gemini Native providers
- **Per-tool toggle** — Claude Code, Claude Desktop, Codex, Gemini CLI, Grok Build, and Antigravity can each enter Routing mode separately: click "Start routing" on the "Routing" tab at the top of the page. In Routing mode, switching providers takes effect immediately for subsequent requests (Codex, Gemini CLI, and Grok Build may still need a restart if the switch changes the model, and Claude Desktop and the Antigravity desktop app need a restart to see a new model list). When you quit CC Switch, it writes the direct configuration back first and reconnects the next time it starts (except for Claude Desktop, which only reads its config at launch: its routing config stays in place, so keep CC Switch running while you use it)
- **Auto-failover** — Configure a failover queue for each tool (except Claude Desktop); when a request fails, CC Switch automatically moves on to the next provider in the queue, backed by a circuit breaker and provider health monitoring
- **Rectifier** — Automatically fixes certain requests that some upstreams can't handle (e.g. Thinking signatures, or falling back when images aren't supported)
- Official providers (e.g. Claude Official) can't go through local routing (except Codex's OpenAI Official)
- The routing service's status, listen address, and failover settings are all in "Settings → Local routing"
- Guides: [Using GPT in Claude Code](docs/guides/claude-codex-routing-guide-en.md) · [Using Claude in Codex](docs/guides/codex-claude-routing-guide-en.md)

### Aggregation Mode

- **One model list, many providers** — On the Claude Code, Claude Desktop, Codex, or Antigravity page, switch to "Aggregation" and add a few providers; their models all appear in the client's model picker. Each request goes to the provider of the model you pick, with no need to switch in CC Switch
- **Add and remove anytime** — Click "Add" or "Remove" on a provider card, then pick one provider as the default; requests that don't name an aggregated model go to it. Codex's OpenAI Official can only be the default provider; Claude official subscriptions are currently unsupported in Aggregation; Antigravity only accepts providers that use the same protocol as its default provider
- **Notes** — Aggregation doesn't provide failover; Claude Code requires version 2.1.243 or later; Codex, Claude Desktop, and Antigravity need a restart after the aggregated list changes, while Claude Code doesn't. When you switch models within a session, the new model has to rebuild its prompt cache, so the first turn costs a bit more
- Much of Aggregation mode's design draws on [opencodex](https://github.com/lidge-jun/opencodex) — thanks to its author and contributors
- Documentation: [Aggregation mode manual](docs/user-manual/en/4-proxy/4.6-aggregation.md) · [Illustrated guide (Chinese)](docs/guides/aggregation-mode-guide-zh.md)

### MCP, Prompts & Skills

- **Unified MCP panel** — Manage all MCP servers in one place, choose which tools to sync each one to (every tool except Claude Desktop and OpenClaw), import existing configs from each tool, and import via Deep Link
- **Prompts** — A per-tool prompt library with a Markdown editor; enabling a prompt writes it to that tool's prompt file (CLAUDE.md / AGENTS.md / GEMINI.md), and the file's existing content is saved back to the library first, so nothing is lost. Pi can also edit SYSTEM.md, APPEND_SYSTEM.md, and prompt templates
- **Skills** — Search skills.sh, or install in one click from GitHub repos or ZIP files; check for updates and update all in one click; sync to each tool automatically, via symlinks only, or via copies only; you can optionally store them in `~/.agents/skills`
- All three panels support search, and MCP and Skills can also be enabled or disabled all at once per tool; providers, MCP servers, and prompts are edited full-page in the content area, and you're warned before leaving with unsaved changes

### Usage & Cost Tracking

- **Usage dashboard** — Works without local routing: by default it automatically scans each tool's local session logs and tracks requests, tokens, cache hit rate, output speed, and spending by provider and model, with trend charts, a full-year heatmap, and per-request logs
- **Quotas & balances** — Provider cards and the tray show what's left and the reset countdown, e.g. "5h 94% left": official subscription quotas (Claude, ChatGPT, Gemini, SuperGrok), Coding Plan 5-hour / weekly / monthly quotas (Kimi, Zhipu GLM, MiniMax, Volcengine Ark, etc.), and account balances (DeepSeek, OpenRouter, SiliconFlow, etc.); some need to be turned on first via "Configure usage query" on the provider card, and for other providers you can write a custom usage script. ChatGPT subscriptions also show remaining limit resets and the Codex Credits balance
- **Custom pricing** — Set per-model prices, or import them from models.dev

### Session Manager & Workspace

- **Session reading view** — Parses each tool's session logs into structured content: text, thinking, tool calls, tool results, and images are shown separately; each turn of work collapses into a one-line summary (how many steps, how many files changed, how many failures), with failed steps marked in red; a conversation outline sits on the right, with in-session search, Markdown export, and copying a single turn or the whole conversation
- **List & resume** — Group by project or time, search titles, directories, messages, or session IDs, and delete in bulk; copy a resume command to continue a conversation, and on macOS resume in a terminal with one click
- **Workspace editor** (OpenClaw) — Edit agent files (AGENTS.md, SOUL.md, etc.) and daily memory
- **Memory** (Hermes) — Edit Hermes's MEMORY.md and USER.md

### System & Platform

- **Cloud sync** — Sync across devices via WebDAV (Jianguoyun, Nextcloud, Synology NAS, etc.) or S3-compatible storage (AWS S3, Cloudflare R2, Alibaba Cloud OSS, Tencent Cloud COS, etc.); you can also put the CC Switch configuration directory in a cloud drive folder such as Dropbox, OneDrive, or iCloud
- **CLI tool management** — On the "Apps" page in the sidebar, see the current and latest versions of command-line tools like Claude Code and Codex, install, upgrade, or upgrade all in one click, and diagnose duplicate installations; on Windows it can also manage tools inside WSL (see FAQ)
- **Deep Link** (`ccswitch://`) — Import providers, MCP servers, and prompts, or add skill repositories, in one click via a link; create links with the [online generator](https://ccswitch.io/deplink.html); site owners who want an import button can follow the [integration guide](https://github.com/farion1231/cc-switch/blob/main/docs/guides/deeplink-site-integration-guide-en.md)
- **Built-in utilities** — Skip Claude Code's first-run confirmation, hide AI attribution, have the VS Code Claude Code extension follow CC Switch's provider switches, and more
- Dark / Light / System theme, auto-launch, auto-updater, atomic writes, auto-backups (see where every backup lives and how much space it takes in "Settings → Data"), i18n (Simplified Chinese, Traditional Chinese, English, Japanese, Korean, Turkish, Russian, German)

## FAQ

<details>
<summary><strong>Which AI tools does CC Switch support?</strong></summary>

CC Switch supports nineteen tools: **Claude Code**, **Claude Desktop**, **Codex**, **Gemini CLI**, **Grok Build**, **OpenCode**, **OpenClaw**, **Hermes**, **Pi**, **MiniMax Code**, **Kimi Code**, **DeepSeek Harness**, **Antigravity**, **Oh My Pi**, **GitHub Copilot CLI**, **WorkBuddy**, **CodeBuddy CLI**, **ZCode**, **Qoder CLI**. Each tool has dedicated provider presets and configuration management; see [Supported Features by Tool](#supported-features-by-tool) for what each one supports.

</details>

<details>
<summary><strong>Do I need to restart the terminal after switching providers?</strong></summary>

It depends on the tool:

- **Claude Code**: supports hot-switching of provider data — no restart needed.
- **Codex, Gemini CLI, Grok Build**: restart your terminal or the CLI tool for changes to take effect (CC Switch reminds you after switching). In Routing mode, requests go to the new provider immediately, but all three tools may still need a restart if the switch changes the model.
- **Antigravity**: a newly started `agy` picks up the change right away; the Antigravity desktop app only reads its config at launch, so restart it.
- **Aggregation mode**: changes to Claude Code's aggregated models take effect immediately; for Codex, entering or leaving Aggregation and changing the aggregated model list all require a full restart — see the next entry. Claude Desktop and Antigravity also need a restart to see the new model list.
- **Claude Desktop**: fully quit and reopen Claude Desktop; in Routing mode, also keep CC Switch running.
- **Coexist-mode tools** (OpenCode, OpenClaw, Hermes, Pi, and the other tools marked "Coexist" in [Supported Features by Tool](#supported-features-by-tool)): clicking "Add" ("Enable" for Pi and Oh My Pi) writes the provider into the tool's own config alongside the others; you then pick the model you want inside the tool. Kimi Code also provides a "Switch" button to select a provider's model; models still referenced as primary or secondary models cannot be removed. See the [Kimi Code integration guide](docs/kimi-code-integration-zh.md) (Chinese) for configuration and account details.

</details>

<details>
<summary><strong>In Aggregation mode, why don't the aggregated models show up in Codex's /model?</strong></summary>

Codex reads its model list only at startup. After entering or leaving Aggregation mode, adding or removing an aggregated provider, or changing a provider's aggregated models, fully restart Codex to see the new list:

- **Codex CLI**: Closing the terminal and running `codex` again isn't enough. Every `codex` in every terminal shares one background daemon, and it has to be restarted to pick up the new list. When CC Switch detects that Codex is still using the old list, it shows a notice at the top of the Codex page; click "Restart Codex daemon" in the notice. Restarting interrupts any tasks running in the daemon.
- **Codex desktop app**: Quit it completely and reopen it (press ⌘Q on macOS; closing the window isn't enough).
- **Editor extensions**: Reopen the editor window.

Claude Code isn't affected: changes to aggregated models take effect immediately.

</details>

<details>
<summary><strong>Will switching providers change my plugins, hooks, or other settings?</strong></summary>

No. When you switch providers for Claude Code, Codex, Gemini CLI, Grok Build, or Antigravity, CC Switch replaces only the **key fields** in the config file: the endpoint, key, model name, and API protocol (plus the reasoning effort for Codex and the auth method for Gemini CLI), along with a few compatibility options that belong to the provider (such as Claude Code's "Disable Artifact Tool" and the context window). Plugins, hooks, permissions, MCP, environment variables you added yourself, comments, and formatting all stay as they are and apply to every provider.

You can change these shared settings in the tool itself or by editing the config file by hand. You can also edit any provider in CC Switch: the editor shows "what the config file will look like after switching to this provider". When you save, the key fields are stored in that provider, and every other change is written to the config file and applies to every provider.

So the old "Common Config Snippet" is no longer needed, and its buttons have been removed. Settings that were in your snippet before the upgrade were already written into the config file when you switched, so they stay. Before CC Switch rewrites each config file for the first time, it also backs up the original to `~/.cc-switch/backups/live-first-write/`.

</details>

<details>
<summary><strong>I changed the model inside the tool — why does it go back after I switch away and back?</strong></summary>

The model is a key field and belongs to the provider. A model you pick inside the tool (such as with `/model` in Claude Code) stays in effect until the next switch; when you switch, the model in the config file is replaced with the one saved in the target provider, and CC Switch doesn't save the model you picked back to the previous provider. To keep using a model long-term, edit that provider in CC Switch.

Older versions saved the whole config file back to the provider when you switched away. That no longer happens: it froze plugins and other shared settings into one provider, so they were lost when you switched to another one.

</details>

<details>
<summary><strong>Why can't I delete the provider currently in use?</strong></summary>

CC Switch follows a "minimal intrusion" design principle — even if you uninstall the app, your tools will continue to work normally.

So for tools that use one active provider at a time (Claude Code, Claude Desktop, Codex, Gemini CLI, Grok Build, Antigravity), the system always keeps one configuration in use, because deleting all configurations would make the corresponding tool unusable; to delete it, switch to another provider first. Likewise, the default provider in Aggregation mode can't be removed; make another provider the default first. Coexist-mode tools (such as OpenCode, OpenClaw, Hermes, Pi, MiniMax Code, and other coexist-mode tools) aren't subject to this restriction — you can delete any provider directly. If you rarely use a tool, you can hide it from the sidebar on the "Apps" page. To switch back to official login, see the next question.

</details>

<details>
<summary><strong>How do I switch back to official login?</strong></summary>

In CC Switch, the provider lists for Claude Code, Claude Desktop, Codex, Gemini CLI, and Grok Build each include a built-in official provider (**Claude Official**, **Claude Desktop Official**, **OpenAI Official**, **Google Official**, **Grok Official**); if you deleted it, add it back from the presets. After switching to the official provider, follow the tool's own login flow (e.g. `/login` in Claude Code, `codex login` for Codex), and then you can freely switch between the official provider and third-party providers.

For Codex, you can also sign in to multiple ChatGPT accounts inside CC Switch via "Sign in with ChatGPT" and choose an "Account to use" for each **OpenAI Official** card, so switching between multiple Plus, Pro, or Team accounts takes one click; cards set to "Follow Codex login" keep using the Codex CLI's own login.

Note: official subscriptions use the tool's own login and don't go through local routing. Official providers can't be selected in Routing mode (Codex's OpenAI Official cards are the exception); switch back to Direct first.

</details>

<details>
<summary><strong>After I start routing, why does my config file point to 127.0.0.1?</strong></summary>

In Routing mode, the tool's requests first go to CC Switch's local routing (`http://127.0.0.1:15721` by default), and CC Switch then forwards them to the provider you selected. That's why the tool's config file only contains the local address and the placeholder key `PROXY_MANAGED`; for Claude Code, the model name is also written as a fixed alias such as `claude-sonnet-5` (the `/model` menu still shows the real model name). The real provider address, key, and model are all stored in CC Switch. Aggregation mode works the same way.

In the request logs under "Usage" in the sidebar, you can see "requested model → actual model" for each request.

In Routing mode, switching changes the provider that routing uses; the provider you were using before you entered Routing stays the same and is labeled "Direct" on its card. When you click "Back to direct", the config file is written back to this direct provider's configuration. Quitting CC Switch also writes back the direct provider first, and it reconnects the next time CC Switch starts. Claude Desktop is the exception: it only reads its config at launch, so CC Switch leaves its routing config in place when it quits.

</details>

<details>
<summary><strong>Can I use OpenAI-compatible APIs, Gemini, or local models in Claude Code?</strong></summary>

Yes, but you need to use Routing. When editing the provider, set "Upstream Format" under "Advanced Options" to match the provider's API: choose "OpenAI Chat Completions" for services that only offer a Chat Completions endpoint (as many local model servers do), "OpenAI Responses API" for services that offer a Responses endpoint, and "Gemini Native generateContent" for Gemini. Then click "Start routing" on the "Routing" tab of the Claude Code page. Choosing the wrong format or not starting routing usually results in a 404 or 405 error.

Conversely, choosing "Chat Completions", "Anthropic Messages", or "Gemini Native" as the "Upstream Format" in Codex or Grok Build lets you use providers in those formats; this also requires Routing. See [Using GPT in Claude Code](docs/guides/claude-codex-routing-guide-en.md) and [Using Claude in Codex](docs/guides/codex-claude-routing-guide-en.md) for details.

</details>

<details>
<summary><strong>"Connectivity check" passed, so why do requests still fail?</strong></summary>

The "Connectivity check" on a provider card only checks whether the provider address is reachable; it doesn't send a real model request, so it can't verify whether the API key and model name are correct. When requests fail, check the key, model name, and upstream format; for requests that go through Routing, you can also see the exact error in the request logs under "Usage" in the sidebar.

</details>

<details>
<summary><strong>Where is my data stored?</strong></summary>

By default, everything is stored in the `.cc-switch` folder in your home directory (`C:\Users\<user>\.cc-switch` on Windows):

- **Database**: `cc-switch.db` (SQLite — providers, MCP, prompts, Skills, projects, usage records, etc.)
- **Local settings**: `settings.json` (device-level settings such as each tool's config directory, backup policy, and cloud sync connection details)
- **Backups**: `backups/` (backed up automatically every 24 hours by default, keeping the 10 most recent; adjustable in "Settings → Data → Backup & Restore"; "Other Backups" below it lists the location and size of every other backup, which you can clean up by category)
- **Skills**: `skills/` (can be changed to `~/.agents/skills` in Settings), synced to each tool via symlinks by default, falling back to copying if that fails
- **Skill Backups**: `skill-backups/` (created automatically before uninstalling or updating a skill, keeping the 20 most recent)
- **OAuth & account credentials**: `copilot_auth.json`, `codex_oauth_auth.json`, `xai_oauth_auth.json`, `claude_accounts.json`, `agy_accounts.json`, `kimi_accounts.json`, `qoder_accounts.json`, `codebuddy_accounts.json`, `workbuddy_accounts.json`, and `claude-accounts/`
- **Session search index**: `session-index.db` (local full-text search index for Session Manager)
- **Logs**: `logs/cc-switch.log` and `crash.log` — please attach them when reporting an issue
- **Device state**: `live-state.json` (whether each tool is currently in Direct, Routing, or Aggregation mode, and what was last written), `codex-login-stash.json` (the official Codex login moved aside when you switch to a third-party provider, restored when you switch back to an official one)
- **Original config files**: `backups/live-first-write/` (each tool's config file as it was before CC Switch first rewrote it)

After you change "CC Switch Configuration Directory" in "Settings → Data → Location", all of the files above except `settings.json`, the device state, and the original config files are stored in the new directory. CC Switch doesn't move existing files automatically, so copy them over manually first. `settings.json`, the device state, and the original config files belong to this computer only: they always stay in the default directory and are not included in cloud sync.

</details>

<details>
<summary><strong>How do I manage tools inside WSL on Windows?</strong></summary>

CC Switch doesn't detect WSL automatically. In "Settings → App config", change the config directory for the corresponding tool to a path inside WSL, e.g. `\\wsl.localhost\Ubuntu\home\<user>\.claude`; after you save, CC Switch reads and writes the config inside WSL (every tool's config directory can be changed here). Once this is set, the "Apps" page in the sidebar also detects and upgrades that tool in the corresponding WSL distribution.

Note: Routing and Aggregation write `127.0.0.1` as the address into the config. In WSL2's default NAT networking mode, `127.0.0.1` inside WSL can't reach local routing on Windows; switch WSL to mirrored networking mode instead.

</details>

<details>
<summary><strong>Is there a command-line or headless version?</strong></summary>

CC Switch itself only ships as a desktop app that requires a graphical interface (see [Download & Installation](#download--installation) for system requirements). For servers, SSH sessions, or machines without a desktop environment, we recommend the community-maintained **[CC Switch CLI](https://github.com/SaladDay/cc-switch-cli)**: it offers both an interactive terminal UI (TUI) and a command-line mode, supports Claude Code, Codex, Gemini CLI, OpenCode, OpenClaw, Hermes, and Pi, and can be installed via Homebrew (`brew install cc-switch-cli`) or an install script.

By default, CC Switch CLI shares the `~/.cc-switch` data directory with the desktop app and is compatible with the desktop app's WebDAV sync. The two projects are released separately, and the database version the CLI supports sometimes lags behind the desktop app; if you see a "database version is too new" message, upgrade the CLI or wait for it to catch up.

</details>

<details>
<summary><strong>Linux (Wayland + NVIDIA): clicks don't register and the window black-screens on resize</strong></summary>

The AppImage forces `GDK_BACKEND=x11` (XWayland) to avoid a historical native-Wayland crash. On newer Wayland + NVIDIA setups this can leave the web content area unclickable (the title-bar buttons still work) and black-screen on resize. Launch with the opt-in escape hatch to switch back to native Wayland:

```bash
CC_SWITCH_GDK_BACKEND=wayland ./CC-Switch-*.AppImage
```

If you launch from a desktop icon, add it to the `.desktop` `Exec=` line (e.g. `env CC_SWITCH_GDK_BACKEND=wayland /path/to/AppImage`) or set it in your session environment. The variable is generic: on tiling Wayland compositors (sway/Hyprland) where clicks don't register, try `CC_SWITCH_GDK_BACKEND=x11` instead. Leaving it unset keeps the default behavior.

</details>

<details>
<summary><strong>Linux: switch WebView to software rendering</strong></summary>

On WebKitGTK 2.54.4 or newer with accessible GPU render devices, CC Switch enables WebView acceleration and uses shared memory to transfer frames. If you see a blank window, drawing artifacts, or crashes when resizing, quit CC Switch and relaunch with `CC_SWITCH_DISABLE_GPU=1`.

```bash
CC_SWITCH_DISABLE_GPU=1 ./CC-Switch-*.AppImage
```

</details>

For more questions, see the [FAQ](docs/user-manual/en/5-faq/5.2-questions.md) in the User Manual.

## Contributing

Issues and suggestions are welcome! Before developing a new feature, please open an issue to discuss the approach first; feature PRs that aren't a good fit for the project may be closed.

For development setup, pre-submit checks, and architecture notes, see [CONTRIBUTING.md](CONTRIBUTING.md); for usage questions, check [SUPPORT.md](SUPPORT.md) first; report security vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

**Tech stack**: Tauri 2 · Rust · React 18 · TypeScript · SQLite

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=farion1231/cc-switch&type=Date)](https://www.star-history.com/#farion1231/cc-switch&Date)

## License

MIT © Jason Young
