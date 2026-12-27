# 目标

按上游同步质量审查报告 §3.2/§3.3 完成剩余后端与相关注释清理：L-16–L-24、L-33（L-33 保持现状）。

- L-16：`src-tauri/src/commands/misc.rs::is_portable_mode` 恢复上游行为（`current_exe()` 失败返回 `false`），保留本地 `is_portable() -> bool` 并返回 `Ok(is_portable())`。
- L-17：删除 `src-tauri/src/commands/settings.rs` 第 1 行 `#![allow(non_snake_case)]` 及空行。
- L-18：删除 `src-tauri/src/services/provider/live.rs` 测试模块中 8 行无主文档注释（2088–2096）。
- L-19：删除只有测试调用的死函数 `sanitize_claude_settings_for_live` 与其测试；改用针对 `ClaudeProjection::of` 的断言验证 `connectivityTest` 不会写入 live Claude 配置（若现有测试结构允许）。
- L-20：恢复 `periodic_backup_if_needed` 清理 `stream_check_logs` 旧行（保留本地最小 SQL 实现，不恢复整个 DAO 模块），并把备份保留策略测试断言改回 `stream_logs = 0`。
- L-21：删除 `src-tauri/src/database/mod.rs` 模块树文档中已删除的 `dao/stream_check.rs` 行。
- L-22：在 `src-tauri/src/commands/tool_discovery.rs` 的 Windows 专用 `allow(dead_code)` 旁注明“上游修复后删除”。
- L-23：`src-tauri/src/database/schema.rs` 三处测试注释去掉 `v24`/`v25` 具体版本号，改为“已是最新版本的库重跑迁移必须是 no-op”。
- L-24：删除 `src-tauri/src/database/backup/tests.rs` 末尾两个永久 `#[ignore]` 的 perf 基准（`perf_backup_export_import_paths`、`perf_import_phases`），避免占用上游测试文件冲突面；报告允许“移到 benches/ 或删除”。
- L-33：保持 `ci.yml` 的 WSL2 `continue-on-error` 与 `macos-15-intel` 现状，不改代码，仅记录处置决定。

# 背景

- 报告与证据：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` L-16–L-24、L-33；`evidence/review-backend.md` B-06–B-14。
- 用户授权自动完成剩余报告项，验收通过后自动进入下一个 change。

# 范围

## Source coverage

| 来源条目 | 需要保留的内容 | 验收 ID | 覆盖状态 |
| --- | --- | --- | --- |
| S1：L-16（B-06） | `is_portable_mode` 委托 `is_portable()`，路径错误时返回 `false` | A1 | covered |
| S2：L-17（B-07） | 删除 `settings.rs` 文件级 `#![allow(non_snake_case)]` | A2 | covered |
| S3：L-18（B-08） | 删除 `live.rs` 无主文档注释 2088–2096 | A3 | covered |
| S4：L-19（B-09） | 删除 `sanitize_claude_settings_for_live` 及自身测试，保留/改写成白名单投影断言 | A3 | covered |
| S5：L-20（B-10） | 恢复旧 `stream_check_logs` 清理（`DELETE ... WHERE tested_at < ?1`），断言改回 `0` | A4 | covered |
| S6：L-21（B-11） | 删除 `database/mod.rs` 模块树中的 `stream_check.rs` 行 | A5 | covered |
| S7：L-22（B-12） | 在 Windows `allow(dead_code)` 旁加“上游修复后删除”注释 | A6 | covered |
| S8：L-23（B-13） | 三处 schema 测试注释改为不写版本号 | A7 | covered |
| S9：L-24（B-14） | 删除两个永久 ignore 的 perf 基准 | A8 | covered |
| S10：L-33 | 保持现状并记录处置决定 | A9 | covered（无代码改动） |

## 目录结构

### 修改
- `src-tauri/src/commands/misc.rs`
- `src-tauri/src/commands/settings.rs`
- `src-tauri/src/services/provider/live.rs`
- `src-tauri/src/database/backup.rs`
- `src-tauri/src/database/backup/tests.rs`
- `src-tauri/src/database/mod.rs`
- `src-tauri/src/commands/tool_discovery.rs`
- `src-tauri/src/database/schema.rs`

### 明确不建
- 不恢复 `src-tauri/src/services/stream_check.rs` 或 `dao/stream_check.rs` 模块；不修改 `.github/workflows/ci.yml`（L-33 保持）。
- 不改前端、locale、测试以外业务逻辑。

# 非目标

- 不处理其他 L 项或流程改进项（另开后续 change）。
- 不为 L-24 新建 benches 设施；直接删除 fork 追加的永久 ignore perf 基准。

# 约束

- Rust 检查使用共享缓存：`CARGO_TARGET_DIR=/Users/tune/Downloads/ccs/cc-switch/src-tauri/target cargo ...`；运行 `cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings`、相关 `cargo test --locked --lib ... -- --test-threads=4`。
- 变更不改变 `stream_check_logs` 表结构与备份表清单；仅恢复旧行保留清理与测试断言。
- 只改上述后端文件，不修改其他文件。

# 决策

- D1 L-20 采用在 `backup.rs` 本地实现最简 `cleanup_old_stream_check_logs`（与上游 DAO 同 SQL），不恢复整个 DAO 模块。
- D2 L-24 直接删除两个永久 ignore perf 基准，不新增 benches 目录。
- D3 L-19 删除 sanitizer；若 `ClaudeProjection::of` 断言引入额外复杂度，则只删除死函数与自身测试并在验证说明中记录。
- D4 L-33 保持现状，仅记录处置决定。

# Open questions

（无。用户已授权自动完成并按报告优先级连续执行。）

# 验收示例

- A1: `misc.rs` 中 `is_portable()` 用 `unwrap_or(false)` 风格处理 `current_exe()` 失败，`is_portable_mode` 返回 `Ok(is_portable())`；存在/不存在 `portable.ini` 行为与原实现一致。
- A2: `commands/settings.rs` 首行不再有 `#![allow(non_snake_case)]`。
- A3: `live.rs` 不再包含 `sanitize_claude_settings_for_live` 与 8 行无主注释；测试模块仍验证 live Claude 配置不泄漏内部字段（或删除该孤立测试）。
- A4: `periodic_backup_if_needed` 会删除超过 7 天的 `stream_check_logs`；`startup_defers_cleanup_to_maintenance_even_when_auto_backup_disabled` 断言 `stream_logs == 0` 通过。
- A5: `database/mod.rs` 模块树不再列出 `dao/stream_check.rs`。
- A6: `tool_discovery.rs` Windows allow 旁有“上游修复后删除”中文旁注。
- A7: `schema.rs` 三处注释不写 `v24`/`v25`，改为不写具体版本号。
- A8: `backup/tests.rs` 不再包含 `perf_backup_export_import_paths` / `perf_import_phases`。
- A9: L-33 处置记录在验证说明中（`ci.yml` 未改动）。
