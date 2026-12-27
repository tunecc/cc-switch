# 目标

按上游同步质量审查报告完成前端死代码/重复实现清理项：L-02、L-06、L-09、L-11、L-12、L-13、L-14（对应 FE-05、FE-09、FE-12、FE-14、FE-15、FE-16、FE-17）。

- L-02：彻底移除应用内更新链路死代码：删除 `src/contexts/UpdateContext.tsx`、`src/lib/updater.ts`；`main.tsx` 去掉 `UpdateProvider`；`App.tsx`、`Sidebar.tsx` 去掉 `useUpdate`/红点/直达分支；`AboutSection.tsx` 去掉更新分支并修注释，按钮固定为「检查更新」直接打开 releases；清理相关测试中的 `UpdateContext` mock/断言。
- L-06：删除 `ProviderPresetSelector` 死 prop `categoryHint`；`ProviderImportEntry` 删除死 prop `appId` 与恒真的 `isProviderImportSupported(appId)` 守卫（5 个调用点均受支持），测试改为 `sources=[]` 场景；`ProviderForm` 用本地 `asRecord` 替代重复 `asRecordOrEmpty`；`providerImport.ts` 导出 `asTrimmedString` 供 `ProviderForm` 与 `providerCredentials.ts` 复用；`providerModelIds.ts` 补充与 `getCurrentModel` 的口径差异注释。
- L-09：删除 `table.tsx` 死组件 `TableFooter`/`TableCaption` 及导出；删除 `useConnectivityProbe` 的 `clear` 返回值与对应测试；其余内部类型导出按报告允许保持现状。
- L-11：`DevPanel.tsx` 删除硬编码 `FORK_VERSION`，改用 `getVersion()` 读取当前版本（loading 占位）。
- L-12：`GeneralSection.tsx` 复用 `DEFAULT_VISIBLE_SIDEBAR_PANELS`；`queries.ts` 导出 `sortProviders`，`mutations.ts` 删除重复比较器并复用。
- L-13：删除 10 个 preset 配置里的 `hidden?: boolean` 字段、孤立注释与 8 个表单单里的空操作 `.filter(... hidden)`，保留原始下标编号语义；同步删除 hidden 专用测试 `AddProviderDialog.hiddenPresets.test.tsx`，清理 `AddProviderDialog.entry.test.tsx` 的 hidden 类型/过滤。
- L-14：`connectivityEntry.ts` 导出 `PROBE_SUPPORTED_APPS`，`shouldShowTestEntry` 与 `useConnectivityProbe` 共用；注释改为「应用范围仅前端限制，后端按 provider 判定」。

# 背景

- 报告：`docs/comet/archive/2026-12-26-audit-upstream-sync-quality/report.md` L-02/06/09/11/12/13/14；证据 `evidence/review-frontend.md` FE-05/09/12/14/15/16/17。
- 用户已授权自动完成剩余报告项；验收通过后自动归档、合并、推送并继续下一项。

# 范围

## Source coverage

| 来源条目 | 需要保留的内容 | 验收 ID | 覆盖状态 |
| --- | --- | --- | --- |
| S1：L-02（FE-05） | 删除更新 context/updater 死链路及三处 hasUpdate UI；AboutSection 检查更新直接打开 releases；无残留 import/mock | A1 | covered |
| S2：L-06（FE-09） | 删 categoryHint 与 ProviderImportEntry appId；统一 asRecord/asTrimmedString；补充 currentProviderModelId 口径差异注释 | A2 | covered |
| S3：L-09（FE-12） | 删 TableFooter/TableCaption 与 clear；无残留引用；knip 通过 | A3 | covered |
| S4：L-11（FE-14） | DevPanel 用 getVersion() 读取版本，不再硬编码 3.19.2-fork.1 | A4 | covered |
| S5：L-12（FE-15） | GeneralSection 复用 DEFAULT_VISIBLE_SIDEBAR_PANELS；mutations 复用 queries.sortProviders | A5 | covered |
| S6：L-13（FE-16） | 10 个 preset 接口无 hidden 字段/孤立注释；8 个表单无 hidden 过滤；hidden 专用测试删除、entry 测试清理；编号语义不变 | A6 | covered |
| S7：L-14（FE-17） | connectivityEntry 导出 PROBE_SUPPORTED_APPS 并被 hook 复用；注释与后端实际一致 | A7 | covered |

## 目录结构

