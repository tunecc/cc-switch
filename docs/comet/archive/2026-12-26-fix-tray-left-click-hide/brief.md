# 目标

修复上游同步质量审查报告 H-01：托盘左键隐藏主窗口走的是 fork 自带的过期副本 `hide_main_window`，漏掉上游 `hide_main_to_tray` / `macos_tray_window::close_to_tray` 已包含的窗口状态保存、`main-window-visibility-changed` 可见性事件与 macOS 全屏 Space 退出。保持托盘左键「可见且未最小化时隐藏到托盘、否则显示并聚焦」的交互契约不变，让隐藏行为真正与「关闭到托盘」一致，并核对 README 描述与实际一致。

# 背景

- 审查报告：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` §3.1 H-01（`report.md:70-74`）、§8.4（`report.md:470`）、§10 第 2 条（`report.md:554`）。
- 现状：`src-tauri/src/tray.rs` 的 `hide_main_window` 只有 `window.hide()` + Windows `set_skip_taskbar(true)` + macOS `apply_tray_policy(app, false)`；`toggle_main_window` 隐藏走该 helper，因此不经过上游同文件已有的 `hide_main_to_tray`（`tray.rs:3876-3892`：先 `save_window_state_before_exit`，再 `window.hide()`，随后 `emit("main-window-visibility-changed")`，并保留 Windows skip taskbar 与 macOS `apply_tray_policy(app, false)`）。
- 「关闭到托盘」（`lib.rs:579-586`）在 macOS 上先调用 `macos_tray_window::close_to_tray(window)`（全屏时先退出全屏 Space，退出完成后在回调里调用 `hide_main_to_tray`），失败或非全屏再直接 `hide_main_to_tray(window)`。
- 前端 `src/lib/windowActivity.ts:149` 依赖 `main-window-visibility-changed` 刷新窗口可见性；`save_window_state_before_exit`（`lib.rs:2516-2532`）对隐藏窗口直接跳过，故隐藏前不落盘会丢失本次会话调整过的窗口大小与位置。
- 报告 §11（`report.md:566`）指出 H-01 的运行时症状未实机验证，结论基于代码分叉与上游注释。

# 范围

## Source coverage

覆盖边界：审查报告 §3.1 H-01 条目、§8.4 对应的 README 不一致行、§10 第 2 条，以及 §11 中与 H-01 验证限制直接相关的说明。报告其余问题不在本 change 范围内。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：报告 §3.1 H-01 证据与影响（`report.md:70-73`） | complete | fork `hide_main_window` 是过期副本；上游 `hide_main_to_tray` 隐藏前落盘窗口状态、隐藏后发 `main-window-visibility-changed`；macOS 关闭到托盘先走 `macos_tray_window::close_to_tray`；`toggle_main_window` 隐藏未经过这些路径；影响：窗口状态丢失、前端收不到可见性事件、macOS 全屏 Space 不退出及恢复异常；README 与事实不符 | 现有能力 `docs/comet/specs/tray-left-click-toggle/spec.md`「窗口可见时左键隐藏主窗口」场景；行为细则见本 brief 验收项 | A1、A2、A3、A4 | covered | 当前有效缺陷 |
| S2：报告 §3.1 H-01 建议（`report.md:74`） | complete | 让 `hide_main_window` 委托上游 `hide_main_to_tray`，macOS 先尝试 `macos_tray_window::close_to_tray`；或直接删除该 helper；修完需在 macOS / Windows 实机各验一次全屏与窗口位置 | 现有能力 `docs/comet/specs/tray-left-click-toggle/spec.md` | A1、A2、A4 | covered | 具体实现取舍见 D2；实机验收限制见非目标与已知限制 |
| S3：报告 §8.4 README 不一致（`report.md:470`） | complete | `README.md:88` 称隐藏与显示时的 Dock / 任务栏处理与「关闭到托盘」「打开主界面」一致，实际不一致 | 本 brief 验收项 A4 | A4 | covered | 修复代码后核对 README 是否准确，必要时修正 |
| S4：报告 §10 第 2 条（`report.md:554`） | complete | H-01 作为第二批修复：招牌功能正确性；修法是委托上游函数，需要在 macOS / Windows 实机验证 | 本 brief 验收项 A1–A4 | A1–A4 | covered | 已由用户选定为当前 change |
| S5：报告 §11 已知限制（`report.md:566`） | complete | H-01 运行时症状未实机验证，当前结论基于代码分叉与上游注释 | — | — | background | 验证限制说明，写入验收与已知限制 |

## 目录结构

### 修改

- `src-tauri/src/tray.rs`：`hide_main_window` 改为薄委托——取主窗口 `Window`，macOS 先尝试 `macos_tray_window::close_to_tray`，未接管（非全屏或条件不满足）时调用上游 `hide_main_to_tray`；删除只做 `window.hide()` 的过期副本逻辑。`toggle_main_window` 的可见性判定与左键交互契约保持不变。
- `src-tauri/src/tray/tests.rs`：新增回归护栏测试，锁定左键隐藏路径委托 `close_to_tray` / `hide_main_to_tray`、不再保留只 `window.hide()` 的过期副本；保留既有 `tray_left_click_never_opens_the_menu`。
- `README.md`：核对「托盘图标左键切换主窗口」条目（`README.md:85-90`），确保与修复后的实现一致；若发现措辞仍不准确则同步修正。

### 明确不建

- 不新建或修改能力 Spec：现有 `docs/comet/specs/tray-left-click-toggle/spec.md` 的「窗口可见时左键隐藏主窗口」场景已要求平台处理与「关闭到托盘」一致，本次使实现符合既有规格。
- 不改 `src-tauri/src/lib.rs` 的关闭到托盘路径、`hide_main_to_tray`、`macos_tray_window.rs` 或前端 `windowActivity.ts`。
- 不处理报告其余条目（如 M-03 托盘面板 `panel_visible` 判定、M-02 Haiku 1M 等），各自另开 change。

# 非目标

- 不改变托盘左键的交互语义：可见且未最小化时隐藏，隐藏或最小化时显示并聚焦；面板已弹出时左键先收起面板；左键不弹出托盘菜单；连续左键稳定往返。
- 不清洗或重构上游 `hide_main_to_tray` / `macos_tray_window` 的实现，不改日志文案。
- 不在本 change 内做真实 macOS / Windows 实机 GUI 冒烟（全屏 Space 切换、窗口位置恢复）与发布打包；这些属于报告建议的发布前人工验证，本 change 以代码委托核对与自动检查为准并如实声明限制。
- 不调整托盘面板可见性判定或其它同步审查遗留问题。

# 约束

- 本 change 只做 H-01 修复、对应回归测试与 README 核对。
- 需要运行 Rust 检查：`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked` 的相关用例（至少 `tray` 相关测试）；不改动前端实现，若涉及共享行为则运行相应的既有前端 `windowActivity` 测试。
- 不得削弱既有测试或删除左键契约护栏。
- 不 push / tag / merge，交付方式由用户决定。

# 决策

- D1 保持托盘左键既有交互契约不变（用户已在前文确认），只修隐藏实现与文档一致性。
- D2 保留 `hide_main_window` 作为薄委托 helper（内部 macOS 先 `macos_tray_window::close_to_tray`，否则 `hide_main_to_tray`），与 `lib.rs` 关闭到托盘的委托方式一致，并让 `toggle_main_window` 不出现平台分支；不直接内联删除 helper。
- D3 不新增或修改能力 Spec：`tray-left-click-toggle` 现有规格已覆盖该行为，本次是使其实现符合规格。
- D4 README 按「修复后核对」处理：`README.md:88` 的一致声明在隐藏改走关闭到托盘的同一路径后应成立；若仍有措辞与实现不符则只做最小修正，不扩大文档范围。

# Open questions

（无。）

# 验收示例

- A1: 托盘左键隐藏路径委托上游实现：`src-tauri/src/tray.rs` 的 `hide_main_window` 不再自行 `window.hide()`，而是调用 `hide_main_to_tray`（从而隐藏前 `save_window_state_before_exit` 落盘、隐藏后发送 `main-window-visibility-changed`，并保留 Windows skip taskbar 与 macOS `apply_tray_policy(app, false)`）；`toggle_main_window` 在「主窗口可见且未最小化」时仍走该隐藏路径。
- A2: macOS 全屏处理：`hide_main_window` 在 macOS 上优先调用 `macos_tray_window::close_to_tray`；主窗口全屏时由该路径先退出全屏 Space，再在退出完成回调中调用 `hide_main_to_tray` 隐藏，之后通过既有显示路径恢复全屏；非全屏或 `close_to_tray` 返回 false 时回退到 `hide_main_to_tray`。
- A3: 左键交互契约与既有护栏不退化：可见且未最小化时左键隐藏，隐藏或最小化时左键显示并聚焦，面板已弹出时左键先收起面板，左键不弹菜单，连续点击稳定往返；既有 `tray_left_click_never_opens_the_menu` 等测试保持通过，并新增回归护栏测试锁定隐藏路径委托与过期副本已移除。
- A4: `README.md:85-90` 的托盘左键描述与修复后的实现一致（「隐藏与显示时的处理与『关闭到托盘』『打开主界面』一致」成立，或按需做最小修正）；`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings` 与相关 `cargo test --locked` 用例通过。
