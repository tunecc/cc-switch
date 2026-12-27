# 目标

补齐上游同步质量审查报告 L-09 未完成的「收窄 knip 忽略范围」：把 `knip.json` 的目录级忽略 `src/components/ui/**` 收窄为只忽略当前仍存在未使用上游导出的具体文件，不再隐藏 `table.tsx` 及其他 UI 文件；并在同步规格 M-06 要求中明确把上游删除/重命名文件处置表写入当轮验证报告。

# 背景

- 报告 L-09（`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md:205`）：`table.tsx` 死组件与 `useConnectivityProbe.clear` 已在前一批删除，但 `knip.json` 仍保留目录级 `src/components/ui/**` 忽略，未按建议收窄。
- 当前 `main` 干净并已推送 `origin/main`（`caec7c569`）。
- 实测去掉 `src/components/ui/**` 后 knip 仅剩 5 个上游自带未使用导出：`dialog.tsx` 的 `DialogTrigger`、`dropdown-menu.tsx` 的 `DropdownMenuGroup`/`DropdownMenuRadioGroup`、`sheet.tsx` 的 `SheetTrigger`/`SheetClose`。
- M-06 建议把上游本轮删除/重命名文件处置表写进报告；前一批 spec 已有逐项处置与脚本校验，本次补一句明确写入当轮验证报告。

# 范围

## Source coverage

| 来源条目与位置 | 读取状态 | 需要保留的内容 | 验收 ID | 覆盖状态 |
| --- | --- | --- | --- | --- |
| S1：L-09（FE-12）收窄 knip 忽略范围 | complete | 删除死导出后收窄 `knip.json` 的 ui 忽略，避免继续隐藏 fork 新增 UI 文件的死导出 | A1 | covered |
| S2：M-06 处置表写入报告 | complete | 同步规格明确上游删除/重命名文件处置表写入当轮验证报告 | A2 | covered |

## 目录结构

### 修改

- `knip.json`：`ignore` 从 `["src/components/ui/**", "scripts/*.d.mts"]` 收窄为仅包含具体上游文件 `src/components/ui/dialog.tsx`、`src/components/ui/dropdown-menu.tsx`、`src/components/ui/sheet.tsx` 与 `scripts/*.d.mts`。
- `docs/comet/specs/upstream-sync/spec.md`：M-06 Requirement 补充「处置表写入当轮验证报告」。

### 不建

- 不修改上游 `dialog.tsx`/`dropdown-menu.tsx`/`sheet.tsx` 的导出（属上游文件，不在 fork 清理范围）。
- 不修改其他代码、测试、locale、CI 或历史归档。

# 非目标

- 不清理上游自带未使用导出；只确保 knip 不再对 `table.tsx` 及整个 ui 目录失明。

# 约束

- `pnpm knip` 必须通过；`pnpm format:check`、`git diff --check` 通过。
- 独立只读 Verifier 验收通过后自动归档、commit、ff-only 合并 main、push。

# 决策

- D1 只把 3 个上游文件列入忽略，保留具体文件名便于未来上游或 fork 新增 ui 文件被 knip 检查。
- D2 不改 `src/components/ui/table.tsx` 及上游组件实现。

# Open questions

（无。）

# 验收示例

- A1: `knip.json` 不再含 `src/components/ui/**`，仅列出 `dialog.tsx`/`dropdown-menu.tsx`/`sheet.tsx` 与 `scripts/*.d.mts`；`pnpm knip` 退出 0，且若在 `table.tsx` 制造未使用导出会被报告（通过配置范围审阅确认）。
- A2: `docs/comet/specs/upstream-sync/spec.md` 的「上游删除文件去向与 fork 测试守卫」明确「处置表写入当轮验证报告」；`pnpm format:check` 与 `git diff --check` 通过。
