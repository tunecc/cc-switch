---
generated_from_state_version: 6
---

# 验证

## 当前结果

- 结果: **验收通过，需要你确认**
- 验证情况: **已完成检查，但需要你确认验证结果**
- 目标周期: 1
- 迭代: 1
- 验证器尝试次数: 1
- 完成时间: 2026-12-26T16:28:13.930Z
- 摘要: H-01 修复完整且最小化：hide_main_window 已改为与「关闭到托盘」一致的薄委托（macOS 优先 macos_tray_window::close_to_tray，否则 hide_main_to_tray），toggle_main_window 左键契约与既有护栏未退化，README.md:88 的一致声明在修复后成立（无需改动），新增静态回归测试且全部自动检查独立执行通过。仅剩 brief 已如实登记的实机 GUI 与 Windows 平台验证限制。

## 验收

| 编号 | 结果 | 来源 | 验收项 | 原因 |
| --- | --- | --- | --- | --- |
| A1 | passed | brief.md | A1: 托盘左键隐藏路径委托上游实现：`src-tauri/src/tray.rs` 的 `hide_main_window` 不再自行 `window.hide()`，而是调用 `hide_main_to_tray`（从而隐藏前 `save_window_state_before_exit` 落盘、隐藏后发送 `main-window-visibility-changed`，并保留 Windows skip taskbar 与 macOS `apply_tray_policy(app, false)`）；`toggle_main_window` 在「主窗口可见且未最小化」时仍走该隐藏路径。 | 独立核对 tray.rs:4203-4213：hide_main_window 已删除旧的 window.hide()/set_skip_taskbar/apply_tray_policy 副本，改为薄委托 hide_main_to_tray(&window)（macOS 先试 close_to_tray）；上游 hide_main_to_tray(tray.rs:3876-3892) 保留 save_window_state_before_exit、window.hide()、emit(main-window-visibility-changed)、Windows skip taskbar 与 macOS apply_tray_policy(app,false)；toggle_main_window(4219-4230) 可见且未最小化分支仍调用 hide_main_window(app)。 |
| A2 | passed | brief.md | A2: macOS 全屏处理：`hide_main_window` 在 macOS 上优先调用 `macos_tray_window::close_to_tray`；主窗口全屏时由该路径先退出全屏 Space，再在退出完成回调中调用 `hide_main_to_tray` 隐藏，之后通过既有显示路径恢复全屏；非全屏或 `close_to_tray` 返回 false 时回退到 `hide_main_to_tray`。 | 独立核对 tray.rs:4203-4213 在 #[cfg(target_os = "macos")] 下先调用 macos_tray_window::close_to_tray(&window) 并在 true 时返回，否则回退 hide_main_to_tray，与 lib.rs:578-586 关闭到托盘路径一致；macos_tray_window.rs:102-153 close_to_tray 全屏时先退出全屏并监听 DidExitFullScreen，did_exit(87-99) 在 ExitThenHide 状态调用 hide_main_to_tray；show(156-177) 在 Hidden 状态恢复 set_fullscreen(true)。 |
| A3 | passed | brief.md | A3: 左键交互契约与既有护栏不退化：可见且未最小化时左键隐藏，隐藏或最小化时左键显示并聚焦，面板已弹出时左键先收起面板，左键不弹菜单，连续点击稳定往返；既有 `tray_left_click_never_opens_the_menu` 等测试保持通过，并新增回归护栏测试锁定隐藏路径委托与过期副本已移除。 | 独立核对 handle_tray_icon_event(tray.rs:3700-3728) 面板优先收起与左键不弹菜单分支未变，apply_tray_style 的 set_show_menu_on_left_click(false) 未变，toggle_main_window 可见性判定未变；tray/tests.rs 新增 tray_left_click_hide_reuses_close_to_tray_path 源码护栏并逐字保留 tray_left_click_never_opens_the_menu；实际运行 tray::tests 97 passed / 0 failed。 |
| A4 | passed | brief.md | A4: `README.md:85-90` 的托盘左键描述与修复后的实现一致（「隐藏与显示时的处理与『关闭到托盘』『打开主界面』一致」成立，或按需做最小修正）；`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings` 与相关 `cargo test --locked` 用例通过。 | 独立核对 README.md:85-90：修复后左键隐藏走 hide_main_to_tray/close_to_tray、显示走 show_main_window/reveal_main_window，README.md:88 的「隐藏与显示时的 Dock（macOS）、任务栏（Windows）处理与『关闭到托盘』『打开主界面』一致」成立，无需改动；独立执行 cargo fmt --check、cargo check --locked --all-targets、cargo clippy --locked --all-targets -- -D warnings、cargo test --locked --lib tray::tests 均 exit 0，git diff --check 无问题。 |

## 检查

