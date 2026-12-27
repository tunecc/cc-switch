# 目标

按上游同步质量审查报告 `docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` 完成低优先级收尾项 L-25 至 L-32：恢复 vitest 默认超时并按文件设置慢测试、补齐 setupTests 说明与 vitest define、修复 readmeParity 对上游英文 README 的校验、修正 README/HOW_TO/spec 中与当前代码不符的差异描述、登记 fork 自维护的 `table.tsx` 并整理 `package.json` 依赖顺序、把「归档提交只放文档」写入维护规则并记录历史欠账（L-30 保持现状）。

# 背景

- 报告 §3.3 低优先级表 L-25–L-32（`report.md:221-228`）、§8.4 README 不一致表（`report.md:466-478`）、§8.5（`report.md:480`）。
- 之前 change 已完成 L-01–L-24 与 L-33；本 change 仅剩 L-25–L-32 与相关的文档同步（含此前 L-02/L-06/L-13/L-25/L-27/L-31 在 HOW_TO §4 的过时登记、L-03 后的 §4.32 locale 口径）。
- 当前主分支干净且已推送 `origin/main`。

# 范围

## Source coverage

| 来源条目与位置 | 读取状态 | 需要保留的内容 | 验收 ID | 覆盖状态 |
| --- | --- | --- | --- | --- |
| S1：L-25 `vitest.config.ts:24` 全局 testTimeout 30000 | complete | 删除全局 30s；PiProviderForm 等天然超过 5s 的测试在文件内显式设置 30s，其余回落默认 5s | A1 | covered |
| S2：L-26 `tests/setupTests.ts:14-17` 固定 IS_FORK_BUILD=false | complete | 保持现状，补一条说明：默认 false 是隔离上游语义，需要验证 fork 分支的用例按文件显式声明 | A2 | covered |
| S3：L-27 `vitest.config.ts:7` define 缺 `__CCS_DEV_PANEL__` | complete | 顶层 define 补 `__CCS_DEV_PANEL__: JSON.stringify(false)`，与 `vitest.workspace.ts` 对齐 | A3 | covered |
| S4：L-28 `tests/config/readmeParity.test.ts:42-47` 结构校验失效 | complete | 7 份本地化 README 对上游目标 tag 的英文 `README.md` 做三项结构校验；目标 tag 由 `package.json` 版本去除 `-N` 推导（当前 `v4.0.62`）；CI 的 `frontend` 与 `readme-parity` job 显式浅取该 tag | A4 | covered |
| S5：L-29 README 差异清单与代码不一致（§8.4） | complete | 修正 README:34（去 hidden 过滤说法）、:62（可搜索模型选择器仅 Claude/Copilot/Gemini）、:76（stream_check 已移除、表结构与 7 天清理保留）、:103（数据库过新界面统一引导发布页且不判断可升级）、:115（CI 边界：WSL2/nextest 为上游自带，fork 仅 macos-15-intel runner 与 5 处 continue-on-error，定时/手动触发当前沿用上游）、:116（当前 `codegen-units = 1`）；:88 已在 H-01 修复后核对准确 | A5 | covered |
| S6：L-30 `DeepLinkImportDialog.test.tsx` 三处 waitFor | complete | 可接受，保持现状，不改测试 | A6 | covered |
| S7：L-31 `ui/table.tsx` 未登记 + `package.json:44` knip 依赖位置 | complete | README 与 HOW_TO §4 登记 `src/components/ui/table.tsx` 为 fork 自维护（上游 v4.0.32 删除，fork `ConnectivityTestDialog` 自用）；`package.json` devDependencies 中 `"knip": "6.46.1"` 移到 `jsdom` 后、`msw` 前的字母序位置 | A7 | covered |
| S8：L-32 归档提交混入源码改动 | complete | HOW_TO §5 与同步规格新增「归档提交只放文档」规则；记录历史提交 `fda5ccced`（2026-08-21）为不可改写历史的已知欠账，不追溯改写 | A8 | covered |
| S9：既有修复在 HOW_TO §4 的过时登记 | complete | 更新 `vitest.config.ts`、`tests/components/AddProviderDialog.*`、`ProviderPresetSelector.tsx`、`GrokBuildProviderForm.tsx`/`KimiProviderForm.tsx`/`CopilotProviderForm.tsx`/`WorkBuddyProviderForm.tsx`、预设配置 hidden 行、AboutSection、删除 `UpdateContext.tsx`/`updater.ts` 行；更新 §4.32 为 4 个改写上游键 / 小语种 2 个；清理 `categoryHint` 残留；spec 中 hidden/更新链路旧表述同步 | A5、A8 | covered |

## 目录结构

### 修改

