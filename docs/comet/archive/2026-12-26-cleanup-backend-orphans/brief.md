# 目标

按上游同步质量审查报告 §3.1 M-04 与 M-05 做后端清理：删除不参与编译的 821 行孤儿文件 `src-tauri/src/services/stream_check.rs`；删除 `src-tauri/src/proxy/error.rs` 的三处 `#[allow(dead_code)]` 与失效注释，以及 `src-tauri/src/proxy/http_client.rs` 的一处 `#[allow(dead_code)]` 与失效注释。不改任何生产逻辑。

# 背景

- 审查报告：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` §3.1 M-04（`report.md:110-115`）、§3.1 M-05（`report.md:117-122`）、§10 第 4 条（`report.md:556`）。
- 现状 M-04：`src-tauri/src/services/stream_check.rs` 共 821 行，与上游 v4.0.62 逐字节相同（`git diff v4.0.62^{} HEAD -- src-tauri/src/services/stream_check.rs` 无差异），但 `src-tauri/src/services/mod.rs` 没有 `pub mod stream_check;`，全仓库仅该文件自身名为 `stream_check`（`database` 中 `stream_check_logs` 表结构与备份/测试属于数据库层，不是该服务实现）；每次同步都白白合并一个不参与构建的文件。
- 现状 M-05：
  - `src-tauri/src/proxy/error.rs:218-219` 注释称“fork: stream_check 可达链已移除，分类函数仅供上游孤儿服务/后续接线使用”，`:236`、`:274` 各有一处 `#[allow(dead_code)]`；实际上游 v4.0.48 `45ed28180` 已带入调用方 `src-tauri/src/proxy/forwarder/send.rs:196-201`（`is_stale_system_proxy_refusal` 使用 `classify_reqwest_error` / `NetworkErrorKind::Refused`）。
  - `src-tauri/src/proxy/http_client.rs:430-432` 注释称“仅孤儿文件 services/stream_check.rs 调用，在 fork 构建里没有调用方”，并加 `#[allow(dead_code)]`；实际上游 v4.0.40 `dce5608be` 已带入调用方 `src-tauri/src/usage_script.rs:302`（`no_redirect_for_url`）。
- 影响：allow 现在压不住任何告警，未来上游若移除调用方 fork 不会出现 dead_code 警告；注释误导下一轮同步继续维护“孤儿”叙事。M-05 建议与 M-04 一起做。

# 范围

## Source coverage

覆盖边界：审查报告 §3.1 M-04、M-05 条目与 §10 第 4 条中 M-04/M-05 的打包建议。报告同条目的 L-16–L-19 及相邻 L-20/L-21 不在本 change 范围内。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：报告 §3.1 M-04（`report.md:110-115`） | complete | `services/stream_check.rs` 是与上游逐字节相同的 821 行孤儿文件，`services/mod.rs` 无模块声明，不参与编译；fork 移除 stream_check 链路时删了命令与 DAO 留下服务实现；建议删除文件，“表结构保留”不需要保留服务实现 | 无独立 Spec，行为见本 brief 验收项 | A1、A3 | covered | 当前有效问题 |
| S2：报告 §3.1 M-05（`report.md:117-122`） | complete | `proxy/error.rs:218-219`、`:236`、`:274` 三处 allow 与“仅供上游孤儿服务”注释失效（实际调用方 `proxy/forwarder/send.rs:196-201`）；`proxy/http_client.rs:430-432` allow 与“没有调用方”注释失效（实际调用方 `usage_script.rs:302`）；建议删除三处 allow 与两段注释，配合 M-04 一起做 | 本 brief 验收项 A2、A3 | A2、A3 | covered | 当前有效问题 |
| S3：报告 §10 第 4 条（`report.md:556`） | complete | M-07（已完成）与 M-04 / M-05 / L-16–L-19 后端清理打包一个 change，减少与上游冲突面 | 本 brief 验收项 A1–A3 | A1、A2、A3 | covered | 用户本轮指定 M-04 与 M-05；L-16–L-19 不在范围内 |
| S4：报告 §4.5（`report.md:257`） | complete | 除 `services/stream_check.rs` 外没有未声明的 `.rs` 文件 | — | — | background | 说明该文件是唯一未声明模块 |
| S5：报告 L-20 / L-21（`report.md:216-217`） | complete | `stream_check_logs` 表旧行清理断言与 `database/mod.rs` 模块树注释仍列已删 `dao/stream_check.rs` | — | — | out-of-scope | 不在 M-04/M-05 范围，另开 change |

