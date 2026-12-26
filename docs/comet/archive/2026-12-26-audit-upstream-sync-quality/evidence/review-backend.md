# 审查报告：`backend`（fork `19326c3ab` 相对上游 `v4.0.62^{}`，`src-tauri/`）

只读审计。全部结论均来自阅读 fork HEAD 文件、`git show 'v4.0.62^{}':<path>`、`git log -S` 与 `git diff`；未运行 cargo。

- 范围内 51 个文件全部有结论：42 个修改（`src-tauri-modified.diff`）+ 4 个删除 + 5 个新增；另补 2 个「与上游逐字节相同、但因 fork 其他改动而变陈旧」的文件。
- 命令注册核对：fork 共定义 384 个 `#[tauri::command]`，全部在 `lib.rs` 的 `generate_handler!` 里（8 个非 `commands::` 前缀的经 `tray::` / `tray_panel::` / 根路径注册），没有「定义未注册」或「注册未定义」。
- 模块声明核对：`src-tauri/src` 下 559 个文件逐一对照父模块，**唯一未被声明的是 `src-tauri/src/services/stream_check.rs`**。

## 1. 逐文件结论表

### 1.1 修改的 42 个文件

| 文件 | 归类（hunk） | 说明 |
|---|---|---|
| `src-tauri/Cargo.toml` | fork-intended（L3、L7、L42、L168-170） | **恰好**四处差异：版本、repository、删 `tauri-plugin-updater`、`codegen-units` 16→1（连同上游解释注释一起删）。`[features]` 与全部依赖行同上游，无旧快照覆盖迹象。 |
| `src-tauri/Cargo.lock` | fork-intended | 删 13 个 crate + `cc-switch` 改名，边变化全部是 `tauri-plugin-updater` 传递依赖树的收敛（见 §3-Q4）。 |
| `src-tauri/capabilities/default.json` | fork-intended（L9） | 只删 `updater:default`。 |
| `src-tauri/tauri.conf.json` | fork-intended（L4、L37、L62-68）；merge-artifact·低（L60-64） | 版本号、`createUpdaterArtifacts:false`、删 `plugins.updater`；`schemes` 数组被 prettier 展开成多行（无语义的格式漂移）。 |
| `src-tauri/src/app_update.rs`（D） | fork-intended | 整文件删除，`lib.rs` 的 `mod app_update;` 同步删除；无残留引用。 |
| `src-tauri/src/linux_rpm_update.rs`（D） | fork-intended | 整文件删除（上游 v4.0.61 #10755 新增的 RPM 更新器），`mod` 声明同步删除。 |
| `src-tauri/src/commands/stream_check.rs`（D） | fork-intended | 删除命令；`commands/mod.rs` 与 `lib.rs` 注册同步删除。 |
| `src-tauri/src/database/dao/stream_check.rs`（D） | fork-intended；suspicious·低 | 删除 DAO（含上游仍在用的 `cleanup_old_stream_check_logs`），但表与其在备份表清单里的条目都保留，见 B-10。 |
| `src-tauri/src/commands/misc.rs` | fork-intended（删上游 L83-121 的 `check_for_updates`/`portable_zip_url`/`open_portable_update_download` 及测试 L3735-3748）；**upstream-stale（L85-92 `is_portable_mode`）** | 见 B-06。 |
| `src-tauri/src/commands/mod.rs` | fork-intended（L9、L66、L40、L97） | 增 `connectivity_test`、删 `stream_check`，声明与导出成对。 |
| `src-tauri/src/commands/settings.rs` | fork-intended（删 updater 导入、`UpdateDownloadProgress`、`auto_update_disabled`、`install_update_and_restart`/`get_auto_update_status`/`download_app_update`；L419-423 桩）；**merge-artifact（L1 `#![allow(non_snake_case)]`）** | 见 B-07。`Emitter`/`log` 仍被使用，无悬空导入。 |
| `src-tauri/src/commands/tool_discovery.rs` | fork-intended·CI 边界 / suspicious·低（L1961-1963） | Windows 专用 `cfg_attr(allow(dead_code))`，见 B-12。 |
| `src-tauri/src/database/backup.rs` | fork-intended（L589-590 删周期清理调用） | 与 DAO 删除一致；表清单 L147/L159 未动（README 口径「表结构保留」）。 |
| `src-tauri/src/database/backup/tests.rs` | **suspicious（L2583-2587 断言 0→1）**；fork-intended（L2626-2859 两个 perf 测试） | 上游保留策略断言被翻转以适配被删的清理；perf 测试均 `#[ignore]`，见 B-10、B-14。 |
| `src-tauri/src/database/dao/mcp.rs` | merge-artifact·极低（L12） | `MCP_SERVER_SELECT` 由私有改为 `pub(crate)`，唯一新增使用者是 `schema.rs` 的一个 fork 测试（L6179）。 |
| `src-tauri/src/database/dao/mod.rs` | fork-intended（L15） | 删 `pub mod stream_check;`。 |
| `src-tauri/src/database/dao/providers.rs` | fork-intended（L25-48 列序、L465-525 UPDATE/INSERT、L883） | `website_url_2` 在 SELECT/行映射/更新守卫/INSERT 全部带上，列序注释同步更新。 |
| `src-tauri/src/database/migration.rs` | fork-intended（L66-76） | 旧 JSON 迁移的 INSERT 携带 `website_url_2`。 |
| `src-tauri/src/database/schema.rs` | fork-intended（L64、L504-505、L648-649、L665-708、L710-732、L734-757、L759-797、L799-831、L2016-2026、测试 L5716+、L6128+）；merge-artifact·极低（测试注释 L5755、L5802、L5977） | 见 §3-Q2：迁移编号与上游对齐且逐步为超集；三处测试注释还写着「已是 v24/v25」，实际 `SCHEMA_VERSION=31`。 |
| `src-tauri/src/database/tests.rs` | fork-intended（L677-691、L802、L1877-1938） | 仅新增断言与往返测试。 |
| `src-tauri/src/deeplink/provider.rs` | fork-intended（L496） | 结构体字面量补 `website_url_2: None`。 |
| `src-tauri/src/lib.rs` | fork-intended（删 `mod app_update`/`mod linux_rpm_update`、上游 L669-680 的 updater 插件注册、上游 L1453-1454 的后台更新循环、6 条命令；fork L1283-1287、L1687、L1910-1912、L2148-2149） | 托盘 builder 固定 `show_menu_on_left_click(false)`；`check_app_update_available` 桩保留注册；增 2 条 connectivity 命令。 |
| `src-tauri/src/live/floor.rs` | fork-intended（L35-36） | `CLAUDE_CODE_AUTO_MODE_MODEL` 进关键字段清单；前端镜像 `tests/config/claudeKeyFields.json` 已同步（+1 行），`frontend_mirror_matches_the_claude_definitions` 仍成立。 |
| `src-tauri/src/live/project/claude.rs` | fork-intended（L802-843 测试） | 只加测试。 |
| `src-tauri/src/mode/stack.rs` | fork-intended（L2171-2175 测试） | 只加断言。 |
| `src-tauri/src/provider.rs` | fork-intended（L69-72、L123、L809、L961-964、L1019、L1067、L1132、L1168、L1575、L1586-1614） | `website_url_2` 字段与三处 `to_provider()`；L809 注释去掉 stream_check 提法（仅注释）。 |
| `src-tauri/src/proxy/error.rs` | **upstream-stale（L218-219、L236、L274）** | 三个 `#[allow(dead_code)]` 与注释「仅供上游孤儿服务」已过期，见 B-04。 |
| `src-tauri/src/proxy/forwarder.rs` | fork-intended（L2529 注释） | 仅注释去掉 stream_check 提法。 |
| `src-tauri/src/proxy/http_client.rs` | **upstream-stale（L430-432）** | `no_redirect_for_url` 上的 allow 与「没有调用方」注释与事实相反，见 B-05。 |
| `src-tauri/src/proxy/forwarder/tests.rs` | fork-intended（L196） | 字面量补字段。 |
| `src-tauri/src/proxy/media_sanitizer.rs` | fork-intended（L609） | 同上。 |
| `src-tauri/src/proxy/model_mapper.rs` | fork-intended（L16、L51-56、L72、L78-84、L378、L511-561） | `auto_mode_model`：解析、`has_mapping`、`map_model` 早返回、测试；接线自洽。 |
| `src-tauri/src/proxy/providers/claude_reasoning.rs` | fork-intended（L220） | 字面量补字段。 |
| `src-tauri/src/proxy/providers/claude/tests.rs` | fork-intended（L11、L29） | 同上。 |
| `src-tauri/src/proxy/providers/codex/tests.rs` | fork-intended（L11） | 同上。 |
| `src-tauri/src/proxy/providers/gemini.rs` | fork-intended（L235） | 同上。 |
| `src-tauri/src/services/mod.rs` | fork-intended（L44 删、L56 增）；merge-artifact·极低（L55-56） | `pub mod connectivity_test;` 单独空一行插在 `webdav_sync` 之后、`pub use` 之前，不在字母序位置。 |
| `src-tauri/src/services/omo.rs` | fork-intended（L597） | 字面量补字段。 |
| `src-tauri/src/services/provider/gemini_auth.rs` | fork-intended（L68-72） | 第二官网链接也参与 Packycode 识别。 |
| `src-tauri/src/services/provider/live.rs` | **dead-or-orphan（L21-36）**；**upstream-stale（L2088-2095）**；fork-intended（L2073-2086 测试） | 见 B-08、B-09。 |
| `src-tauri/src/services/provider/mod.rs` | fork-intended（L763、L790、L820、L862） | 字面量补字段。 |
| `src-tauri/src/services/provider/pi.rs` | fork-intended（L322） | 同上。 |
| `src-tauri/src/settings.rs` | fork-intended（L155-181、L625 删、L733-735、L912 删、L940、L2281-2293） | `VisibleSidebarPanels`/`visible_sidebar_panels`；删 `auto_update_enabled`（结构体与 Default 两处）。 |
| `src-tauri/src/tray.rs` | fork-intended（删 `install_update`/`update_ready`/`INSTALL_UPDATE_ID` 及处理分支；删上游 L3762-3765 的 `native_menu_on_left_click`；L3690-3695、L3711-3724 左键分支改写）；**upstream-stale + merge-artifact（L4199-4212 `hide_main_window`）** | 见 B-01、B-02。 |
| `src-tauri/src/tray/tests.rs` | fork-intended（L55-84 增源码文本护栏；删 L2166-2186 更新项测试；L2766） | 上游断言未被削弱：96 个测试对 96 个，一删一增。 |
| `src-tauri/src/tray_panel.rs` | fork-intended（L470-478）；merge-artifact·中（L474-478） | 新增 `panel_visible()` 与上游既有判定不一致，见 B-02。 |

