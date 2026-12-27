# 目标

按上游同步质量审查报告 `docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` 完成流程改进项 M-06、M-09、M-10、M-11、M-12：把跨轮检查固化为常驻脚本与基线清单，同步规格与 HOW_TO 增加硬性护栏（上游删除/重命名文件去向、fork 测试文件/测试段、fork-only locale 键来历、禁止 merge 同步、独立验收与负向检查、历史冲突标记已知欠账、CI/配置差异报告），记录 `ci.yml` 触发裁剪评估结论与 `v4.0.51-1` `codegen-units` 历史异常，并修正上一轮验收发现的两处文档/注释遗留。

# 背景

- 报告 §3.2 M-06（`report.md:124-128`）、M-09（`report.md:141-151`）、M-10（`report.md:153-173`）、M-11（`report.md:175-180`）、M-12（`report.md:182-190`）；§8.5（`report.md:480`）。
- 此前 change 已完成全部 H/M 产品与清理项以及 L-01–L-33；本 change 是报告最后一批流程项。
- 当前 `main` 干净并已推送 `origin/main`（`47315d666`）。
- 主工作区本地存在上游 tag `v4.0.62` 与前一版 `v4.0.61`；CI 不运行本脚本，本地/同步轮验证时需先 `git fetch upstream --tags`。

# 范围

## Source coverage

| 来源条目与位置 | 读取状态 | 需要保留的内容 | 验收 ID | 覆盖状态 |
| --- | --- | --- | --- | --- |
| S1：M-06 上游删除/重命名文件去向 | complete | 对上游本轮删除/重命名的文件逐个处置（跟删 / fork 自用登记 / 迁移）；knip 保持门禁；`src/components/ui/table.tsx` 已登记 | A1、A2 | covered |
| S2：M-09 历史冲突标记少报（146/287） | complete | HOW_TO/spec 明确历史中间态提交带冲突标记为已知欠账、不重写历史；HEAD 树必须零标记；每轮报告由常驻脚本输出准确分子/分母，不再只报引入数 | A2、A4、A5 | covered |
| S3：M-10 验收独立性与结构性盲区 | complete | spec 增加三类负向检查（上游删除去向、fork 测试段、fork-only 键来历）、上游改动交集文件逐个审阅、Verify 独立执行并区分 `new`/`rerun`/`reused` 统计、固定输出冲突标记提交数、验收表数字由命令输出生成、上一轮已知限制列入下一轮必查、发 tag 前跑 Windows CI、失败/超时/排除不得记通过 | A4、A5 | covered |
| S4：M-11 常驻跨轮检查脚本 | complete | 新增 `scripts/sync-invariants.py`（有判定逻辑、非零退出）与 `scripts/sync-invariants.json`（基线清单）；不复制每轮改常量的 `fidelity-*.py`，历史脚本保持原样 | A1、A2、A3、A4 | covered |
| S5：M-12 禁止 merge 同步与配置差异护栏 | complete | 禁止 merge/cherry-pick 同步上游；任何触碰上游内容提交产出 replay-map 与保真证据；每轮比较 `Cargo.toml`/`ci.yml`/`release.yml` 相对上游差异行数，变化即报；评估 `ci.yml` 的 `schedule:`/`workflow_dispatch:` 裁剪并记录结论；README:115/116 已在前一批修正并按结论补充 | A1、A5、A6 | covered |
| S6：上一轮验收 low 遗留 | complete | 修正 `tests/config/readmeParity.test.ts` 注释中的 `frontend-tests` 为 `frontend`；修正 `docs/HOW_TO_REBASE_UPSTREAM.md` backup.rs 行关于 `cleanup_old_stream_check_logs(7)` 与 `#[ignore]` 基准的过时描述（对齐 L-20/L-24） | A7 | covered |

## 目录结构

### 新建

- `scripts/sync-invariants.py`：常驻跨轮不变量检查脚本（Python 3 标准库，无第三方依赖，非零退出）。
- `scripts/sync-invariants.json`：基线清单（上游删除但 fork 自用的文件、配置差异期望计数、Cargo/CI/release 必备与禁用项、fork-only 动态 locale 键、fork 测试文件与关键测试段）。
- `docs/comet/changes/harden-upstream-sync-invariants/brief.md`（本文件）。

### 修改

- `docs/comet/specs/upstream-sync/spec.md`：新增/补充同步方式与配置护栏、上游删除文件去向与 fork 测试守卫、fork-only 键来历、验收独立性与负向检查、历史冲突标记已知欠账等 Requirements；更新旧表述。
- `docs/HOW_TO_REBASE_UPSTREAM.md`：§2 禁止 merge/cherry-pick 与脚本运行；§3 历史冲突标记已知欠账与每轮准确计数；§4 当前差异表补 `scripts/sync-invariants.*` 行并修正 backup.rs 行；新增 §4.33 记录本批流程加固、CI 评估结论、`v4.0.51-1` codegen-units 历史异常与脚本用法。
- `tests/config/readmeParity.test.ts`：注释 `frontend-tests` → `frontend`。
- `README.md`：CI 边界补充 README 上游基线浅取步骤，保持与 `ci.yml` 差异一致。

### 明确不建

- 不重写任何历史提交（包括 `fda5ccced`、带冲突标记的旧中间态提交、`v4.0.51-1`），不修改历史 `scripts/fidelity-*.py`。
- 不恢复 `ci.yml` 的 `schedule:` / `workflow_dispatch:` 旧裁剪（评估结论为保留上游触发配置）。
- 不改产品实现、locale JSON、测试行为或依赖；不修改归档报告与历史归档目录。
- 不把 `sync-invariants.py` 加入 GitHub Actions（依赖本地/同步轮上游 tag；按 HOW_TO 在同步验证时运行）。