### 修改
- 更新链路：`src/contexts/UpdateContext.tsx`（删）、`src/lib/updater.ts`（删）、`src/main.tsx`、`src/App.tsx`、`src/components/shell/Sidebar.tsx`、`src/components/settings/AboutSection.tsx`、相关测试
- 重复/死 prop：`src/components/providers/forms/ProviderPresetSelector.tsx`、`ProviderImportEntry.tsx`、`ProviderForm.tsx`、`ClaudeDesktopProviderForm.tsx`、`GrokBuildProviderForm.tsx`、`McodeProviderForm.tsx`、`PiProviderForm.tsx`、`src/utils/providerImport.ts`、`src/utils/providerCredentials.ts`、`src/lib/providerModelIds.ts`、`tests/components/ProviderImportEntry.test.tsx`
- UI 死导出：`src/components/ui/table.tsx`、`src/hooks/useConnectivityProbe.ts`、`tests/hooks/useConnectivityProbe.test.ts`
- DevPanel：`src/components/devpanel/DevPanel.tsx`
- 复用：`src/components/settings/sections/GeneralSection.tsx`、`src/lib/query/queries.ts`、`src/lib/query/mutations.ts`
- hidden：`src/config/{gemini,claude,hermes,grokBuild,openclaw,claudeDesktop,opencode,pi,codex,zcode}ProviderPresets.ts`、`src/components/providers/forms/{ClaudeDesktop,WorkBuddy,ProviderForm,GrokBuild,Mcode,Pi,Copilot,Kimi}ProviderForm.tsx`、`tests/components/AddProviderDialog.hiddenPresets.test.tsx`（删）、`tests/components/AddProviderDialog.entry.test.tsx`
- 探针规则：`src/components/providers/connectivityEntry.ts`、`src/hooks/useConnectivityProbe.ts`

### 明确不建
- 不删除 `settings.updateTo`/`settings.updateAvailable`/`nav.settingsHasUpdate`/`settings.checking` 等上游 locale 键（不在本次范围）；不改 `forkOnlyLocaleKeys.ts`。
- 不改后端 `check_app_update_available` 或 `is_probe_capable` 行为；不改 `useDragSort.ts` 比较器。

# 非目标

- 不重新设计更新功能或添加新下载页；不删除被 FE-18 列为可选的其他上游更新域文案。
- 不为 L-09 取消 knip 的 `src/components/ui/**` ignore；不强行 unexport 其他内部类型。

# 约束

- 所有测试、typecheck、format:check、knip 通过；vitest 不传 `--maxWorkers`。
- 删除隐藏过滤时保持 preset id 的原始数组下标编号不变；不改变任何预设的实际显示列表（当前无 `hidden: true`）。
- `git diff` 限定在 brief 声明文件；不修改 locale JSON。

# 决策

- D1 L-02 选择“彻底移除 context”，而不是保留常量桩；删除 `updater.ts` 避免新的未使用模块；AboutSection/侧栏/App 直接不依赖更新状态。
- D2 L-06 `ProviderImportEntry` 去掉 `appId` 与内部 supported 守卫；5 个调用点均为已支持应用，空 sources 仍返回 null。
- D3 L-11 DevPanel 使用 `getVersion()` + 模块级缓存（与 AboutSection 松耦合），读取失败显示 `—`；不新增 locale 键。
- D4 L-09 仅删除明确的死组件/死返回值，内部类型导出保持现状并记录报告允许。

# Open questions

（无。）

# 验收示例

- A1: `UpdateContext`/`updater` 文件不存在且全仓无 `useUpdate`/`UpdateProvider`/`checkForUpdate` 引用；`main.tsx`/`App.tsx`/`Sidebar.tsx`/`AboutSection.tsx` 无更新红点/分支；AboutSection 点击「检查更新」打开 `https://github.com/tunecc/cc-switch/releases`；相关测试通过。
- A2: `categoryHint` 无残留；`ProviderImportEntryProps` 无 `appId`，5 调用点与测试同步；`ProviderForm` 无 `asRecordOrEmpty`，全仓 `asTrimmedString` 仅共享实现；`currentProviderModelId` 注释写明与 `getCurrentModel` 差异。
- A3: `TableFooter`/`TableCaption` 无定义与导出引用；`useConnectivityProbe` 返回值无 `clear`；hook 测试更新并通过；knip 通过。
- A4: `DevPanel.tsx` 无硬编码 `3.19.2-fork.1`/`FORK_VERSION`，调用 `getVersion()` 并渲染版本；typecheck/相关测试通过。
- A5: `GeneralSection` 不再重复 panels 默认对象；`mutations.ts` 不再重复排序比较器，使用 `queries.ts` 导出的 `sortProviders`；相关 mutation hook 测试通过。
- A6: 10 个 preset 配置无 `hidden?: boolean` 与孤立注释；8 个表单无 `preset.hidden` 过滤；hidden 专用测试已删除、entry 测试无 hidden 引用；id 下标编号保持不变；全量 vitest/typecheck 通过。
- A7: `connectivityEntry.ts` 导出 `PROBE_SUPPORTED_APPS`，hook 导入使用且无本地重复定义；注释准确说明后端按 provider 判定；相关测试通过。