### 1.2 新增的 5 个文件（接线核对）

| 文件 | 归类 | 说明 |
|---|---|---|
| `src-tauri/src/commands/connectivity_test.rs` | fork-intended | `commands/mod.rs` 声明+导出、`lib.rs` L1911-1912 注册；返回 `Result<_, AppError>`；`app_type` 在命令层 `AppType::from_str` 解析；动态端点过滤复用上游 `provider_kind::ProviderKind::declared`（与上游抽象一致，不是旧写法）。 |
| `src-tauri/src/services/connectivity_test/mod.rs` | fork-intended | `services/mod.rs` 声明；子模块 `model_ids`/`protocol` 均有声明；非测试代码里所有 `pub` 项都有引用。使用 `proxy::http_client::get()`，未复制 stream_check 的 client 构造。 |
| `src-tauri/src/services/connectivity_test/model_ids.rs` | fork-intended | 同上，无 lint 豁免。 |
| `src-tauri/src/services/connectivity_test/protocol.rs` | fork-intended | 同上。 |
| `src-tauri/tauri.dev.conf.json` | fork-intended | 只被 `package.json` 的 `dev:fork` 通过 `-c` 引用；独立 `identifier`/`productName`；后端 `config.rs:92` 在非测试代码里读取 `CC_SWITCH_TEST_HOME`，隔离成立。 |

