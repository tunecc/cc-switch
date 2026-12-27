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
- 完成时间: 2026-12-27T04:11:15.968Z
- 摘要: A1–A7 全部通过；常驻脚本真实判定与非零失败路径经验证，配置/私钥/测试/locale 不变量与独立复算一致，文档与 CI 结论齐备，前端门禁全绿，无越界改动。

## 验收

| 编号 | 结果 | 来源 | 验收项 | 原因 |
| --- | --- | --- | --- | --- |
| A1 | passed | brief.md | A1: `scripts/sync-invariants.py` 存在可执行逻辑（非纯打印），在当前 `main` 运行退出 0；`python3 -m py_compile scripts/sync-invariants.py` 通过；脚本不依赖第三方包。 | 常驻脚本仅标准库、真实判定逻辑、退出码生效；默认退出 0，负向参数退出 2/1；py_compile 通过。 |
| A2 | passed | brief.md | A2: 脚本实际校验并报告：上游 `prev..target` 删除/重命名文件处置（`table.tsx` allowlist 生效且陈旧条目失败）、fork 测试文件清单（23 个已登记，未登记新增失败）、`gemini_auth.rs` 3 个 Packycode 测试与 `tray/tests.rs` 左键契约测试段存在；清单文件与脚本均存在于 `scripts/`。 | 上游删除/重命名文件处置、table.tsx allowlist 及陈旧失败、23 个 fork 测试文件与 5 个关键测试段均校验，负向注入命中失败分支。 |
| A3 | passed | brief.md | A3: 脚本校验 fork-only locale 键：当前 en 叶键 − `v4.0.62` en 叶键 与 `FORK_ONLY_LOCALE_KEYS` 精确相等（当前 105/105），清单键有源码字面量引用或属于登记的 5 个动态 `connectivityTest.*` 键；`de`/`ko`/`ru`/`tr` 无 fork-only 键。 | en−v4.0.62=105 与 FORK_ONLY_LOCALE_KEYS 一致；100 字面量引用+5 动态；de/ko/ru/tr 无泄漏。 |
| A4 | passed | brief.md | A4: 脚本校验配置与同步方式并输出差异行数：`Cargo.toml` +3/−6、`ci.yml` +21/−2、`release.yml` +125/−809 相对 `v4.0.62` 与清单一致；`Cargo.toml` 含 `codegen-units = 1`、`repository = "https://github.com/tunecc/cc-switch"` 且无 `tauri-plugin-updater`；`ci.yml` 含 `macos-15-intel`、`schedule:`、`workflow_dispatch:` 与 5 处 `continue-on-error: true`；`release.yml` 含 fork 仓库守卫与 `-N` tag 守卫；`v4.0.62..HEAD` 无 merge 提交；`HEAD` 代码路径无冲突标记，并输出历史冲突标记提交 `N/M` 准确计数。 | 配置差异基线 +3/-6、+21/-2、+125/-809 一致；Cargo/CI/release 护栏满足；零 merge；HEAD 零冲突标记、历史 146/317 与独立复算一致。 |
| A5 | passed | brief.md | A5: `docs/comet/specs/upstream-sync/spec.md` 写入 M-06/M-09/M-10/M-11/M-12 要求：禁止 merge/cherry-pick、任何触碰上游内容提交的 replay-map/保真证据、配置差异变化即报、三类负向检查、交集文件逐个审阅、Verify 独立执行与 `new`/`rerun`/`reused` 分别统计、验收表数字由命令输出生成、上一轮已知限制转下一轮必查、发 tag 前 Windows CI、失败/超时/排除不计通过、历史冲突标记欠账与固定计数；`docs/HOW_TO_REBASE_UPSTREAM.md` §2/§3/§4.33 同步记录。 | spec 与 HOW_TO §2/§3/§4/§4.33 完整覆盖 M-06/M-09–M-12 各项要求。 |
| A6 | passed | brief.md | A6: 文档明确记录 `ci.yml` 评估结论（保留上游 `schedule:`/`workflow_dispatch:`，不恢复旧裁剪）、`v4.0.51-1` `codegen-units = 16` 历史异常与当前保持 1；README 的 CI 边界描述与当前 `ci.yml` 差异一致（含 README 基线浅取步骤）。 | HOW_TO §4.33 与 spec 记录 CI 评估结论（保留上游 schedule/workflow_dispatch）与 v4.0.51-1 codegen-units=16 历史异常；README CI 边界一致。 |
| A7 | passed | brief.md | A7: `tests/config/readmeParity.test.ts` 注释写 `frontend`/`readme-parity`；`docs/HOW_TO_REBASE_UPSTREAM.md` 当前差异表 backup.rs 行准确描述保留 `cleanup_old_stream_check_logs(7)` 与已删除两个 `#[ignore]` 性能基准（L-20/L-24）；`pnpm exec vitest run`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip` 全通过，`git diff --check` 通过。 | readmeParity 注释已改 frontend/readme-parity；backup.rs 行已对齐 L-20/L-24；全量测试与四道门禁通过。 |

## 检查

| Agent 报告的检查 | 结果 | 执行与证据 | 验收项 | 执行原因 |
| --- | --- | --- | --- | --- |
| py-compile-sync-invariants | passed | 退出 0；临时 __pycache__ 已清理 | A1 | — |
| sync-invariants-default | passed | 退出 0；输出配置差异、删除处置、locale 105=100+5、测试文件 23、历史标记 146/317、merge 0 | A1, A2, A3, A4 | — |
| sync-invariants-negative | passed | --upstream-tag v9.9.9 退出 2；v4.0.60 退出 1 | A1 | — |
| negative-injection | passed | 内存负向注入 11 组均命中预期失败分支，未改动仓库 | A2, A3, A4 | — |
| independent-recompute | passed | 独立复算 locale 105、fork 测试 23、配置差异 +3/-6 +21/-2 +125/-809、merge 0、HEAD 0 标记、历史 146/317 一致 | A2, A3, A4 | — |
| full-vitest | passed | pnpm exec vitest run：429 文件 / 6253 用例全部通过 | A7 | — |
| typecheck-format-knip | passed | pnpm typecheck / format:check / knip 均退出 0 | A7 | — |
| diff-scope | passed | 修改 README/HOW_TO/spec/readmeParity 注释，新增 scripts 2 文件与 brief；无产品代码/locale/历史脚本/归档报告改动；git diff --check 干净 | A4, A7 | — |

- py-compile-sync-invariants · new
- sync-invariants-default · new
- sync-invariants-negative · new
- negative-injection · new
- independent-recompute · new
- full-vitest · new
- typecheck-format-knip · new
- diff-scope · new

### Builder 报告的证据

以下为 Builder 报告，不等同于 Runtime 检查凭据或独立验收结果。

- sync-invariants: passed — python3 scripts/sync-invariants.py 退出 0；输出配置差异 Cargo +3/-6、ci +21/-2、release +125/-809，locale 105/105，测试文件 23，HEAD 0 标记，历史标记 146/317
- sync-invariants-negative: passed — --upstream-tag v9.9.9 返回退出码 2 并输出 ERROR，证明非零失败路径
- py-compile: passed — python3 -m py_compile scripts/sync-invariants.py 通过（临时 __pycache__ 已清理）
- full-vitest: passed — pnpm exec vitest run：429 文件 / 6253 用例全部通过（119.68s）
- typecheck: passed — pnpm typecheck 通过
- format-check: passed — pnpm format:check 通过
- knip: passed — pnpm knip 通过
- diff-check: passed — git diff --check 通过；未触碰产品实现/locale/历史脚本/归档报告
- 已知限制: sync-invariants.py 未加入 GitHub Actions（依赖本地/同步轮上游 tag，按 HOW_TO 运行）；历史冲突标记扫描约 12 秒
- 已知限制: fork 测试段清单覆盖关键测试符号与全部 23 个 fork-only 测试文件，不是语言级全量 AST 清单；新增 fork-only 测试未登记会失败
- 已知限制: HOW_TO §4 历史同步轮次记录中保留当时 hidden/清理边界描述（历史记录不重写），当前差异表与 §4.33 为现行口径

## 阻塞项

- **user**: Verification passed; user acceptance is required before Archive. — next: `await-user`

## 风险与跳过的工作

- docs/comet/changes/harden-upstream-sync-invariants/comet-state.yaml 为 Comet 运行时状态 untracked，归档时随归档目录处理
- allowlist 生效路径在默认 v4.0.61..v4.0.62 区间不触发 table.tsx 删除，需非默认区间演练；已有单测式内存校验
- 源码引用判定为字面量正则近似；当前 105 键实测无假阳性
- 历史标记分母随 HEAD 前进变化；按设计不阻断，每轮准确输出
- HEAD 冲突标记只扫描代码路径不含 docs/scripts，与 spec 代码路径表述一致

## 之前的迭代

| 目标周期 | 迭代 | 尝试 | 结果 | 未解决项 | 摘要 | 完成时间 |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 1 | 1 | pass | — | A1–A7 全部通过；常驻脚本真实判定与非零失败路径经验证，配置/私钥/测试/locale 不变量与独立复算一致，文档与 CI 结论齐备，前端门禁全绿，无越界改动。 | 2026-12-27T04:11:15.968Z |



## 结论

A1–A7 全部通过；常驻脚本真实判定与非零失败路径经验证，配置/私钥/测试/locale 不变量与独立复算一致，文档与 CI 结论齐备，前端门禁全绿，无越界改动。