## 目录结构

### 删除

- `src-tauri/src/services/stream_check.rs`：整个孤儿服务实现文件（821 行）。

### 修改

- `src-tauri/src/proxy/error.rs`：删除 `NetworkErrorKind` 上方的 `// fork: stream_check 可达链已移除...` 注释与 `#[allow(dead_code)]`（`:218-219`），删除 `classify_error_chain` 上方 `#[allow(dead_code)]`（`:236`）与 `classify_reqwest_error` 上方 `#[allow(dead_code)]`（`:274`）；枚举、函数实现与 `#\[cfg(test)]` 测试保持不变。
- `src-tauri/src/proxy/http_client.rs`：删除 `no_redirect_for_url` 上方的 `// fork：该 helper 仅供孤儿文件 services/stream_check.rs...` 两行注释与 `#[allow(dead_code)]`（`:430-432`）；函数实现保持不变。

### 明确不建

- 不改 `src-tauri/src/services/mod.rs`（不新增 `stream_check` 模块声明）。
- 不删除、不修改 `stream_check_logs` 相关数据库 schema / backup / backup 测试（M-04 明确“表结构保留”），不处理 L-20、L-21。
- 不改 `proxy/forwarder/send.rs`、`usage_script.rs` 的调用方逻辑，不重构 `proxy/error.rs` 或 `proxy/http_client.rs` 的其他代码。
- 不处理 L-16–L-19 或报告其余条目。

# 非目标

- 不移除 `stream_check_logs` 表结构或做一次性清空。
- 不清理其他 `#[allow(dead_code)]` 或其它孤儿文件。
- 不改变错误分类与 `no_redirect_for_url` 的运行时行为。

# 约束

- 本 change 只做 M-04 文件删除与 M-05 allow/注释删除。
- 需要运行 `cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings`（确认删除 allow 后无 dead_code 告警）与相关 `cargo test --locked --lib`（至少 `proxy` 与 `usage_script` 相关测试）；不得削弱既有测试。
- 不 push / tag / merge，交付方式由用户决定。

# 决策

- D1 M-04 与 M-05 合并为一个 change：报告 §10 第 4 条明确将后端清理打包一个 change，且 M-05 的注释直接依赖 M-04 的“孤儿文件”叙事，一起做可同时消除死文件与死 allow。
- D2 仅删除孤儿服务实现文件；保留 `stream_check_logs` 表结构及数据库备份/测试逻辑。
- D3 删除 allow/注释后不改生产代码，用真实调用方与 `cargo clippy -- -D warnings` 验证没有新增 dead_code 警告。

# Open questions

（无。）

# 验收示例

- A1: `src-tauri/src/services/stream_check.rs` 已从工作树删除；`src-tauri/src/services/mod.rs` 无 `stream_check` 模块声明；`src-tauri/src` 中不存在对 `stream_check` 模块的引用（仍有 `database` 层的 `stream_check_logs` 表结构与备份/测试，未被改动）；`stream_check_logs` 表结构保留。
- A2: `src-tauri/src/proxy/error.rs` 中三处 `#[allow(dead_code)]` 与 `// fork: stream_check...` 注释已删除；`src-tauri/src/proxy/http_client.rs` 中 `#[allow(dead_code)]` 与“仅供孤儿文件 services/stream_check.rs...”注释已删除；`classify_reqwest_error`、`NetworkErrorKind`、`no_redirect_for_url` 实现与调用方（`proxy/forwarder/send.rs`、`usage_script.rs`）保持不变；`src-tauri/src/proxy` 下不再有 `allow(dead_code)`。
- A3: `cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings` 通过（无 dead_code 告警），相关 `cargo test --locked --lib`（`proxy` 与 `usage_script` 相关模块）通过；diff 仅为删除 `stream_check.rs` 与修改 `proxy/error.rs`、`proxy/http_client.rs`。
