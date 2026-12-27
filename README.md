<div align="center">

# CC Switch (Fork)

### 基于 [farion1231/cc-switch](https://github.com/farion1231/cc-switch) 的个人 fork

[![Version](https://img.shields.io/github/v/release/tunecc/cc-switch?color=blue&label=version)](https://github.com/tunecc/cc-switch/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%20x64%20%7C%20macOS%20arm64-lightgrey.svg)](https://github.com/tunecc/cc-switch/releases)
[![Built with Tauri](https://img.shields.io/badge/built%20with-Tauri%202-orange.svg)](https://tauri.app/)

本仓库是上游 [CC Switch](https://github.com/farion1231/cc-switch) 的 fork，只记录**与上游的差别**。
完整功能介绍与使用文档以上游 [README](https://github.com/farion1231/cc-switch#readme) 为准。

</div>

---

## 与上游的差异

以下按主题列出仍然生效的差异；上游已有、fork 未改动的功能不重复记录。

### 1. 供应商管理

**添加供应商：左键自定义，右键选预设**

所有应用的页头按钮、空列表按钮与托盘「添加供应商」一致：

| 操作                              | 结果                                                             |
| --------------------------------- | ---------------------------------------------------------------- |
| 左键单击                          | 跳过预设选择页，直接进入自定义供应商表单                         |
| 右键单击                          | 停在预设选择页，列出该应用的全部上游预设；不弹出系统右键菜单     |
| 表单里的「更换」/「返回选择预设」 | 回到同一份完整的预设选择页                                       |

预设列表与上游一致；按钮悬停提示（en / zh，其余语种回退英文）与新手引导文案（8 个语种）已说明左右键差异。

**供应商右键菜单与新增位置**

- 列表项右键菜单支持「一键置顶」「一键置底」，并合并编辑、复制、删除、连通性测试、用量配置、打开终端等当前可用动作。
- 已在顶部或底部时只提示、不重复操作；菜单支持点击外部、滚动、缩放或 Esc 关闭。
- 新增供应商默认插入列表顶部；空列表时直接成为首项，复制供应商保持原有位置语义。

**Claude 表单**

- API 格式选择器从折叠的高级面板移到请求地址输入框旁，同一行展示。
- 删除 API 格式的长篇说明文字；1M 表头一键全选见「模型与检测」。

**双官网链接**

- 每个供应商可填写第二个官网链接；表单按同一规则校验，卡片上两个链接横排展示，同值去重后分别打开。
- 旧 `config.json` 与 SQLite 数据会自动迁移，旧数据缺省为空。

**从其他应用导入供应商**

- 新建或编辑供应商时，可从其他已启用且有供应商的应用预填六个字段：名称、备注、官网链接 1/2、API Key、请求地址。
- 请求地址原样复制，不自动补 `/v1`；不导入模型列表、默认模型或上游 API 格式。
- 只改当前表单，不直接保存；编辑模式下覆盖上述字段，其余配置（图标、模型表等）保持不变。

### 2. 模型与检测

**可搜索模型选择器**

- Claude（经典表单）、Copilot、Gemini 三个表单的模型输入使用可搜索选择器，支持输入过滤；其他表单沿用上游模型下拉。

**主页模型徽章与快捷切换**

- 供应商卡片显示当前使用的模型徽章；点击徽章可走「拉取模型 → 搜索选择 → 应用」的快捷切换，Claude 会同步更新所有角色字段与自动模式模型。
- 覆盖 Claude、Codex、Gemini、Grok Build 四类应用。Grok Build 按自身 `[models] default` 配置读写；Grok 官方登录卡没有自定义模型表，不提供快捷切换。
- Antigravity（agy）不进入模型徽章与快捷切换。
- Claude 可在此流程内为模型追加 `[1M]` 标记；Claude 表单的 1M 列表头支持一键全选（全选 / 部分选中 / 未选三态）。

**供应商逐模型连通性测试**

- 供应商卡片提供连通性测试：弹窗打开即加载模型，勾选后逐模型并行发起真实请求，行级显示延迟与错误类型。
- 支持从 `/v1/models` 拉取模型并加入测试表格；结果只在本次会话有效，不写回供应商配置。
- 顶栏提供批量检测入口，逐个供应商显示结果徽标，可随时停止。
- fork 移除了上游旧的 `stream_check` 可达性探测服务与命令（`stream_check_logs` 表结构保留以兼容旧库，旧行仍按 7 天清理）。它与上游 MCP 页的「检查连通性」并存：后者检测 MCP 服务器，本节检测 AI 供应商。

### 3. 界面与托盘

**侧边栏面板显隐**

- 设置页提供五个独立开关：Skills、MCP、Sessions、Prompts、批量检测。
- 关闭批量检测会隐藏顶栏入口，并停止进行中的批量检测；单个供应商卡片上的测试入口不受影响。

**托盘图标左键切换主窗口**

- 左键单击切换主窗口：隐藏或最小化时显示、置前并聚焦；可见时再次单击隐藏到托盘。
- 隐藏与显示时的 Dock（macOS）、任务栏（Windows）处理与「关闭到托盘」「打开主界面」一致。
- 左键不再弹出托盘菜单。右键行为随「设置 → 通用 → 托盘样式」：面板样式弹出托盘面板，原生菜单样式弹出完整菜单。
- 仅 macOS 与 Windows 生效；Linux 托盘不产生点击事件，保持平台现状。

**保留的 UI 组件**

- 上游 v4.0.32 删除的 `src/components/ui/table.tsx` 由 fork 自维护，仅供连通性测试弹窗使用；详见 `docs/HOW_TO_REBASE_UPSTREAM.md` §4 登记。

### 4. 构建发布与边界

**Fork 构建标识与开发预览**

- 用编译期 `IS_FORK_BUILD` 区分 fork 行为；应用名与窗口标题仍为 CC Switch，靠版本号后缀与 fork 行为区分。
- `pnpm dev:fork` 使用独立测试目录（`~/.cc-switch-fork-dev`）启动开发预览，不干扰正式版数据。
- DevPanel 与 Fork 角标只在 `dev:fork` 下显示，正式构建恒为关闭。

**关闭应用内自动更新**

- 不包含 `tauri-plugin-updater`，没有自动下载与安装链路。
- 「检查更新」直接打开 fork 的 GitHub Releases 页；数据库版本过新的恢复界面统一引导到发布页手动下载新版，不判断能否升级也不显示下载进度。
- 只有带 `-N` 后缀的 fork tag 会触发 Release；上游 tag 不触发。

**打包与发布范围**

- 只发布 Windows x64 与 macOS arm64 两个平台，均未签名（macOS 首次打开需右键绕过 Gatekeeper）。
- 不生成 `latest.json`、`.sig` 等更新器产物（`createUpdaterArtifacts: false`），不发布 Linux 包。
- macOS 包由 `macos-15-intel` runner 交叉编译 `aarch64-apple-darwin`，避开 arm64 hosted runner 的容量问题。
- 版本号采用 `4.0.62-2` 形式，与上游版本区分；详见文末「版本号」。

**CI 边界**

- fork 仓库为 `tunecc/cc-switch`；`ci.yml` 相对上游保留 `macos-15-intel` runner、5 处 `continue-on-error`，以及 `frontend` / `readme-parity` job 浅取上游 README 基线等 CI 边界（WSL2 契约测试与 nextest 是上游自带；定时与手动触发沿用上游），发布链路只覆盖上述两个平台。
- 当前 `Cargo.toml` 保持 `codegen-units = 1`，不采纳上游的 16。
- CI 失败且存在「零步骤即被取消」的 job（hosted runner 容量问题）时自动重跑，最多 4 轮；真实代码失败不触发。

### 5. 其他小调整

- Claude 表单高级面板只在模型映射真正自定义时自动展开；快捷设置产生的统一映射不再触发展开。
- 修复模型快捷切换弹窗内模型列表滚轮无法滚动的问题。
- 兜底模型快捷设置按钮与模型输入框右缘对齐。

---

## 版本号

采用 `4.0.62-2` 形式（合法 semver，且 Windows MSI 的第 4 位版本号为 1），与上游版本号明确区分。

## 与上游同步

fork 始终保持可干净 rebase 到上游 `main`。同步轮次记录只写入 `docs/HOW_TO_REBASE_UPSTREAM.md` §4.x 与 `CHANGELOG.md`；README 只维护稳定的差异说明，不再追加逐轮记录。

👉 [docs/HOW_TO_REBASE_UPSTREAM.md](docs/HOW_TO_REBASE_UPSTREAM.md)