# 非目标

- 不追求自动修订同步历史；脚本只做门禁、计数与差异报告。
- 不把 fork 测试段的清单自动化到语言解析级别：清单覆盖关键 fork 测试文件与关键测试符号，新增 fork-only 测试文件未登记会失败并要求登记。

# 约束

- 脚本必须可在当前 `main` 直接运行并退出 0；`--previous-upstream-tag` 可显式指定上一上游版本，默认从本地 semver tag 自动取前一版本；缺少上游 tag 时应失败并提示先 fetch tags。
- 脚本输出必须包含：配置差异行数、上游删除/重命名文件处置统计、fork-only locale 键数量与一致性、fork 测试文件数量、历史冲突标记提交 `N/M` 与 HEAD 树标记 0、无 merge 提交。
- 前端门禁：`pnpm exec vitest run`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`；`python3 scripts/sync-invariants.py` 退出码 0；`python3 -m py_compile scripts/sync-invariants.py` 通过。
- 独立只读 Verifier 验收通过后按用户预授权自动归档、commit、ff-only 合并 main、push。

# 决策

- D1 常驻脚本 + JSON 清单拆分：脚本逻辑不随轮次变，允许清单在「有意新增 fork 测试、有意调整 CI/配置差异、登记上游删除文件新处置」时手动更新，脚本发现未登记变化即非零退出。
- D2 CI 评估结论：**保留上游 `schedule:` 与 `workflow_dispatch:`**，不恢复旧裁剪。理由：上游定时全量用于重建缓存、手动触发便于维护；fork 当前只需保留已登记的 runner/continue-on-error/README 基线浅取差异，减少未来 CI 冲突面。README 已按结论修正。
- D3 `v4.0.51-1` `codegen-units = 16` 作为历史发布异常记录，不重写历史；当前与后续必须保持 1，由脚本守门。
- D4 M-09 历史冲突标记为已知欠账，不重写历史；新重放不得再引入，HEAD 树零标记，每轮由脚本输出准确计数。
- D5 旧 `scripts/fidelity-*.py` 保留为历史归档证据，不修改；跨轮不变量统一由 `scripts/sync-invariants.py` 承担。

# Open questions

（无。）

# 验收示例

- A1: `scripts/sync-invariants.py` 存在可执行逻辑（非纯打印），在当前 `main` 运行退出 0；`python3 -m py_compile scripts/sync-invariants.py` 通过；脚本不依赖第三方包。
- A2: 脚本实际校验并报告：上游 `prev..target` 删除/重命名文件处置（`table.tsx` allowlist 生效且陈旧条目失败）、fork 测试文件清单（23 个已登记，未登记新增失败）、`gemini_auth.rs` 3 个 Packycode 测试与 `tray/tests.rs` 左键契约测试段存在；清单文件与脚本均存在于 `scripts/`。
- A3: 脚本校验 fork-only locale 键：当前 en 叶键 − `v4.0.62` en 叶键 与 `FORK_ONLY_LOCALE_KEYS` 精确相等（当前 105/105），清单键有源码字面量引用或属于登记的 5 个动态 `connectivityTest.*` 键；`de`/`ko`/`ru`/`tr` 无 fork-only 键。
- A4: 脚本校验配置与同步方式并输出差异行数：`Cargo.toml` +3/−6、`ci.yml` +21/−2、`release.yml` +125/−809 相对 `v4.0.62` 与清单一致；`Cargo.toml` 含 `codegen-units = 1`、`repository = "https://github.com/tunecc/cc-switch"` 且无 `tauri-plugin-updater`；`ci.yml` 含 `macos-15-intel`、`schedule:`、`workflow_dispatch:` 与 5 处 `continue-on-error: true`；`release.yml` 含 fork 仓库守卫与 `-N` tag 守卫；`v4.0.62..HEAD` 无 merge 提交；`HEAD` 代码路径无冲突标记，并输出历史冲突标记提交 `N/M` 准确计数。
- A5: `docs/comet/specs/upstream-sync/spec.md` 写入 M-06/M-09/M-10/M-11/M-12 要求：禁止 merge/cherry-pick、任何触碰上游内容提交的 replay-map/保真证据、配置差异变化即报、三类负向检查、交集文件逐个审阅、Verify 独立执行与 `new`/`rerun`/`reused` 分别统计、验收表数字由命令输出生成、上一轮已知限制转下一轮必查、发 tag 前 Windows CI、失败/超时/排除不计通过、历史冲突标记欠账与固定计数；`docs/HOW_TO_REBASE_UPSTREAM.md` §2/§3/§4.33 同步记录。
- A6: 文档明确记录 `ci.yml` 评估结论（保留上游 `schedule:`/`workflow_dispatch:`，不恢复旧裁剪）、`v4.0.51-1` `codegen-units = 16` 历史异常与当前保持 1；README 的 CI 边界描述与当前 `ci.yml` 差异一致（含 README 基线浅取步骤）。
- A7: `tests/config/readmeParity.test.ts` 注释写 `frontend`/`readme-parity`；`docs/HOW_TO_REBASE_UPSTREAM.md` 当前差异表 backup.rs 行准确描述保留 `cleanup_old_stream_check_logs(7)` 与已删除两个 `#[ignore]` 性能基准（L-20/L-24）；`pnpm exec vitest run`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip` 全通过，`git diff --check` 通过。
