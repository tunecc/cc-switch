# 目标

修复上游同步质量审查报告 M-03：fork 在 `tray_panel.rs` 自建的 `panel_visible()` 只看 `window.is_visible()`，与上游面板的「延迟显示（`PENDING_REVEAL`）/ 失焦宽限（`BLUR_CLICK_GRACE`）」判定不一致，导致面板开着或刚失焦收起时左键错误切换主窗口。复用上游 `is_panel_active` 与失焦宽限，删除只看 `is_visible()` 的重复判定，使左键「面板已弹出先收起面板、不切主窗口」的契约成立。

# 背景

- 审查报告：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` §3.1 M-03（`report.md:103-108`）、§10 第 5 条（`report.md:557`）、§11（`report.md:566`）；证据 `evidence/review-backend.md` B-02（`:93-101`）。
- 现状：fork `src-tauri/src/tray_panel.rs:470-478` 新增 `panel_visible(app)` 只看 `window.is_visible()`；上游同文件 `is_panel_active(app)`（`:746-751`）= `PENDING_REVEAL || is_visible`；`BLUR_CLICK_GRACE`（`:55-56`）与 `toggle()`（`:702-716`）在 300ms 内把点击当作「关面板」直接返回。
- fork `src-tauri/src/tray.rs:3711-3719` 的面板样式左键分支在调用 `toggle()` 前用 `panel_visible()` 判断：`panel_visible == false` 时走 `toggle_main_window()`。
- 两处语义漂移（B-02）：（1）面板打开时点托盘图标，失焦先把它藏掉，fork 判定 `is_visible()` 已是 false → 走 `toggle_main_window()`，结果「面板关掉 + 主窗口被切换」，上游 `toggle()` 的 300ms 宽限被绕过；（2）右键刚弹出、`PENDING_REVEAL=true` 而窗口尚未显示的窗口期（最长 600ms）内左键，同样被判成「面板关着」→ 切主窗口，随后面板照常显示。
- 现有规格：`docs/comet/specs/tray-left-click-toggle/spec.md`「面板已弹出时左键先收起面板」场景已要求面板收起且主窗口可见性保持不变；本次使实现符合既有规格。

# 范围

## Source coverage

覆盖边界：审查报告 §3.1 M-03 与 B-02 证据、建议；§10 第 5 条与 §11 的验证限制说明。报告其余问题不在本 change 范围内。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：报告 §3.1 M-03 证据与影响（`report.md:105-107`） | complete | fork `panel_visible()` 只看 `is_visible()`；上游 `is_panel_active` 为 `PENDING_REVEAL || is_visible` 并有 300ms 失焦宽限；`tray.rs` 左键先用 `panel_visible()` 再调 `toggle()`；影响：面板开着点图标时失焦先藏掉，fork 判定面板关着→面板关掉 + 主窗口被切换，违背注释承诺 | 现有 `docs/comet/specs/tray-left-click-toggle/spec.md`「面板已弹出时左键先收起面板」场景；行为细则见本 brief | A1、A2、A3 | covered | 当前有效缺陷 |
| S2：报告 §3.1 M-03 建议（`report.md:108`）及 B-02（`review-backend.md:99-101`） | complete | 复用上游 `is_panel_active`（开成 `pub(crate)`）或在 `tray_panel` 内新增 `left_click(app, rect)` 把「是否算收起」判断连同宽限逻辑封进去；不要另写只看 `is_visible()` 的 helper；覆盖两个窗口期（失焦宽限、PENDING_REVEAL） | 本 brief 验收项 A1、A2 | A1、A2 | covered | 采用 D1 封装方案 |
| S3：报告 §10 第 5 条（`report.md:557`） | complete | M-03 托盘面板判定：改一处实现与若干测试 | 本 brief 验收项 A1–A3 | A1、A2、A3 | covered | 用户选定当前处理 |
| S4：报告 §11 已知限制（`report.md:566`） | complete | M-03 运行时症状未实机验证，结论基于代码分叉与上游注释 | — | — | background | 验证限制说明 |

## 目录结构

### 修改

- `src-tauri/src/tray_panel.rs`：删除 fork 新增的 `panel_visible()`（只看 `is_visible()`）；新增 `pub fn consume_left_click(app: &AppHandle) -> bool`（面板样式下左键点击判定与收面板动作）：复用上游 `is_panel_active`（`PENDING_REVEAL || is_visible`）与 `LAST_BLUR_HIDE` / `BLUR_CLICK_GRACE`；`active` 时调用 `hide_panel(app)` 收起（含延迟显示窗口期），返回 `active || just_blurred` 表示这一击已被面板消费；否则返回 false 交回调用方切换主窗口。可提取纯谓词以便单测。上游 `toggle()`（右键）与 `is_panel_active`（`notify_changed`）语义保持。
- `src-tauri/src/tray.rs`：面板样式左键分支改用 `tray_panel::consume_left_click(app)`，返回 false 才 `toggle_main_window(app)`；右键仍走 `tray_panel::toggle(app, rect)`；`uses_native_menu()` 分支保持不变。
- `src-tauri/src/tray_panel.rs` 的测试模块（及/或 `src-tauri/src/tray/tests.rs`）：新增回归测试，覆盖左键决策谓词（active / just_blurred 组合）与源码护栏（无 `panel_visible`、tray 使用 `consume_left_click`、`is_panel_active` 含 `PENDING_REVEAL`/`is_visible`、消费逻辑含 `BLUR_CLICK_GRACE`/`hide_panel`）。

### 明确不建

- 不改上游 `toggle()` 的右键行为、`notify_changed` 的节流/活跃判定、`hide_window`/`did_hide`/`show_at`/`reveal` 流程。
- 不改 `tray-left-click-toggle` 能力 Spec（既有「面板已弹出时左键先收起面板」场景已覆盖，本次使其实现符合规格）。
- 不处理 M-02（已在独立 change `fix-haiku-one-m-quick-switch` 完成）及其他报告条目。

# 非目标

- 不改变右键行为、原生菜单样式下左键切换主窗口、左键不弹菜单等既有契约。
- 不调整面板 UI、布局、额度刷新、轻量模式下窗口销毁逻辑。
- 不实机验证 macOS/Windows 托盘事件时序（作为已知限制如实登记）。

# 约束

- 本 change 只修 M-03 的托盘面板左键判定、删除重复 helper 与补测试。
- 需要运行 `cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings` 与相关 `cargo test --locked --lib` 用例（至少 `tray` 相关测试）；不得削弱既有测试。
- 不 push / tag / merge，交付方式由用户决定。

# 决策

- D1 采用 B-02 的第二种封装：在 `tray_panel` 内新增 `consume_left_click(app)`，把「面板是否活跃（复用上游 `is_panel_active`）」与「刚失焦收起宽限（`LAST_BLUR_HIDE` + `BLUR_CLICK_GRACE`）」一起封进去并执行收面板，`tray.rs` 只根据返回值决定是否切换主窗口；不另写只看 `is_visible()` 的 helper。
- D2 `panel_visible()` 直接删除，不在其它地方保留别名。
- D3 右键路径 `toggle()` 不改，继续由上游实现处理可见性判断与失焦宽限；本 change 只修 fork 左键分支的定制语义。

# Open questions

（无。）

# 验收示例

- A1: `src-tauri/src/tray_panel.rs` 不再存在只判断 `window.is_visible()` 的 `panel_visible`；左键判定复用上游 `is_panel_active`（`PENDING_REVEAL || is_visible`）与 `BLUR_CLICK_GRACE`：面板可见或处于延迟显示窗口期时左键收起面板且不切换主窗口；面板刚因失焦收起（300ms 内）时同一击只消费为关面板、不切换主窗口；面板未开且无失焦宽限时返回 false 交回切换主窗口。
- A2: `src-tauri/src/tray.rs` 面板样式左键分支调用 `tray_panel::consume_left_click(tray.app_handle())`，仅在返回 false 时调用 `toggle_main_window`；右键仍调用 `tray_panel::toggle(app, rect)`；原生菜单样式左键切换主窗口、左键不弹菜单的既有契约与对应护栏测试保持；上游 `toggle` 与 `is_panel_active` 语义未被改写。
- A3: 新增回归测试覆盖左键决策谓词组合（active / just_blurred 的四种组合）与源码护栏（`tray.rs` 使用 `consume_left_click` 且不含 `panel_visible`、`is_panel_active` 含 `PENDING_REVEAL` 与 `is_visible`、消费逻辑含 `BLUR_CLICK_GRACE` 与 `hide_panel`）；`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings` 与相关 `cargo test --locked --lib tray` 通过。