| Agent 报告的检查 | 结果 | 执行与证据 | 验收项 | 执行原因 |
| --- | --- | --- | --- | --- |
| cargo fmt --check | passed | 独立验收在 worktree/src-tauri 实际执行 cargo fmt --check，exit 0（FMT_OK）。 | A4 | — |
| cargo check --locked --all-targets | passed | 独立验收以 CARGO_TARGET_DIR 指向主仓 target 实际执行，exit 0；macOS 目标下 hide_main_window 的 cfg(target_os = macos) + close_to_tray 分支参与编译。 | A1, A2, A4 | — |
| cargo clippy --locked --all-targets -- -D warnings | passed | 独立验收实际执行，exit 0，无告警。 | A1, A2, A4 | — |
| cargo test --locked --lib tray::tests -- --test-threads=4 | passed | 独立验收实际执行，exit 0：97 passed / 0 failed / 6100 filtered out；含新增 tray_left_click_hide_reuses_close_to_tray_path 与既有 tray_left_click_never_opens_the_menu。 | A3, A4 | — |
| git diff --check | passed | 独立验收实际执行，无空白/格式问题；diff 仅涉及 src-tauri/src/tray.rs 与 src-tauri/src/tray/tests.rs（+60/-8），README 核对后无需修改。 | A4 | — |

- cargo fmt --check · new
- cargo check --locked --all-targets · new
- cargo clippy --locked --all-targets -- -D warnings · new
- cargo test --locked --lib tray::tests -- --test-threads=4 · new
- git diff --check · new

### Builder 报告的证据

以下为 Builder 报告，不等同于 Runtime 检查凭据或独立验收结果。

- cargo fmt --check: passed — 在 worktree /Users/tune/Downloads/ccs/cc-switch/.worktrees/fix-tray-left-click-hide/src-tauri 执行 cargo fmt --check，退出码 0。
- cargo check --locked --all-targets: passed — 在 worktree src-tauri 以 CARGO_TARGET_DIR 指向主工作区 target 执行，退出码 0，编译通过。
- cargo clippy --locked --all-targets -- -D warnings: passed — 在 worktree src-tauri 执行，退出码 0，无警告。
- cargo test --locked --lib tray::tests -- --test-threads=4: passed — 在 worktree src-tauri 执行：97 passed, 0 failed, 0 ignored（6100 filtered out）；包含新增 tray_left_click_hide_reuses_close_to_tray_path（断言 hide_main_window 调 close_to_tray/hide_main_to_tray 且不含旧 window.hide()/set_skip_taskbar/apply_tray_policy；断言 hide_main_to_tray 保留 save_window_state_before_exit、可见性事件与平台处理；断言 toggle_main_window 仍走 hide/show 分支）和既有 tray_left_click_never_opens_the_menu。
- README 托盘左键描述核对（README.md:85-90）: passed — 修复后隐藏与显示分别复用 hide_main_to_tray / close_to_tray 与 show_main_window 路径，README.md:88 的「隐藏与显示时的 Dock（macOS）、任务栏（Windows）处理与『关闭到托盘』『打开主界面』一致」已成立，故 README 保持未改动；git diff 确认仅改 tray.rs 与 tray/tests.rs。
- 已知限制: 未在 macOS / Windows 真实设备进行 GUI 冒烟：全屏 Space 退出与恢复、隐藏前窗口大小位置落盘、前端 main-window-visibility-changed 事件的实际运行时表现基于代码委托复用与源码护栏测试，发布前建议人工实机验证。

## 阻塞项

- **user**: Verification passed; user acceptance is required before Archive. — next: `await-user`

## 风险与跳过的工作

- 未在 macOS / Windows 真实设备做 GUI 冒烟（全屏 Space 退出与恢复、窗口大小位置落盘、前端可见性事件刷新）；brief 与报告 §11 已如实登记，属于已声明的人工发布前验证，不阻断本次验收。
- 当前环境为 macOS，Windows 分支未编译运行；本次删除 hide_main_window 内旧 Windows 逻辑后，依赖未改动的上游 hide_main_to_tray 的 #[cfg(target_os = "windows")] set_skip_taskbar(true) 与既有 reveal_main_window，存在未实机验证的残余风险。
- 新增回归护栏为源码文本断言（include_str!），锁定结构约束而非运行时行为，后续函数签名变动需同步维护测试。
- close_to_tray 仅在主线程且能取到 ns_window 时接管；若托盘事件不在主线程会回退到直接 hide_main_to_tray，与 lib.rs 关闭路径一致且符合 brief A2 允许的回退语义。

## 之前的迭代

| 目标周期 | 迭代 | 尝试 | 结果 | 未解决项 | 摘要 | 完成时间 |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 1 | 1 | pass | — | H-01 修复完整且最小化：hide_main_window 已改为与「关闭到托盘」一致的薄委托（macOS 优先 macos_tray_window::close_to_tray，否则 hide_main_to_tray），toggle_main_window 左键契约与既有护栏未退化，README.md:88 的一致声明在修复后成立（无需改动），新增静态回归测试且全部自动检查独立执行通过。仅剩 brief 已如实登记的实机 GUI 与 Windows 平台验证限制。 | 2026-12-26T16:28:13.930Z |



## 结论

H-01 修复完整且最小化：hide_main_window 已改为与「关闭到托盘」一致的薄委托（macOS 优先 macos_tray_window::close_to_tray，否则 hide_main_to_tray），toggle_main_window 左键契约与既有护栏未退化，README.md:88 的一致声明在修复后成立（无需改动），新增静态回归测试且全部自动检查独立执行通过。仅剩 brief 已如实登记的实机 GUI 与 Windows 平台验证限制。