权限/capability：自定义命令不需要 capability 条目；`capabilities/tray-panel.json` 与上游相同。

### 1.3 范围内未改动、但已因 fork 改动变陈旧的文件

| 文件 | 归类 | 说明 |
|---|---|---|
| `src-tauri/src/services/stream_check.rs`（821 行，与上游逐字节相同，故不在 name-status 里） | **dead-or-orphan** | 未在 `services/mod.rs` 声明，不参与编译，文件内单元测试永不运行。见 B-03。 |
| `src-tauri/src/database/mod.rs` | merge-artifact·低 | L31 模块树文档仍列 `dao/stream_check.rs`。见 B-11。 |

## 2. 问题清单

### B-01 · high · `tray::hide_main_window` 是上游 `hide_main_to_tray` 的过期副本，漏掉三处上游修复

- **evidence**
  - fork `src-tauri/src/tray.rs:4199-4212`：文档称「平台处理与『关闭到托盘』分支一致」，实现只有 `window.hide()` + Windows `set_skip_taskbar(true)` + macOS `apply_tray_policy(app, false)`。
  - 上游同文件 `tray.rs:3876-3892`（fork 里也在）`hide_main_to_tray`：先 `crate::save_window_state_before_exit(...)`（「隐藏后读到的几何不可信（macOS 会报 1×1）…趁还可见先落盘一次（#7562）」），隐藏后再 `window.emit("main-window-visibility-changed", ())`。
  - `src-tauri/src/lib.rs:578-586`：CloseRequested 分支在 macOS 先走 `macos_tray_window::close_to_tray(window)`（全屏时先退出 Space 再隐藏），fork 的 `toggle_main_window`（`tray.rs:4219-4230`）不经过它。
  - 来历：fork `d29eadc11`（2026-09-06）写入该副本；上游随后加入 `50a51b867`/`ee36a25b3`（#9182/#9770，v4.0.38，可见性事件）与 `2a21d899a`（v4.0.49，隐藏前保存几何），且 `lib.rs:2516-2529` 的 `save_window_state_before_exit` 现在对隐藏窗口直接跳过保存。
