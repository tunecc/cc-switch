# 目标

修复上游同步质量审查报告 M-07：把 v3.20.4-2 中 fork 写的 3 个 Gemini 第二官网识别 Packycode 单测补回 `src-tauri/src/services/provider/gemini_auth.rs` 的测试模块，恢复 fork 功能 `website_url_2` 参与 Packycode 识别的直接测试覆盖；不改生产逻辑。

# 背景

- 审查报告：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` §3.1 M-07（`report.md:132-136`）、§10 第 4 条（`report.md:556`）与第 8 条（`report.md:560`）。
- 现状：v3.20.4-2 的 `src-tauri/src/services/provider/gemini_auth.rs:160-185` 有 fork 写的 3 个测试：`detects_packycode_from_second_website_url`、`second_website_url_with_packyapi_keyword_also_matches`、`unrelated_second_website_url_stays_generic`。上游提交 `fb5645370`（2026-09-27）重写该文件，v4.0.1 轮冲突解决后测试消失，v4.0.1-1 与当前 HEAD 的 `gemini_auth.rs` 均无测试模块。
- 生产逻辑仍在：`src-tauri/src/services/provider/gemini_auth.rs:68-72` 仍检查 `provider.website_url_2` 是否包含 Packycode 关键词并返回 `GeminiAuthType::Packycode`；当前文件共 104 行，没有 `#[cfg(test)] mod tests`。
- 影响：fork 功能失去全部直接测试覆盖，43 轮验证报告无一发现。

# 范围

## Source coverage

覆盖边界：审查报告 §3.1 M-07 证据、影响与建议前半句（补回 3 个测试）；建议后半句属于同步流程规格改进，归入报告 §10 第 8 条的流程改进范围。报告其余问题不在本 change 范围内。

| 来源条目与位置 | 读取状态 | 需要保留的内容 | Spec 位置 | 验收 ID | 覆盖状态 | 理由或替代关系 |
| --- | --- | --- | --- | --- | --- | --- |
| S1：报告 §3.1 M-07 证据（`report.md:133-134`） | complete | v3.20.4-2 的 `gemini_auth.rs:160-185` 有 3 个 fork 测试；上游 `fb5645370` 重写该文件后，v4.0.1 轮冲突解决使测试消失；被测生产逻辑 `gemini_auth.rs:68`（第二官网链接参与 Packycode 识别）仍在 | 无独立 Spec，行为见本 brief 验收项 | A1、A2 | covered | 当前有效缺陷 |
| S2：报告 §3.1 M-07 影响与建议（`report.md:135-136`） | complete | fork 功能失去全部直接测试覆盖；建议把 3 个测试补回 `gemini_auth.rs` 的测试模块；同步规格增加“fork 自己的测试文件/测试段在冲突解决前后逐段对照” | 本 brief 验收项 A1、A2 | A1、A2 | covered | 测试恢复在本 change；流程规格改动见非目标 |
| S3：报告 §10 第 4 条（`report.md:556`） | complete | M-07 补回 3 个单测；报告建议与后端清理打包以减少冲突面 | 本 brief 验收项 A1–A3 | A1、A2、A3 | covered | 用户本轮只指定 M-01 与 M-07，后端清理（M-04/M-05/L-16–L-19）另开 change |
| S4：报告 §10 第 8 条（`report.md:560`） | complete | 同步流程改进（逐段对照 fork 测试）属于流程/规格项 | — | — | background | 不作为本 change 范围 |

## 目录结构

### 修改

- `src-tauri/src/services/provider/gemini_auth.rs`：在文件末尾新增 `#[cfg(test)] mod tests`，按 v3.20.4-2 原文恢复 3 个测试（`detects_packycode_from_second_website_url`、`second_website_url_with_packyapi_keyword_also_matches`、`unrelated_second_website_url_stays_generic`）及所需 helper/import，适配当前 `Provider::with_id` 与 `website_url_2` API。

### 明确不建

- 不修改 `gemini_auth.rs` 的生产识别逻辑、关键词表或 `website_url_2` 判断。
- 不改动上游已有测试或其他 provider 测试。
- 不修改同步流程/规格文档（报告 §10 第 8 条）。
- 不处理 M-01（已在独立 change `fix-claude-stack-advanced` 完成）及其他报告条目。

# 非目标

- 不实现“fork 测试逐段对照”的同步流程规则（报告 §10 第 8 条）。
- 不重构 Gemini 认证识别逻辑，不新增 `website_url_2` 之外的行为。
- 不做报告建议的后端清理打包（M-04/M-05/L-16–L-19）。

# 约束

- 本 change 只补回 M-07 的 3 个测试及必要 imports/helper。
- 需要运行 `cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings` 与相关 `cargo test --locked --lib` 用例（至少 `services::provider::gemini_auth`）；不得削弱既有测试。
- 不 push / tag / merge，交付方式由用户决定。

# 决策

- D1 在 `gemini_auth.rs` 文件内新增 `#[cfg(test)] mod tests`，测试名、输入与断言沿用 v3.20.4-2 原文；仅按当前 `Provider::with_id(id, name, settings_config, website_url)` 与 `website_url_2` 字段调整构造方式。
- D2 仅在测试模块内新增 helper 构造 provider，不抽公共测试工具，不改生产代码。
- D3 报告 §3.1 M-07 建议后半句（同步规格增加逐段对照）归入 §10 第 8 条的流程改进，不在本 change 实施。

# Open questions

（无。）

# 验收示例

- A1: `src-tauri/src/services/provider/gemini_auth.rs` 的测试模块包含原名 3 个测试：`detects_packycode_from_second_website_url`、`second_website_url_with_packyapi_keyword_also_matches`、`unrelated_second_website_url_stays_generic`，分别断言第二官网链接命中 Packycode、第二官网链接含 `packyapi` 关键词命中 Packycode、无关第二官网链接仍返回 `Generic`；断言与 v3.20.4-2 一致。
- A2: `cargo test --locked --lib services::provider::gemini_auth` 新恢复的 3 个测试全部通过，生产逻辑 `website_url_2` 检查保持未改；`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo clippy --locked --all-targets -- -D warnings` 通过。
- A3: diff 仅涉及 `gemini_auth.rs` 的测试模块（新增测试），无生产逻辑改动、无既有测试削弱或删除。