- `vitest.config.ts`：删除全局 `testTimeout: 30000`；define 增加 `__CCS_DEV_PANEL__: JSON.stringify(false)`。
- `tests/components/PiProviderForm*.test.tsx`（4 个文件）：文件内设置 30s 超时；若全量运行发现其他文件需要超时，按文件最小范围补充。
- `tests/setupTests.ts`：补充 `IS_FORK_BUILD=false` 默认约定说明。
- `tests/config/readmeParity.test.ts`：从上游 tag 读取英文 README（tag 由 `package.json` 版本推导），7 份本地化 README 无条件执行三项结构校验。
- `.github/workflows/ci.yml`：实际执行 readmeParity 的 `frontend` job 与只跑 README 的 `readme-parity` job 在测试前从上游公开仓库浅取当前目标 tag（只取 tag 与树，不整库克隆）。
- `README.md`：按 S5/S7 更新稳定差异描述并登记 `ui/table.tsx`。
- `package.json`：`knip` 依赖移至字母序位置。
- `docs/HOW_TO_REBASE_UPSTREAM.md`：更新 §4 当前差异表过时行、§4.32 locale 口径、§5 归档提交规则与历史欠账记录。
- `docs/comet/specs/upstream-sync/spec.md`：新增归档提交只放文档要求；同步 hidden/更新链路等已修复事实的过时表述。

### 明确不建

- 不修改 `tests/components/DeepLinkImportDialog.test.tsx`（L-30 保持）。
- 不恢复 `schedule:` / `workflow_dispatch:` 裁剪，不重写历史提交 `fda5ccced`；流程护栏与常驻脚本（M-06/M-09/M-10/M-11/M-12）留给下一 change。
- 不修改产品 UI/后端实现；不改 locale JSON；不改 `scripts/sync-invariants.py`（下一 change 新建）。

# 非目标

- 不为慢测试引入全局超时或 `--maxWorkers` 参数。
- 不通过联网抓取 GitHub raw README；使用本地/CI 浅取的 git tag 对象。
- 不修改报告文件本身或历史归档记录。

# 约束

- 前端门禁：`pnpm exec vitest run`（不传 `--maxWorkers`）、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`；改动测试/CI 后需实际运行。
- 调整 `ci.yml` 仅增加浅取目标 tag 的步骤，不改变现有触发条件、runner 矩阵与 continue-on-error。
- README/HOW_TO 只写当前事实与维护约定；历史同步轮次记录不重写。
- 完成后必须经独立只读 Verifier 验收；验收通过后按用户预授权自动归档、commit、ff-only 合并 main、push。

# 决策

- D1 L-25 使用 `vi.setConfig({ testTimeout: 30000 })` 在 PiProviderForm 测试文件顶部设置，避免污染其他测试文件。
- D2 L-28 由 `package.json` 当前 `version` 去除 `-N` 推导上游 tag，测试与 CI 共用同一规则，后续同步改版本号无需双改。
- D3 L-29 README 只写仍生效的稳定差异，不写逐轮过程。
- D4 L-30 保持现状并在 brief/验收中记录；不为了改动而改动。
- D5 L-32 历史欠账只记录不重写；后续 Comet 归档提交严格只包含 `docs/comet/archive/` 文档。

# Open questions

（无。）

# 验收示例

- A1: `vitest.config.ts` 不再有全局 `testTimeout`；PiProviderForm 测试文件内显式设置 30s；`pnpm exec vitest run` 全量通过（文件/用例数与修复前同规模或仅因测试结构调整一致）。
- A2: `tests/setupTests.ts` 有明确注释说明默认 `IS_FORK_BUILD=false` 的原因与按测试文件显式覆盖的方式。
- A3: `vitest.config.ts` define 同时包含 `__CCS_FORK_BUILD__` 与 `__CCS_DEV_PANEL__: JSON.stringify(false)`。
- A4: `readmeParity.test.ts` 不再依赖 fork `README.md` 是否含 `## Why CC Switch?`；对 `v4.0.62` 上游英文 README 无条件校验 7 份 README 的标题层级、赞助商行数与 HTML 链接顺序；测试通过；CI 的 `frontend`（node-unisolated，实际运行本测试）与 `readme-parity` job 均从上游公开仓库浅取该 tag。
- A5: `README.md` 与 `docs/HOW_TO_REBASE_UPSTREAM.md` 中 L-29/L-13/L-25/L-27/L-31 相关描述与当前代码一致；无 `categoryHint` 残留；§4.32 口径为 4 个改写上游键、小语种 2 个。
- A6: `DeepLinkImportDialog.test.tsx` 无改动，相关测试通过。
- A7: README 与 HOW_TO §4 均登记 `src/components/ui/table.tsx` 为 fork 自维护；`package.json` devDependencies 按字母序排列（`jsdom` 后 `knip` 后 `msw`）。
- A8: HOW_TO §5 与 `docs/comet/specs/upstream-sync/spec.md` 写明归档提交只放文档，且记录 `fda5ccced` 为不可改写历史的已知欠账；spec 中 hidden/更新链路旧表述已按当前事实修正。