- **why**：托盘左键隐藏是 fork 的招牌功能，却走了与上游分叉的实现。（1）隐藏前不落盘，而退出保存又跳过隐藏窗口 → 本会话内的窗口大小/位置调整丢失（#7562 在这条路径上复活）；（2）不发 `main-window-visibility-changed`，前端 `src/lib/windowActivity.ts:149` 的监听收不到通知（上游注释：已失焦的窗口被收起时不会有 blur/resize）；（3）macOS 全屏主窗口被直接 `hide()`，不退出全屏 Space，再次显示时 `macos_tray_window::show` 因 phase 未置位不会恢复全屏（`macos_tray_window.rs:1-2` 模块文档明确说明这是必须先退出 Space 的原因）。
- **suggestion**：`hide_main_window` 改为委托 `hide_main_to_tray(&window)`（`tauri::Window` 可由 `WebviewWindow` 转换），macOS 上再按 CloseRequested 分支先尝试 `macos_tray_window::close_to_tray(&window)`；或直接删除该 helper，让 `toggle_main_window` 调上游函数。同步修正文档注释。

### B-02 · medium · `tray_panel::panel_visible` 与上游面板的「延迟显示 / 失焦宽限」判定不一致

- **evidence**
  - fork `src-tauri/src/tray_panel.rs:474-478`：`panel_visible()` = `window.is_visible()`。
  - 上游判定（fork 里原样保留）：`tray_panel.rs:746-751` `is_panel_active()` = `PENDING_REVEAL || is_visible`；`tray_panel.rs:1565-1566` 同样把两者并起来。
  - `tray_panel.rs:55-56`：`BLUR_CLICK_GRACE` 注释「点托盘图标关面板时，失焦隐藏先于点击事件到达；这段时间内的点击当作『关』，不再弹出」；`toggle()`（`tray_panel.rs:703-716`）据此在 300ms 内直接返回。
  - fork `src-tauri/src/tray.rs:3711-3719`：左键分支在调用 `toggle()` **之前**用 `panel_visible()` 判断，注释写「面板已显示：左键收起面板（上游语义）」。
- **why**：上游 #8432 的面板有两条 fork 没有纳入的状态。（1）面板打开时点托盘图标，失焦先把它藏掉，等到 fork 判断时 `is_visible()` 已是 false → 走 `toggle_main_window()`，结果是「面板关掉 + 主窗口被切换」，与注释承诺的「只收面板」不符，上游 `toggle()` 里的宽限分支被绕过；（2）右键刚弹出、`PENDING_REVEAL=true` 而窗口尚未显示的窗口期（最长 `REVEAL_FALLBACK`=600ms）内左键，同样被判成「面板关着」→ 切主窗口，随后面板照常显示。两条都是重复实现上游已有谓词造成的语义漂移。
- **suggestion**：把上游 `is_panel_active` 开成 `pub(crate)` 给托盘用（或在 `tray_panel` 内新增一个 `left_click(app, rect)` 把「是否算收起」的判断连同宽限逻辑封进去），不要新增只看 `is_visible()` 的 helper。

### B-03 · medium · `src-tauri/src/services/stream_check.rs` 是孤儿文件

- **evidence**：`git ls-tree -r 19326c3ab -- src-tauri/src` 含该文件；`git diff 'v4.0.62^{}' 19326c3ab -- src-tauri/src/services/stream_check.rs` 为空（与上游相同）；fork `src-tauri/src/services/mod.rs` 无 `pub mod stream_check;`。上游 v4.0.62 中它的唯一生产调用方是已删除的 `commands/stream_check.rs`。
- **why**：821 行死代码留在树里，不编译、测试不跑；每次同步上游对它的修改还要照常合并进一个永远不参与构建的文件，纯属冲突面。为了让它「看起来还被用到」，又派生出 B-04/B-05 两处 `#[allow(dead_code)]`。
- **suggestion**：删除该文件（README 已声明 fork 有意移除整条链路，「表结构保留」并不需要保留服务实现）。

### B-04 · medium · `proxy/error.rs` 三个 `#[allow(dead_code)]` 已失效，注释与事实相反

- **evidence**
  - fork `src-tauri/src/proxy/error.rs:218-219`（`NetworkErrorKind`，注释「分类函数仅供上游孤儿服务/后续接线使用」）、`:236`（`classify_error_chain`）、`:274`（`classify_reqwest_error`）。
  - 生产调用方：`src-tauri/src/proxy/forwarder/send.rs:196-201` `is_stale_system_proxy_refusal` 使用 `classify_reqwest_error` 与 `NetworkErrorKind::Refused`（上游 `45ed28180` #10229，v4.0.48）。
  - 来历：fork `7927cf272`（2026-11-27，同步 v4.0.43 时）加入这三个 allow；当时上游确无其他调用方，之后同步带入了 `send.rs` 的调用，allow 没有撤。
- **why**：这些项现在是活代码，allow 什么都不压；反过来，将来若上游再去掉调用方，fork 不会出现 dead_code 警告。注释会误导下一轮同步继续维护「孤儿」叙事。
- **suggestion**：删除三处 `#[allow(dead_code)]` 与 L218 注释；若删 B-03 的孤儿文件，这些项与上游完全一致。

### B-05 · medium · `proxy/http_client.rs` 的 `#[allow(dead_code)]` 与「没有调用方」注释是错的

- **evidence**：fork `src-tauri/src/proxy/http_client.rs:430-432`；实际调用方 `src-tauri/src/usage_script.rs:302`（上游 `dce5608be` #9829，v4.0.40，防重定向 SSRF）。fork `f62180b28`（2026-11-09，同步 v4.0.28-1 时）加入 allow，早于该上游提交进入 fork。
- **why / suggestion**：同 B-04。删除 L430-432 的注释与 allow。

### B-06 · low · `commands/misc.rs::is_portable_mode` 回退成上游重构前的旧实现，错误路径语义不同

- **evidence**：fork `src-tauri/src/commands/misc.rs:85-92` 与上游 `6f6671c1e^` 的函数体逐字相同；上游 `6f6671c1e`（v4.0.32）已改为 `Ok(crate::app_update::is_portable())`，其中 `is_portable()` 对 `current_exe()` 失败取 `unwrap_or(false)`。
- **why**：fork 删 `app_update` 时把重构前的函数体整段放回，属于「上游已改掉的旧上游代码」。行为差异：`current_exe()` 失败时上游返回 `false`，fork 返回 `Err("获取可执行路径失败")`。
- **suggestion**：在 `misc.rs` 内保留一个 `fn is_portable() -> bool { … .unwrap_or(false) }`，命令返回 `Ok(is_portable())`。

### B-07 · low · `commands/settings.rs` 重新引入上游 #9798 刻意删掉的 `#![allow(non_snake_case)]`

- **evidence**：fork `src-tauri/src/commands/settings.rs:1`；上游 v4.0.39 起该行不存在（`0a8feb794` chore(lint): drop lint allows that suppress nothing (#9798)，一次删了 14 个文件的同类 allow）。fork 重放提交 `09e8f8b4e`（disable in-app updater）相对父提交新增了这一行——原提交写作时基线还带这行，属于文件顶部同一冲突块里被「保留」回来的残留。文件内没有非 snake_case 的标识符。
- **why / suggestion**：纯冲突残留，压不住任何 lint。删除该行（及随后的空行），与上游一致。

### B-08 · low · `services/provider/live.rs` 测试模块里留着 8 行无主文档注释

- **evidence**：fork `src-tauri/src/services/provider/live.rs:2088-2095`「往返不动点：…C5 回归锁…」之后是空行和无关的 `codex_managed_oauth_live_auth_matches_codex_cli_shape`（L2097-2098）。上游 `63ed5002e` 已连同它描述的测试 `codex_oauth_backfill_strips_injected_context_defaults` 一起删除；fork 提交 `ae2623bea` 当初把自己的测试插在了注释与被注释的测试之间，重放后注释留在原地。
- **why / suggestion**：注释现在附着在错误的测试上。删除 L2088-2096。

### B-09 · low · `sanitize_claude_settings_for_live` 是只有自身测试调用的死函数

- **evidence**：fork `src-tauri/src/services/provider/live.rs:21-36`，带 `#[allow(dead_code)]`，注释自述「当前仅由测试直接调用」。非测试调用点为零。上游 `live/project/claude.rs:35-52` `ClaudeProjection::of` 是白名单投影（只取 `claude_floor_top` / `claude_floor_env` / `claude_exclusive_env`），顶层 `connectivityTest` 键本就不会写进 `settings.json`。
- **why**：fork 把 `connectivityTest` 存进 `settings_config`（`src/lib/connectivityTestSettings.ts:21-30`），当初加这个 sanitizer 是为了防泄漏；上游改成白名单投影后它失去作用，但被当作「纵深防御」用 allow 留下。
- **suggestion**：删除函数、其测试与 allow；若要保留「内部字段不外泄」的保证，应改成针对 `ClaudeProjection::of` 的断言（证明白名单确实丢弃 `connectivityTest`），而不是保留一条不在任何调用链上的函数。

### B-10 · low · 上游保留策略测试被翻转；`stream_check_logs` 旧行永不过期

- **evidence**
  - fork `src-tauri/src/database/backup/tests.rs:2583-2587`：`assert_eq!(stream_logs, 1, "fork keeps the orphan stream_check_logs table without its removed DAO cleanup")`；上游断言为 `0`（"old stream check logs should still be pruned…"）。
  - fork `src-tauri/src/database/backup.rs:581-599` 已无 `cleanup_old_stream_check_logs(7)`；上游 `dao/stream_check.rs` 的注释是「表只为兼容旧库保留，这里只负责清理残留行」。
- **why**：表的真实状态：`schema.rs:312-322` 仍为新建库建表+索引；`backup.rs:147/159` 仍在 `SYNC_SKIP_TABLES`/`SYNC_PRESERVE_TABLES`；生产代码无读写、无清理。fork 及更早版本写入的旧日志从此永久留在用户库里。测试从「验证保留策略」变成「锁定清理缺失」。
- **suggestion**：二选一——保留上游那一行清理（一个 `DELETE … WHERE tested_at < ?`，无需恢复整个 DAO 模块）并把断言改回 `0`；或在 README/迁移说明里明确「旧 stream_check 日志不再清理」，并给这条表做一次性清空迁移。

### B-11 · low · `database/mod.rs` 模块树文档仍列已删除的 `dao/stream_check.rs`

- **evidence**：fork `src-tauri/src/database/mod.rs:31`。该文件与上游相同，fork 删 DAO 时没有同步文档。
- **suggestion**：删除该行。

### B-12 · low · `tool_discovery.rs` 用 Windows 专用 `allow(dead_code)` 盖住上游的测试辅助函数告警

- **evidence**：fork `src-tauri/src/commands/tool_discovery.rs:1961-1963`。上游 v4.0.62 把 `vite_global_manifest_at` 从 `#[allow(dead_code)]` 改为 `#[cfg(test)]`（`ad85d850c`），而两个调用方都在 `#[cfg(unix)]` 测试里（`tool_discovery/tests.rs:2602`、`:2837`）。fork 提交 `6b66a9d8f` 说明是为了让 Windows 的 `clippy --all-targets -D warnings` 通过。
- **why**：这是有记录的 CI 边界处理（README 第 13 条），不是同步错误；但它压的是上游自身的 lint 缺陷，上游修好后这行会变成无声的多余豁免。
- **suggestion**：保留可以，但在这行旁边写明「上游修复后删除」，或给上游提 issue。

### B-13 · low · `schema.rs` 三处 fork 测试注释停留在 `SCHEMA_VERSION=24/25` 时代

- **evidence**：fork `src-tauri/src/database/schema.rs:5755`、`:5802`（「已是 v24 的库重跑迁移必须是 no-op」）、`:5977`（「已是 v25…」）；`database/mod.rs:71` 现为 `SCHEMA_VERSION = 31`。
- **suggestion**：改成不写具体版本号的表述（「已是最新版本的库重跑迁移必须是 no-op」）。

### B-14 · low · 两个永久 `#[ignore]` 的性能基准放在上游测试文件里

- **evidence**：fork `src-tauri/src/database/backup/tests.rs:2626-2859`（函数在 L2634、L2744）`perf_backup_export_import_paths`、`perf_import_phases`（来自同步提交 `a0ad90240`）。SQL 与现有表结构一致（已核对 NOT NULL 列都有默认值），但 `perf_import_phases` 末尾 4 个「对照组」只是 `println!`，没有断言。
- **suggestion**：移到 `benches/` 或单独的 `#[ignore]` 诊断模块，避免占用上游文件的测试编译时间。

## 3. 对五个重点问题的直接回答

**Q1 孤儿文件**
- `src-tauri/src/services/stream_check.rs` 存在、与上游相同、未被 `services/mod.rs` 声明（B-03）。
- 其余 558 个 `.rs` 文件都有父模块声明（含 `#[path]` 形式的 `commands/tool_*.rs`、`session_manager_tests.rs`、`providers_tests.rs` 等）。
- 没有未注册的 `tauri::command`（384/384）。
- 非测试代码无调用方的函数：`sanitize_claude_settings_for_live`（B-09）；孤儿文件内的全部内容（B-03）。

**Q2 upstream-stale**
- `schema.rs`：`SCHEMA_VERSION` 两侧都是 31。fork 的 18→19 在上游 18→19（mcode）之上加了 `website_url_2`；19→20 与上游相同；20→21 … 24→25 每一步都是上游同名步骤的超集（多出的 `add_column_if_missing` 是为旧 fork 构建 v19–v24 的不同表形状补列）；25→31 与上游逐字相同。全部步骤都在 `apply_schema_migrations_on_conn` 的同一个 `match` 里，没有编号冲突，也没有漏注册。旧 fork 形状的修复步骤已有 10 个专门测试覆盖。
- 更新器：后端无残留标识符（`auto_update`/`ReadyUpdate`/`INSTALL_UPDATE_ID`/`update_ready`/事件名全部清干净；`save_window_state_before_exit` 等 5 个退出辅助函数仍被退出/重启/轻量模式路径使用）。过期的是 B-06（旧实现回潮）与 B-07（lint allow 回潮）。
- `NetworkErrorKind`/`classify_*`/`no_redirect_for_url`：**不是**死代码，上游在 v4.0.48/v4.0.40 分别给它们加了生产调用方，fork 的 allow 与注释过期（B-04、B-05）。
- `tool_discovery.rs`：fork 多一行 Windows 专用 allow（B-12）。
- `stream_check` 表「保留」的真实状态见 B-10。

**Q3 merge-artifact**
`#[allow(dead_code)]` ×5（B-04 ×3、B-05、B-09）+ `cfg_attr(allow(dead_code))` ×1（B-12）+ `#![allow(non_snake_case)]` ×1（B-07）；无注释掉的代码；重复实现 2 处（B-01 `hide_main_window` vs `hide_main_to_tray`、B-02 `panel_visible` vs `is_panel_active`）；注释与代码不一致 4 处（B-04、B-05、B-08、B-11）+ `schema.rs` 3 处过期版本号注释（B-13）。

**Q4 Cargo**
- `Cargo.toml` 相对上游**恰好**四处差异（版本、repository、删 `tauri-plugin-updater = "2"`、`codegen-units` 16→1 并删上游注释），`git diff --numstat` 为 +3/−6。`[features]`、所有依赖行、`[build-dependencies]` 与上游相同，没有 features 被旧快照覆盖的迹象。
- `Cargo.lock` 少 13 个 crate：`filetime`、`minisign-verify`、`objc2-osa-kit`、`osakit`、`plain`、`redox_syscall 0.7.3`、`rustls-platform-verifier`、`rustls-platform-verifier-android`、`tar`、`tauri-plugin-updater`、`webpki-root-certs`、`xattr`、`zip 4.6.1`。逐个核对反向依赖：全部在 `tauri-plugin-updater 2.10.0` 的传递闭包内（直接：minisign-verify/osakit/tar/zip/reqwest 0.13 的 rustls 特性；二级：objc2-osa-kit、filetime、xattr、rustls-platform-verifier…；三级：libredox→plain/redox_syscall 0.7.3）。边变化（`libredox` 少 3 条、`objc2-foundation` 少 `libc`、`reqwest 0.13.2` 少 5 条 rustls 边、`parking_lot_core`/`softbuffer` 改成不带版本的 `redox_syscall`）都是同一棵树收敛的结果；`reqwest 0.13.2` 本身因 `tauri 2.10.3` 依赖而保留。无新增、无无关删除。

**Q5 tray / tray_panel**
- 上游 v4.0.55–v4.0.62 对 `macos_tray_menu.rs`、`macos_tray_window.rs`、`tray_compat.rs`、`tray_panel/wayland_blur.rs` 的全屏/焦点修复在 fork 里逐字节存在；`tray_panel.rs` 的 fork 改动只有新增 `panel_visible()`。
- 互相踩踏的两处：B-01（fork 的主窗口隐藏绕过上游 #9770 的全屏退出过渡与 #7562 的隐藏前保存）、B-02（fork 的「面板是否显示」判定绕过上游 #8432 的 `PENDING_REVEAL`/失焦宽限）。
- `tray/tests.rs`：没有削弱上游测试——删掉的唯一上游测试对应已移除的更新功能，新增的是源码文本护栏 `tray_left_click_never_opens_the_menu`（用 `include_str!` 找字符串，脆但不是改弱）。

## 4. 未核实（推测，未列入问题清单）

- B-01/B-02 的**运行时**症状未实测：结论基于代码分叉与上游自己在注释/模块文档里的说明（「失焦隐藏先于点击事件到达」「Switching to a tray-only app can discard a hidden window's fullscreen Space」）。各平台事件顺序可能不同，Windows 上最可能复现。
- `toggle_main_window` 的显示分支走 `reveal_main_window`→`macos_tray_window::show`，与上游一致；若 B-01 修好后全屏恢复是否完全正常，需在 macOS 实机验证。
- B-07 的 allow 是否曾在 fork 某个旧版本压过东西，未追溯；当前 HEAD 压不住任何 lint（文件内无非 snake_case 标识符）。
- `handle_tray_icon_event` 面板分支在左键切换主窗口时提前 `return`，跳过了上游 Windows 左键路径末尾的 `refresh_all_usage_in_tray` 调度（上游面板分支同样提前返回，仅 Windows+左键这一种组合有差别）；影响可能只是托盘用量数字晚刷新，未深究。
- 未运行 `cargo clippy`/`cargo test`，所以「删掉这些 allow 后不会出现新告警」是基于引用计数的判断。

## 5. 方法

- 通读 `/tmp/audit-uqs/diff/src-tauri-modified.diff`（4009 行）并对每个 hunk 归类。
- 用脚本把 `git ls-tree -r 19326c3ab -- src-tauri/src` 的 559 个文件与各 `mod.rs`/`lib.rs` 的 `mod`/`#[path]` 声明对照；提取全部 `#[tauri::command]` 函数名与 `lib.rs` 的 `generate_handler!` 对照。
- 解析上游与 fork 的 `Cargo.lock`，比较包集合与依赖边。
- 对可疑处对照 `git show 'v4.0.62^{}':<path>`、`git log -S`、`git tag --contains` 定位上游提交与首次出现的 tag。
