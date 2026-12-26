# 上游同步质量审查：前端 `src/`（name = `frontend`）

- 审查对象：fork `19326c3ab`（main）相对上游 `v4.0.62^{}`（`bca0bb639`）在 `src/` 下的差异（不含 `src/i18n/locales/*.json` 本身）。
- 方法：通读 `/tmp/audit-uqs/diff/src-modified.diff`（48 个修改 + 3 个删除），逐 hunk 归类；把 fork 删除的每一行回溯到引入它的上游提交（`git show -U0 <commit> -- <file>` 取 `+` 行与 diff 的 `-` 行求交），确认没有「上游新功能被冲突解决吃掉」；对 26 个 fork 新增文件逐个核对导出的外部引用数；对可疑处读 fork HEAD 全文后再下结论。
- 结论先行：**没有发现上游 v4.0.45–v4.0.62 新增的前端代码被同步吃掉**（v4.0.60–62 触及 tray-panel / universal / App.tsx / AddProviderDialog 的 3 个上游提交新增行在 fork 中 0 缺失）。问题集中在三类：(a) 早期同步轮次冲突解决留下的错误门控与重复 JSX；(b) fork 工具层保留了上游后来已改掉的旧语义；(c) fork 功能在新上游应用上没有跟进接线。

行号均为 fork HEAD（`19326c3ab`）下的 `文件:行号`。

---

## 1. 逐文件结论表

### 1.1 被修改的 48 个上游文件

| 文件 | 归类（hunk） | 说明 |
|---|---|---|
| `src/App.tsx` | fork-intended（+addEntry/openAddProviderPresets、+useConnectivityProbe/批量检测按钮、+visibleSidebarPanels、+fork 窗口标题、−AutoUpdatePrompt）；dead-orphan（96、255、1139-1142） | #1 #8 #9 #11 #12 均属预期；`useUpdate().hasUpdate` 恒为 false，「设置有更新直达关于」分支不可达，见 FE-05 |
| `src/components/DatabaseUpgrade.tsx` | fork-intended（−updater 进度/监听，+open_external）；suspicious（56-58、76-80、149-172） | #12 预期；但后端桩恒返回当前版本号、点击后切到错误的 incompatible 文案，见 FE-06 |
| `src/components/providers/AddProviderDialog.tsx` | fork-intended | #1 autoPick 登记、#4 websiteUrl2，无问题 |
| `src/components/providers/EditProviderDialog.tsx` | fork-intended | #4 websiteUrl2 初值与提交，无问题 |
| `src/components/providers/ProviderCard.tsx` | fork-intended（+模型徽章/快捷切换、+ConnectivityBadge、+双官网链接、grok/xai 行重排）；merge-artifact（494-524 与 760-789） | 官网链接行 JSX 逐字重复两份，见 FE-08 |
| `src/components/providers/ProviderCardActions.tsx` | fork-intended | #2 抽出 `ProviderMenuItems` 供右键菜单复用，无问题 |
| `src/components/providers/ProviderEmptyState.tsx` | fork-intended | #1 右键进预设 + HoverTip，无问题 |
| `src/components/providers/ProviderList.tsx` | fork-intended（−useStreamCheck、+右键菜单/置顶置底/ConnectivityTestDialog/probeResults）；merge-artifact（1014） | 右键菜单「连通性检查」绕过了卡片「更多」菜单的 `shouldShowTestEntry` 门控，见 FE-07 |
| `src/components/providers/forms/BasicFormFields.tsx` | fork-intended | #4 双官网链接横排（websiteUrl 原字段整体缩进移动），无问题 |
| `src/components/providers/forms/ClaudeDesktopProviderForm.tsx` | fork-intended | #5 导入入口 + handlers.syncAppState、#4 websiteUrl2，无问题 |
| `src/components/providers/forms/ClaudeFormFields.tsx` | fork-intended（#3 API 格式移入端点行、#6 SearchableModelPicker、#7 自动模式模型、#15 高级区展开条件）；merge-artifact（1019-1066、1380-1381、1112-1131）；suspicious（837-846、1486-1512） | Stack 布局高级区被误门控 FE-01；official 类别丢失 API 格式选择器 FE-02；一键设置两套实现 FE-11；1M 表头全选无法取消 FE-10 |
| `src/components/providers/forms/CopilotProviderForm.tsx` | fork-intended（目前为空操作） | 先编号再过滤 `hidden`；当前无任何预设 `hidden: true`，见 FE-16 |
| `src/components/providers/forms/GrokBuildProviderForm.tsx` | fork-intended | #5 导入、#4 websiteUrl2、#1 hidden 过滤（空操作） |
| `src/components/providers/forms/KimiProviderForm.tsx` | fork-intended（目前为空操作） | #1 hidden 过滤，见 FE-16 |
| `src/components/providers/forms/McodeProviderForm.tsx` | fork-intended | #5 导入，且 dsh 已显式不显示入口（280-288）——与 ZCode 的遗漏形成对照，见 FE-03 |
| `src/components/providers/forms/PiProviderForm.tsx` | fork-intended | #4 #5，`buildPiSettingsConfig` 抽到 `utils/piProviderConfig.ts`（与上游 v4.0.62 版本逐字一致） |
| `src/components/providers/forms/WorkBuddyProviderForm.tsx` | fork-intended（目前为空操作） | #1 hidden 过滤，见 FE-16 |
| `src/components/providers/forms/hooks/index.ts` | fork-intended | #5 导出两个导入 hook |
| `src/components/providers/forms/hooks/useModelState.ts` | fork-intended | #7 `CLAUDE_CODE_AUTO_MODE_MODEL`、`pickQuickSetModel`、`handleQuickSetModels`，无同步问题 |
| `src/components/providers/forms/presetStep.tsx` | fork-intended | #1 `PresetAutoPick`，无问题 |
| `src/components/providers/forms/ProviderForm.tsx` | fork-intended（#1 presetEntries 统一 entriesFor、#4 websiteUrl2、#5 导入接线、#7 onQuickSetModels、Codex 模板 seeding 改为只跑一次）；merge-artifact（2856-2961、369-377） | 导入对 ZCode 目标半截接线 FE-03；`asRecordOrEmpty` 与 `asRecord` 逐字重复 FE-09 |
| `src/components/providers/forms/ProviderPresetSelector.tsx` | fork-intended（extraActions、autoPick）；dead-orphan（151） | `categoryHint` 声明后从未使用/传入，见 FE-09 |
| `src/components/providers/forms/shared/EndpointField.tsx` | fork-intended | #3 `rightSlot`；Input 外包一层 flex，对所有使用方布局略有影响，属预期 |
| `src/components/providers/forms/shared/ModelInputWithFetch.tsx` | fork-intended | #6，无问题 |
| `src/components/providers/forms/shared/index.ts` | fork-intended | #6 导出 `SearchableModelPicker` |
| `src/components/settings/AboutSection.tsx` | fork-intended（−自动更新开关/安装并重启，+打开发布页）；dead-orphan / merge-artifact（45-48、66、175-214） | `useUpdate` 的 hasUpdate/isChecking/updateInfo 分支全部不可达，文档注释仍写「安装并重启」，见 FE-05 |
| `src/components/settings/SettingsPage.tsx` | fork-intended | #11 DevPanel 入口、#12 去掉 AboutSection 的两个 prop；`handleAutoSave` 仍有其他使用方 |
| `src/components/settings/sections/GeneralSection.tsx` | fork-intended；merge-artifact（439-445） | #9 pill 开关；手写默认值与 `DEFAULT_VISIBLE_SIDEBAR_PANELS` 重复，见 FE-15 |
| `src/components/shell/Sidebar.tsx` | fork-intended（visibleSidebarPanels 过滤）；dead-orphan（31、227、396-397、734、778-783） | #9 预期；`hasUpdate` 红点分支不可达，见 FE-05 |
| `src/components/universal/UniversalProviderFormModal.tsx` | fork-intended | #4 websiteUrl2 状态与字段；上游 v4.0.61 的 3 个 universal 修复行均已落地 |
| `src/config/appConfig.tsx` | fork-intended | #9 `DEFAULT_VISIBLE_SIDEBAR_PANELS` |
| `src/config/geminiProviderPresets.ts` | fork-intended（目前为空操作） | 仅加 `hidden?: boolean`；gemini 分支并未套用 hidden 过滤，见 FE-16 |
| `src/config/grokBuildProviderPresets.ts` | fork-intended（目前为空操作） | 仅加 `hidden?: boolean`，见 FE-16 |
| `src/config/hermesProviderPresets.ts` | fork-intended（目前为空操作） | 仅加 `hidden?: boolean`，见 FE-16 |
| `src/config/openclawProviderPresets.ts` | fork-intended（目前为空操作） | 仅加 `hidden?: boolean`，见 FE-16 |
| `src/config/opencodeProviderPresets.ts` | fork-intended（目前为空操作） | 仅加 `hidden?: boolean`，见 FE-16 |
| `src/config/piProviderPresets.ts` | fork-intended（目前为空操作） | 仅加 `hidden?: boolean`，见 FE-16 |
| `src/config/userAgentPresets.ts` | fork-intended | #8 注释里 `stream_check.rs` 改为 `model_fetch`，仅注释 |
| `src/config/zcodeProviderPresets.ts` | fork-intended（目前为空操作） | 仅加 `hidden?: boolean`，见 FE-16 |
| `src/contexts/UpdateContext.tsx` | fork-intended（−自动更新状态/事件/启动检查）；dead-orphan | #12 预期；但 provider 仍完整保留、`checkUpdate` 全仓无人调用，见 FE-05 |
| `src/lib/api/settings.ts` | fork-intended | #12 删除 5 个 updater 方法；src/tests 无残留调用 |
| `src/lib/query/mutations.ts` | fork-intended；merge-artifact（38-59） | #2 新增置顶；`sortProvidersForInsert` 是 `queries.ts` 比较器的逐字复制，见 FE-15 |
| `src/lib/schemas/provider.ts` | fork-intended | #4 `websiteUrl2` |
| `src/lib/updater.ts` | fork-intended | #12 `checkForUpdate` 桩；`UpdateChannel`/`CheckOptions` 仅为保签名，见 FE-05 |
| `src/tray-panel/TrayPanel.tsx` | fork-intended | #12 去掉「重启并更新」项与 `Download` 图标；无悬空引用 |
| `src/tray-panel/api.ts` | fork-intended | #12 `update?: PanelLink` 从 `TrayPanelState` 移除；`PanelLink` 仍被 `problems` 使用 |
| `src/types.ts` | fork-intended | #4 `websiteUrl2`、#9 `VisibleSidebarPanels`、#12 删 `autoUpdateEnabled`；`visibleSidebarPanels` 注释仍写「(Skills/Sessions/MCP)」，实际 5 个键（琐碎） |
| `src/vite-env.d.ts` | fork-intended | #11 两个编译期常量声明 |

### 1.2 被删除的 3 个上游文件

| 文件 | 归类 | 说明 |
|---|---|---|
| `src/components/AutoUpdatePrompt.tsx` | fork-intended | #12；`AutoUpdatePrompt`、`settingsApi.installUpdateAndRestart` 在 src/tests 已无引用；对应测试 `tests/components/AutoUpdatePrompt.test.tsx`、`tests/contexts/UpdateContext.autoUpdate.test.tsx` 已一并删除 |
| `src/hooks/useStreamCheck.ts` | fork-intended；dead-orphan（i18n，交叉） | #8；`useStreamCheck`/`StreamCheckResult`/`HealthStatus`/`NetworkErrorKind` 在 src/tests 无引用；但 8 个语种仍保留整块 `streamCheck.*` 11 个叶子键，见 FE-13(b) |
| `src/lib/api/connectivity-check.ts` | fork-intended | #8；`streamCheckProvider`/`stream_check_provider` 在 src/tests 无引用（后端残留归 src-tauri 审查） |

### 1.3 fork 新增的 26 个文件

| 文件 | 归类 | 接线情况 / 说明 |
|---|---|---|
| `src/components/devpanel/DevPanel.tsx` | fork-intended；upstream-stale（12-13） | SettingsPage 挂载；硬编码版本号 `3.19.2-fork.1` 已过期，见 FE-14 |
| `src/components/providers/ConnectivityBadge.tsx` | fork-intended | ProviderCard 使用；导出类型 `ConnectivityBadgeStatus` 无外部引用 |
| `src/components/providers/ConnectivityDetailDialog.tsx` | fork-intended | ConnectivityTestDialog 使用 |
| `src/components/providers/ConnectivityTestDialog.tsx` | fork-intended | ProviderList 使用；唯一的 `@/components/ui/table` 使用方 |
| `src/components/providers/ModelQuickSwitch/ModelQuickSwitchDialog.tsx` | fork-intended | ProviderCard 使用 |
| `src/components/providers/connectivityEntry.ts` | fork-intended；suspicious（注释与代码不一致） | App/ProviderList/useConnectivityProbe 使用；「与后端同口径、三处共用」与事实不符，见 FE-17 |
| `src/components/providers/forms/ProviderImportEntry.tsx` | fork-intended；dead-orphan（27） | 5 个表单使用；必填 prop `appId` 传入但组件内从不读取，见 FE-09 |
| `src/components/providers/forms/hooks/useProviderImportApply.ts` | fork-intended | 5 个表单使用；`ProviderImportApplyHandlers` 等 3 个导出类型无外部引用 |
| `src/components/providers/forms/hooks/useProviderImportSources.ts` | fork-intended | 5 个表单使用 |
| `src/components/providers/forms/shared/SearchableModelMultiPicker.tsx` | fork-intended | ConnectivityTestDialog 使用 |
| `src/components/providers/forms/shared/SearchableModelPicker.tsx` | fork-intended | ClaudeFormFields、ModelInputWithFetch、ModelQuickSwitchDialog 使用；上游无同名/同功能组件，不构成重复 |
| `src/components/ui/table.tsx` | fork-intended；dead-orphan（43-56、100-110） | `TableFooter`、`TableCaption` 无任何引用，见 FE-12 |
| `src/config/forkBuild.ts` | fork-intended | App、SettingsPage、DevPanel 使用 |
| `src/config/forkOnlyLocaleKeys.ts` | fork-intended（#14 注册表）；upstream-stale / dead-orphan | 注释与注册表内容同实际不符，见 FE-13 |
| `src/hooks/useConnectivityProbe.ts` | fork-intended；dead-orphan（161-164） | App 使用 `results/probeAll/stopProbe`；返回的 `clear` 在 src 无调用，见 FE-12 |
| `src/hooks/useConnectivityTest.ts` | fork-intended | ConnectivityTestDialog 使用 |
| `src/lib/api/connectivity-test.ts` | fork-intended | 前端命令绑定，被 hook/弹窗使用 |
| `src/lib/connectivityTestSettings.ts` | fork-intended | 被 probe/test/dialog 使用 |
| `src/lib/providerModelIds.ts` | fork-intended（轻度重复） | `currentProviderModelId` 与 `providerModelUtils.getCurrentModel` 是两套「当前模型」读取（claude 口径不同：前者只读 `ANTHROPIC_MODEL`，后者 Sonnet 优先），见 FE-09 |
| `src/utils/grokBuildModelConfig.test.ts` | fork-intended | 测试 |
| `src/utils/grokBuildModelConfig.ts` | fork-intended | 与上游 `utils/grokBuildConfig.ts` 分层不同（上游=表单组装，fork=`[models] default` 读写），不重复；复用上游 `smol-toml` |
| `src/utils/piProviderConfig.ts` | fork-intended | 与上游 v4.0.62 `PiProviderForm.tsx` 内的 `buildPiSettingsConfig` 逐字一致；属「把上游函数搬出上游文件」，见未核实 U-2 |
| `src/utils/providerCredentials.ts` | fork-intended（轻度重复） | 复用上游 `codexConfigUtils`/`grokBuildConfig`；本地 `asTrimmedString` 与另外两处重复，见 FE-09 |
| `src/utils/providerImport.ts` | fork-intended；merge-artifact（293-294、413-414） | default 分支对未覆盖应用返回 `{}` / 原样，但入口没有按应用隐藏，见 FE-03 |
| `src/utils/providerModelUtils.test.ts` | fork-intended；upstream-stale（336 等） | 测试把「HAIKU 永不带 1M」的旧规则锁死，见 FE-04 |
| `src/utils/providerModelUtils.ts` | fork-intended；upstream-stale（57-60、76-82、233、279-285、326-327） | 保留上游 v4.0.13 之前的 Haiku 1M 旧语义，见 FE-04 |

---

## 2. 问题清单

### FE-01 · medium · merge-artifact

**title**：Claude 表单 Stack 布局的「高级选项」被错误地加上 `shouldShowModelSelector` 门控，official 类供应商丢失整块高级设置

**evidence**：
- fork `src/components/providers/forms/ClaudeFormFields.tsx:1380-1381`：
  ```tsx
  {/* 高级区只有 UA 和请求覆盖；无模型选择器时整块没有内容，Copilot 的转发也会跳过这两项 */}
  {shouldShowModelSelector && !isCopilotPreset && (
  ```
- 上游 `v4.0.62^{}` 同一位置是 `{/* 高级区只有 UA 和请求覆盖；Copilot 的转发会跳过这两项，整块不显示 */} {!isCopilotPreset && (`。
- 该条件由 `722f5c29b chore: fix CI/release failures from the v4.0.1 sync`（提交说明只写了 prettier 回排）引入：`git show 722f5c29b -- src/components/providers/forms/ClaudeFormFields.tsx` 的实质改动就是把 `!isCopilotPreset &&` 改成 `shouldShowModelSelector && !isCopilotPreset &&`。
- `shouldShowModelSelector` 的唯一来源：`src/components/providers/forms/ProviderForm.tsx:3080` `shouldShowModelSelector={category !== "official"}`；Claude 官方预设 `src/config/claudeProviderPresets.ts:106` `category: "official"`。

**why**：块内内容是 `fullUrlToggle`（完整 URL，1279-1288）和 `userAgentAndOverrides`（峰谷计价、计费倍率、自定义 UA、上游流模式、请求头/体覆盖，1291-1340），与「模型选择器」无关。注释「无模型选择器时整块没有内容」不成立。结果是 Claude 官方类供应商在聚合（Stack）布局下编辑时，上游原本可见的高级区整块消失；经典布局（1426）不受影响，所以只在特定 tab 打开表单时才会暴露。这是冲突解决时把经典布局的 `shouldShowModelSelector &&` 误套到 Stack 块上的残留。

**suggestion**：恢复上游条件 `{!isCopilotPreset && (`，注释恢复上游原文；如需保留 fork 的其它改动，只保留块内内容。可加一条针对 `category === "official"` + `variant === "stack"` 渲染 `providerForm.advancedOptionsToggle` 的回归测试。

### FE-02 · low · merge-artifact

**title**：API 格式选择器搬进端点行后，`category === "official"` 的 Claude 供应商（非 Copilot）不再显示「上游格式」、直连格式警告；思考档位却仍会单独出现

**evidence**：
- `src/components/providers/forms/ClaudeFormFields.tsx:1022-1044`：`apiFormatControl` 与 `DirectModeFormatWarning` 只在 `shouldShowSpeedTest && !isCodexOauthPreset && !isXaiOauthPreset` 分支内（经 `EndpointField rightSlot`）渲染。
- `src/components/providers/forms/ClaudeFormFields.tsx:1060-1066`：`copilotFormatFallback = !shouldShowSpeedTest && isCopilotPreset ? … : null`，只兜回 Copilot。
- `src/components/providers/forms/ProviderForm.tsx:2495-2496`：`shouldShowSpeedTest = category !== "official" && category !== "cloud_provider"`。
- 上游 `v4.0.62^{}` 的 `apiFormatField` 条件是 `category !== "cloud_provider" && !isXaiOauthPreset && !isCodexOauthPreset`，与 `shouldShowSpeedTest` 无关。
- `ClaudeFormFields.tsx:1046-1056`：思考档位 `ClaudeReasoningEffortField` 仍按上游条件渲染（不含 `shouldShowSpeedTest`）。

**why**：fork 把格式选择器移到请求地址旁（#3），但请求地址本身在 official 类别下不显示，于是选择器跟着一起消失。对 official + 非 Copilot 的供应商：上游有「上游格式」下拉和直连格式警告，fork 没有；若该供应商的 `apiFormat` 已经是 `openai_chat`/`openai_responses`，fork 会单独冒出一个「思考档位」控件，而它所依赖的格式选择器不可见——属于半截接线。由 `5d201dee3 feat(fork): sync v4.0.20-1 …`（同步提交）引入，当时只给 Copilot 补了 fallback。影响面小（official 类别很少改格式），但与上游行为不一致且无文档说明。

**suggestion**：把 `copilotFormatFallback` 放宽为「`!shouldShowSpeedTest && category !== "cloud_provider" && !isXaiOauthPreset && !isCodexOauthPreset`」的通用 fallback（Copilot 的 disabled 态已由 `apiFormatControl` 内部处理），保证 `apiFormatControl` 在两种布局、所有非云服务商类别下都恰好出现一次；或者至少在 official 类别下同时隐藏思考档位，避免孤儿控件。

### FE-03 · medium · merge-artifact

**title**：跨应用导入对 ZCode 目标半截接线：入口照常显示，但映射层没有 zcode 分支

**evidence**：
- `src/components/providers/forms/ProviderForm.tsx:2856-2961`：`useProviderImportApply` 的 `syncAppState` 只有 codex / gemini 风格 / opencode / openclaw / hermes 分支；`importEntry` 对所有走 `ProviderFormFull` 的 `appId` 无条件渲染（2973 `extraActions={importEntry}`、3004-3008 编辑态）。
- `ProviderForm.tsx:454-471`：zcode 没有 dedicated 表单，走 `ProviderFormFull`。
- `src/utils/providerImport.ts:293-294`（`buildImportedSettingsConfig` default → `return {};`）、`:413-414`（`patchImportedSettingsConfig` default → 原样返回）。
- `src/components/providers/forms/hooks/useProviderImportApply.ts:74-93`：无论映射是否支持，都会 `form.reset({... settingsConfig: JSON.stringify(settingsConfig, null, 2)})` 再调 `syncAppState`。
- `ProviderForm.tsx:1447-1453` + `src/components/providers/forms/hooks/useZcodeFormState.ts:180-201`：`settingsConfig` 文本一变就 `hydrateFromJson`，`"{}"` 会把 kind/name/baseURL/apiKey/models 全部重置为默认值。
- 对照：`src/components/providers/forms/McodeProviderForm.tsx:280-288` 对映射未覆盖的 dsh 显式 `importEntry = null`。

**why**：导入功能（2026-09-22）早于上游加入 ZCode 表单（`d26be6ecb`，2026-11-27）。同步时没有把新应用接进映射，也没有像 dsh 那样隐藏入口。按代码推演（未运行）：新建模式下在 ZCode 表单点「从其他应用导入」并确认，会把 `settingsConfig` 写成 `{}`，触发 hydrate 清空用户已填的 providerKey 之外的各项（地址、Key、模型表），而弹窗里承诺导入的请求地址/Key 被丢弃；编辑模式下地址/Key 静默不生效。这是「上游新增功能点在 fork 里没有跟进」的典型。

**suggestion**：二选一并在 `providerImport.ts` 集中表达：(a) 给 zcode 补映射（读 `options.baseURL/apiKey`，与 opencode/mcode 同形）并在 `syncAppState` 里调 `zcodeForm.resetZcodeState(config)`；(b) 在 `ProviderForm.tsx` 像 Mcode 一样对未覆盖的 `appId` 把 `importEntry` 置为 null。更稳妥的是让 `buildImportedSettingsConfig` 对未覆盖应用返回 `null`，由 `useProviderImportApply` 直接拒绝并 toast，避免 default 分支静默返回 `{}`。以后上游每新增一个走 `ProviderFormFull` 的应用都会复现，建议加一条「每个走 ProviderFormFull 的 appId 要么有映射要么不显示入口」的测试。

### FE-04 · medium · upstream-stale

**title**：`providerModelUtils.ts` 仍按上游 v4.0.13 之前的规则「Haiku 永不声明 1M」，与 fork 自己的 Claude 表单和 `useModelState` 矛盾

**evidence**：
- `src/utils/providerModelUtils.ts:57`（「HAIKU 例外，永不加」）、`:76-82`（`CLAUDE_ONE_M_TOGGLE_FIELDS` 注释「HAIKU 不参与」）、`:233`、`:279-285`（`env[CLAUDE_HAIKU_FIELD] = base;` 无条件剥掉 `[1m]`）、`:326-327`。
- 上游 `3d46e06cf feat(claude): allow declaring 1M context on the Haiku tier`（2026-10-15）删除了 `supportsOneM`；fork 已同步该上游改动，`ClaudeFormFields.tsx:835-836` 注释写明「上游 v4.0.13 起 Haiku 也可声明 1M，不再按 supportsOneM 过滤」，`useModelState.ts:31-32` 也写「Haiku 也照常接收被选中的原值」。
- `src/utils/providerModelUtils.test.ts:336` `"withOneM=true marks the five main fields but never HAIKU"` 把旧规则锁死。

**why**：fork 工具层（2026-08-19 写成）沿用了当时上游的语义；上游后来放开 Haiku 1M，fork 表单跟上了，但卡片「模型快捷切换」没跟。结果是：用户在编辑表单给 Haiku 勾了 1M，回到主页用徽章快捷切换一次模型，Haiku 的 `[1m]` 被静默剥掉；快捷切换里的「仅翻转 1M」也永远不动 Haiku。同一份配置在两个入口得到不同结果。

**suggestion**：让 `CLAUDE_MODEL_FIELDS` / `CLAUDE_ONE_M_TOGGLE_FIELDS` 包含 `ANTHROPIC_DEFAULT_HAIKU_MODEL`，删除 `CLAUDE_HAIKU_FIELD` 特例；同步改 `providerModelUtils.test.ts` 的 4 条 Haiku 用例（236-345 一带），与 `ClaudeFormFields` 的现行语义对齐。

### FE-05 · low · dead-orphan + merge-artifact

**title**：应用内更新链路只拆了一半：`UpdateProvider` 仍在、`checkForUpdate` 恒返回 up-to-date，三处 `hasUpdate` UI 与 AboutSection 的更新分支全部不可达

**evidence**：
- `src/lib/updater.ts:15-24`：`checkForUpdate` 恒 `return { status: "up-to-date" }`。
- `src/contexts/UpdateContext.tsx:31-113`：provider 完整保留，但 `checkUpdate`（50-84）在 src/tests 中没有任何调用方（`git grep -n "checkUpdate\b" 19326c3ab -- src tests` 只命中 `UpdateContext.tsx:25,50,106` 三处定义）；启动检查已删（98 行注释）。
- 仍读取 `useUpdate()` 的位置：`src/App.tsx:96,255,1139-1142`（有更新时点「设置」直达关于）；`src/components/shell/Sidebar.tsx:31,227,396-397,734,778-783`（设置项与「关于」分区的绿点）；`src/components/settings/AboutSection.tsx:66,177-214`（`hasUpdate ? "solid"`、`isChecking` 转圈分支、「检测到新版本」卡片）。
- `AboutSection.tsx:45-48` 文档注释仍写「检查更新 / 安装并重启」。
- 佐证：`tests/components/AboutSection.test.tsx` 靠手工把 mock 的 `update.hasUpdate = true` 才能走到这些分支。

**why**：没有功能性故障（按钮确实只是打开发布页，符合 README #12），但保留了整套永远为假的分支、一个没人调用的 context 方法、以及只为保签名存在的 `UpdateChannel`/`CheckOptions`。每次上游改 UpdateContext / Sidebar / AboutSection（上游这块近期改动频繁：`6f6671c1e`、`8cb37ad54`）fork 都要重新冲突，而冲突的另一端在本 fork 里是死代码。文案层面：「检查更新」按钮点了只打开网页、不做任何版本比较，属于可接受的有意取舍，但 `isChecking` 永远不会出现，`disabled={isChecking}` 也是死条件。

**suggestion**：要么把 `UpdateProvider`/`useUpdate` 缩成一个只含 `hasUpdate:false, updateInfo:null` 的常量桩并删掉 Sidebar/App 的红点分支与 AboutSection 的更新分支（同时修注释），要么干脆移除 context 并让 AboutSection/Sidebar/App 不再依赖它。locale 侧对应的 `autoUpdate.*` 等孤儿键见 FE-18。

### FE-06 · low · suspicious

**title**：`DatabaseUpgrade` 恢复界面显示「发现新版本 v<当前版本>」，点「升级应用」后切成「升级也无法解决」的错误结论

**evidence**：
- `src-tauri/src/commands/settings.rs:419-423`：`check_app_update_available` 桩恒返回 `Ok(Some(env!("CARGO_PKG_VERSION").to_string()))`。
- `src/components/DatabaseUpgrade.tsx:56-62`：拿到非空版本即 `setPhase("upgradable")`；`:149-156` 文案 `dbUpgrade.updateAvailable`「发现新版本 v{{version}}，升级后即可继续使用」——这里 `version` 就是用户自己的当前版本。
- `DatabaseUpgrade.tsx:76-80`：`startUpgrade` 打开发布页后无条件 `setPhase("incompatible")`；`:158-172` 随即显示 `dbUpgrade.incompatibleTitle`「升级也无法解决」与「你已是最新版本，但数据库版本仍高于本应用支持的版本」。

**why**：上游里 `incompatible` 只在「检查说有更新、安装时已无更新」的竞态下出现；fork 把「安装」换成「打开浏览器」后，这个转移变成每次点击必经，于是用户刚被告知「有新版本」，点一下就被切到红色「已是最新版本、升级无法解决」。在数据库过新这种本来就容易慌的恢复路径上给出自相矛盾的提示。

**suggestion**：点击后保持 `upgradable`（或新增一个 `opened` 态，提示「已打开发布页，请下载安装后重新启动」），不要切 `incompatible`；后端桩若无法判断是否有更新，前端文案改成不带版本号的「请前往发布页下载最新版本」（`dbUpgrade.updateAvailable` 需相应改写，属 locale 范围）。

### FE-07 · low · merge-artifact

**title**：供应商右键菜单的「连通性检查」没有套用卡片「更多」菜单的 `shouldShowTestEntry` 门控

**evidence**：
- 卡片：`src/components/providers/ProviderList.tsx:825-833` `onTest={shouldShowTestEntry(appId, provider.category, provider.meta?.providerType) ? handleTest : undefined}`。
- 右键菜单：`ProviderList.tsx:1012-1016` `onTest={handleTest}` 无条件传入；`ProviderMenuItems` 只要 `onTest` 为真就渲染该项（`src/components/providers/ProviderCardActions.tsx:256-261`）。
- `src/components/providers/connectivityEntry.ts:29-38`：official、`codex_oauth`/`xai_oauth`/`github_copilot`、以及所有非 claude/codex 应用均应隐藏。

**why**：#8 的入口可见性规则（「首期仅 claude / codex」「官方/动态端点不可探测」）只在卡片路径生效；同一张卡右键却能看到并打开测试弹窗。两条路径共用 `ProviderMenuItems` 却传不同的 `onTest`，是 `1349a4f84 feat(ui): … merge provider context menu` 合并菜单时漏掉的。

**suggestion**：`ProviderContextMenu` 调用处改为与 `renderCard` 同样的三元表达式（可抽一个 `testHandlerFor(provider)` 复用），并给右键菜单补一条与卡片同口径的测试。

### FE-08 · low · merge-artifact

**title**：`ProviderCard` 官网链接行 JSX 逐字重复两份，displayUrl 按钮三份

**evidence**：
- `src/components/providers/ProviderCard.tsx:494-524`（`websiteLinksRow`）与 `:760-789`（分支内联版本）是同一段标记：同样的 `data-testid="website-links"`、同样的 `Fragment`/双空格分隔/`claudeDefaultPlanLabel`。
- `:585-604`（`accountWebsiteRow` 的 displayUrl 兜底按钮）与 `:546-561`（`defaultUrlSubtitle` 的 displayUrl 按钮）也是同一段 className。
- 这段代码在 `e10535dac`（v4.0.40 overlay）、`756b7eb76`（v4.0.32 rebase）、`7927cf272`（v4.0.43 rebase）三个同步提交里反复出现，典型的冲突解决各留一份。

**why**：两处 `data-testid="website-links"` 同时存在于一棵树里（不同分支互斥所以测试不会同时命中），以后改链接渲染要改两处；已经出现细微漂移的风险（两处 className 完全相同只是因为还没人改）。

**suggestion**：`:756-789` 分支直接返回 `websiteLinksRow`；`accountWebsiteRow` 的兜底按钮抽成 `displayUrlButton` 常量与 `defaultUrlSubtitle` 共用。

### FE-09 · low · dead-orphan / merge-artifact

**title**：传了没人用的 prop、逐字重复的辅助函数

**evidence**：
- `src/components/providers/forms/ProviderPresetSelector.tsx:151` `categoryHint?: ReactNode;`：接口里声明，组件未解构、全仓无人传入（上游历史上 `84e75ad24` 加、`b999b07be` 删，fork 的导入提交 `62f7fdf8b` 又把它带回来）。
- `src/components/providers/forms/ProviderImportEntry.tsx:27` `appId: AppId;`（必填）：5 个调用点都传（ClaudeDesktopProviderForm:743、GrokBuildProviderForm:375、McodeProviderForm:283、PiProviderForm:1009、ProviderForm:2957），组件内只读 `source.appId`/`activeSource.appId`。
- `src/components/providers/forms/ProviderForm.tsx:369-372` `asRecord` 与 `:374-377` `asRecordOrEmpty` 函数体逐字相同，同一个文件里两个名字。
- `asTrimmedString` 三份：`ProviderForm.tsx:379`、`src/utils/providerCredentials.ts:22`、`src/utils/providerImport.ts:56`。
- 「当前模型」读取两套：`src/lib/providerModelIds.ts:77-95` `currentProviderModelId`（claude 只读 `ANTHROPIC_MODEL`）与 `src/utils/providerModelUtils.ts:106-133` `getCurrentModel`（claude Sonnet 优先、回退 `ANTHROPIC_MODEL`）。

**why**：都是死 prop / 重复实现，不改变行为，但 `categoryHint` 会让读者以为选择器还支持分类提示；`asRecordOrEmpty` 名字暗示与 `asRecord` 语义不同，实际没有。两套「当前模型」口径在 claude 上不一致（Sonnet 设置了但 `ANTHROPIC_MODEL` 为空时，一个有值一个为空）。

**suggestion**：删 `categoryHint`；`ProviderImportEntry` 去掉 `appId`（或真的用它做来源过滤）；`ProviderForm` 统一用 `asRecord`；`asTrimmedString` 抽到一个共享 util；在 `providerModelIds.ts` 注释里写明与 `getCurrentModel` 的口径差异，或让 `currentProviderModelId` 直接复用 `getCurrentModel`。

### FE-10 · low · suspicious

**title**：1M 表头「一键全选」在任一角色行为空时无法再取消，且绕过 Copilot 的逐行禁用

**evidence**：
- `src/components/providers/forms/ClaudeFormFields.tsx:837-846`：`oneMToggleValues = [...modelRoleRows.map(row => row.model), claudeModel]`，`allOneMEnabled = every(hasClaudeOneMMarker)`；空串角色行恒为 false。
- `:1495-1508`：`onCheckedChange` 用 `!allOneMEnabled` 决定开/关；对角色行直接 `onModelChange(row.modelField, setClaudeOneMMarker(row.model, !allOneMEnabled))`，不经 `handleRoleOneMChange`，也不看 `copilotLacksOneM`（逐行复选框在 `:1522`、`:1575-1581` 有禁用）。

**why**：表单默认只有兜底模型有值、角色行为空是常态。此时点表头：`allOneMEnabled` 为 false → 置为开；再点：角色行仍为空 → `allOneMEnabled` 仍是 false → 再次置为开。也就是只要有一个角色行没填，表头就永远只能「全选」不能「全不选」，与按钮语义相反（复选框此时显示 indeterminate）。另外对 Copilot 预设，表头会给没有 1M 版本的模型强行加 `[1m]`，立刻触发 `copilotOneMMismatches` 警告（`:1589-1597`），而逐行复选框对同样的模型是禁用的。两套 1M 入口语义不一致。

**suggestion**：`allOneMEnabled` 只对非空模型求值（`filter(m => m.trim())`），无可见模型时禁用表头；对角色行调用 `handleRoleOneMChange(row, next)` 以复用显示名同步与 Copilot 禁用判断。

### FE-11 · low · merge-artifact

**title**：Claude「一键设置」存在两套实现，应用内走不到的那套仍在

**evidence**：
- `src/components/providers/forms/ClaudeFormFields.tsx:1112-1131`：`if (onQuickSetModels) { … } else { for (const row of modelRoleRows) { onModelChange(...) } onModelChange(CLAUDE_AUTO_MODE_MODEL_FIELD, ...) }`。
- `onQuickSetModels` 的唯一传入点是 `src/components/providers/forms/ProviderForm.tsx:3092` `onQuickSetModels={handleQuickSetModels}`；`<ClaudeFormFields>` 在 src 中只有这一处渲染。

**why**：`else` 分支（逐字段 `onModelChange`，会连续触发多次配置更新）在应用内不可达，只有直接 render 组件的测试会走到。两套写入路径语义相近但不完全相同（合并写入 vs 逐字段），留着会在以后改 `applyQuickSetModelToSettings` 时漏改一处。

**suggestion**：把 `onQuickSetModels` 设为必填并删除 `else` 分支，或让 `else` 分支也调用 `applyQuickSetModelToSettings`；测试改为通过 `ProviderForm` 或 mock `useModelState` 覆盖。

### FE-12 · low · dead-orphan

**title**：fork 新增文件内的死导出 / 死组件

**evidence**：
- `src/components/ui/table.tsx:43-56`（`TableFooter`）、`:100-110`（`TableCaption`）：全仓无引用；唯一使用方 `ConnectivityTestDialog.tsx:37` 只导入 `Table/TableBody/TableCell/TableHead/TableHeader/TableRow`。
- `src/hooks/useConnectivityProbe.ts:161-164` 返回的 `clear`：src 中无调用（App 只解构 `results/probeAll/stopProbe`，`App.tsx:486-490`）。
- `src/config/forkOnlyLocaleKeys.ts:35,435` `export const FORK_ONLY_LOCALE_KEYS` / `FORK_REMOVED_LOCALE_KEYS`：只在本文件 `isForkLocaleKeyExempt` 里用，导出无外部消费者。
- 仅内部使用却 `export` 的类型（抽样）：`ConnectivityBadgeStatus`、`ProviderImportApplyHandlers`/`ProviderImportMode`/`UseProviderImportApplyOptions`、`ModelQuickSwitchDialogProps`、`ProviderImportEntryProps`、`SearchableModelMultiPickerProps`、`ConnectivityProbeStatus`、`ModelTestResults`/`ModelTestStatus`、`ConnectivityTestResponse`/`ConnectivityTestStatus`、`PiSettingsConfigInput`、`ProviderCredentials`、`ImportableConfigFields`/`ImportableProviderFields`、`ModelBadgeInfo`/`ModelCapableAppId`/`ProviderSettingsConfig`。

**why**：均为 fork 新增文件，不影响上游同步，但属于「没人引用的导出」。`ui/table.tsx` 是整份搬进来的 shadcn 组件，两个子组件从未被用。

**suggestion**：删 `TableFooter`/`TableCaption` 与 `useConnectivityProbe` 的 `clear`（或让 App 在 appId 切换时真的调用它）；其余类型去掉 `export` 或保持现状并接受 knip 报告。

### FE-13 · low · upstream-stale / dead-orphan（locale 交叉，文件本身在 src/）

**title**：`forkOnlyLocaleKeys.ts` 的注释与注册表同实际不符

**evidence**：
- (a) `src/config/forkOnlyLocaleKeys.ts:23-24` 写「上游移除了 `providerForm.requiredFields`，但 fork 的 Grok Build 表单仍在使用，因此重新补入 en 并登记为 fork 专属」；实际 `git grep -n "requiredFields" 19326c3ab -- src tests` 只命中该注释、注册表第 262 行和 4 个 locale 文件——最后一个使用点随上游 `344071905`（2026-12-14，v4.0.55）一起被 fork 同步掉了。
- (b) `forkOnlyLocaleKeys.ts:6-7` 称 `FORK_REMOVED_LOCALE_KEYS` 是「fork 的 en.json 有意不含」的 5 个 `streamCheck.*` 键；实际 fork 的 8 个语种文件都仍保留整块 `streamCheck`（en.json:3996-4008，含 `hint.blocked/refused/timeout/dns/tls` 共 11 个叶子键），`git log -S'"streamCheck": {'` 显示这块从未被删过。
- (c) `FORK_ONLY_LOCALE_KEYS` 397 个键中，按完整键字面量在 `src`+`tests`（排除 i18n 与注册表本身）检索，约 250 个没有任何引用（`sessionManager.*` 52、`proxy.*` 33、`settings.*` 32、`pi.prompts.*` 21、`mcp.*` 19、`geminiConfig.*` 15、`console.*` 13 …）。这些键在 upstream v4.0.62 en.json 中全部不存在。

**why**：(a)(b) 是注释/注册表陈述错误：一个已死键被以「仍在使用」为由复活并豁免校验，一组声称已删的键实际还在。(c) 说明注册表把「上游已删、fork 也不再用」的历史键当成了「fork 专属」来豁免 parity 校验——它们既不是 fork 功能所需，也不是上游所需，纯粹是同步包袱，而且每轮同步都要人工确认「清单零增删」。locale 文件本身由另一人审查，这里只报 `src/` 下注册表的问题并供交叉引用。

**suggestion**：(a) 从 `FORK_ONLY_LOCALE_KEYS` 与 4 个 locale 删除 `providerForm.requiredFields`；(b) 真正从 8 个语种删除 `streamCheck` 整块，或把注册表改为与现状一致；(c) 用「en.json 叶键 − upstream en.json 叶键 − src/tests 引用键」重算一次注册表，把无引用键按上游口径删除（fork 文档 `docs/HOW_TO_REBASE_UPSTREAM.md §4.17` 已有生成方法）。

### FE-14 · low · upstream-stale

**title**：`DevPanel` 硬编码的 fork 版本号停留在 `3.19.2-fork.1`

**evidence**：`src/components/devpanel/DevPanel.tsx:12-13`
```ts
// fork 仓库版本号（与 package.json/Cargo.toml/tauri.conf.json 三处保持一致）
const FORK_VERSION = "3.19.2-fork.1";
```
而 `package.json:3`、`src-tauri/Cargo.toml:3`、`src-tauri/tauri.conf.json:4` 均为 `4.0.62-1`。

**why**：fork 每轮同步都会 bump 版本号，但这个常量从未跟着改，注释里的「保持一致」已失效。面板只在 `IS_FORK_BUILD && DEV_PANEL_ENABLED` 下可见，影响很小。

**suggestion**：改用 `getVersion()`（AboutSection 已有同样用法），或删掉这行改读 `package.json` 注入的常量；至少修正注释。

### FE-15 · low · merge-artifact

**title**：重复的默认值与比较器

**evidence**：
- `src/components/settings/sections/GeneralSection.tsx:439-445`：`settings.visibleSidebarPanels ?? { skills: true, sessions: true, mcp: true, prompts: true, batchTest: true }`，与 `src/config/appConfig.tsx:51-57` `DEFAULT_VISIBLE_SIDEBAR_PANELS` 逐字相同。
- `src/lib/query/mutations.ts:38-59` `sortProvidersForInsert`：与上游 `src/lib/query/queries.ts:12-30` 的 `sortProviders` 比较器逐字相同（`useDragSort.ts:40` 另有一份变体）；注释自己写明「与 useDragSort / queries 中的排序保持一致」。

**why**：两处都是「复制一份以保持一致」，没有共享来源。侧边面板再加一个开关时要改两处；上游若调整排序规则（例如 `sortIndex` 缺失时的位置），fork 的「插入顶部」会按旧规则让位，把新供应商放错位置。

**suggestion**：`GeneralSection` 直接 `import { DEFAULT_VISIBLE_SIDEBAR_PANELS }`；`sortProvidersForInsert` 改为从 `queries.ts` 导出上游比较器后复用（会动到上游文件，可改为在 fork 侧加一个与上游同源的测试来锁住两者一致）。

### FE-16 · low · dead-orphan

**title**：`hidden` 预设过滤目前全是空操作，且 gemini 分支没有套用

**evidence**：
- fork 新增了 8 个 `hidden?: boolean`（gemini/grokBuild/hermes/openclaw/opencode/pi/zcode 各 preset 接口）和 Copilot/Kimi/Grok/Pi/Mcode/WorkBuddy 表单的 `.filter(… !preset.hidden)`。
- `git grep -n "hidden: true" 19326c3ab -- src/config` 与上游 v4.0.62 均为 0 条（上游 `b9fd5d99a` 已把 Mistral 取消隐藏，Copilot 预设也已恢复）。
- `src/components/providers/forms/ProviderForm.tsx:1126-1139` gemini/agy 分支仍只按 `!entry.preset.apiFormat` 过滤，没有过滤 `hidden`，尽管 `GeminiProviderPreset.hidden` 已被加上。

**why**：README #1 的「预设列表只过滤 hidden」在数据上没有对应物；这些接口字段和过滤分支现在不产生任何效果。不算错误，但属于「为不存在的数据铺的路」，并且 gemini 分支与其它分支不一致，容易让后来者误以为 hidden 在所有应用都生效。

**suggestion**：要么给确实想隐藏的预设标 `hidden: true` 并让 gemini 分支走同一个 `entriesFor`，要么把这批接口字段与过滤删掉，等真有需求再加。

### FE-17 · low · suspicious

**title**：`connectivityEntry.ts` 声称「与后端 `is_probe_capable` 同口径、三处共用」，实际应用范围只在前端写了两份

**evidence**：
- `src/components/providers/connectivityEntry.ts:12-14, 27`：注释「与后端 `is_probe_capable`（`commands/connectivity_test.rs:39-50`）同口径，三处共用」。
- `connectivityEntry.ts:34`：`(appId === "claude" || appId === "codex") && …`。
- `src/hooks/useConnectivityProbe.ts:13`：另有一份 `PROBE_SUPPORTED_APPS = new Set(["claude", "codex"])`。
- 后端 `src-tauri/src/commands/connectivity_test.rs:41`：`fn is_probe_capable(provider, _app_type: &AppType)` 的 `_app_type` 未使用，后端并不按应用限制。

**why**：注释与代码不一致；应用范围这一条规则在前端两处各写一份、后端没有。以后若放开 gemini 支持，只改一处就会出现「卡片显示入口但批量探针跳过」或反之。属注释/重复定义问题，不是同步错误。

**suggestion**：在 `connectivityEntry.ts` 里导出一个 `PROBE_SUPPORTED_APPS`（或 `isProbeSupportedApp(appId)`），让 `shouldShowTestEntry` 与 `useConnectivityProbe` 共用；注释改为「应用范围仅前端限制，后端按 provider 判定」。

### FE-18 · low · dead-orphan（locale 交叉）

**title**：更新域孤儿文案键

**evidence**：对 fork `en.json` 的 `autoUpdate.*` / `dbUpgrade.*` / `settings.updat*` / `settings.portableUpdateHint` / `nav.settingsHasUpdate` 逐个在 `src`（排除 i18n）检索，无引用的有：`autoUpdate.toggle`、`.toggleHelp`、`.unsupported`、`.readyTitle`、`.readyBody`、`.readyBodyRouting`、`.later`、`.installNow`、`.installFailed`、`.downloadingInline`、`.downloadedInline`（11 个）；`settings.updating`、`settings.portableUpdateHint`、`settings.updateFailed`；`dbUpgrade.preparing`、`dbUpgrade.downloading`。`forkOnlyLocaleKeys.ts:7-8` 记载 updater 域「按 Q1=A 保留 fork 现状」。

**why**：这是 fork 有意保留（为了让上游键校验通过），不是同步失误；列出供 locale 审查者与 FE-05 一起决定：如果按 FE-05 的建议彻底移除更新 context，这些键连同 `settings.updateTo`/`settings.updateAvailable`/`nav.settingsHasUpdate`（目前只被不可达分支引用）都可以一并清理。

**suggestion**：与 FE-05 一并处理；locale 文件本身不在本审查范围。

---

## 3. 对任务中 5 个重点问题的直接回答

1. **upstream-stale / 被吃掉的上游功能**：未发现上游 v4.0.45–v4.0.62 新增的前端代码被吃掉（fork 删除的每一行都能回溯到有意移除或纯移动）。真正的 upstream-stale 是语义层面的：FE-04（Haiku 1M 旧规则）、FE-14（版本号）、FE-13(a)（已死键被当作在用）。删除的 3 个文件没有留下悬空引用、孤儿类型或未用 mock；留下的是孤儿 i18n 键（FE-13(b)、FE-18）。
2. **merge-artifact**：FE-01（Stack 高级区误门控）、FE-02（API 格式选择器半截搬迁）、FE-03（导入对 ZCode 半截接线）、FE-07（右键菜单未门控）、FE-08（重复 JSX）、FE-09（死 prop / 重复函数）、FE-11（一键设置双实现）、FE-15（重复默认值与比较器）。
3. **dead-or-orphan**：FE-05（更新链路死分支）、FE-09、FE-12、FE-16。
4. **更新入口**：没有「点了什么都不做」的按钮——「检查更新」「升级应用」「打开发布页」都会打开 tunecc 的 releases 页；问题在于死分支（FE-05）与 `DatabaseUpgrade` 的两处误导文案（FE-06）。上游 v4.0.60 新加的「下载中禁用按钮」（`8cb37ad54`）随功能一起被移除，属预期。
5. **托盘面板 / App.tsx / AddProviderDialog 与上游 v4.0.61–62**：没有互相踩踏。上游 v4.0.60–62 没有提交触及 `src/tray-panel`；触及 universal 的 3 个提交（`16169a18e`、`bfaf7bf7f`、`12c76c183`）与 `d510f7652`（mutations.ts +144 行）的新增行在 fork 中 0 缺失；fork 对 `mutations.ts` 的改动是纯新增的两个 hunk，位于上游逻辑之后。

---

## 4. 未核实（推测，供参考）

- **U-1 ProviderCard 双链接时丢弃套餐后缀**：`ProviderCard.tsx:526-527` 在 `websiteLinks.length > 1` 时直接返回 `websiteLinksRow`，跳过了 `:528-545` 带 `planSuffix()` 的分支。只影响同时填了两个官网链接且有订阅套餐的供应商，未确认是否存在这种组合，也未跑 UI 验证。
- **U-2 `buildPiSettingsConfig` 搬出上游文件后的漂移风险**：`src/utils/piProviderConfig.ts` 与上游 v4.0.62 `PiProviderForm.tsx` 内的同名函数目前逐字一致（上游自 `84e75ad24` 起未改）。但上游以后若改其内部那份，fork 不会产生冲突提示，会静默分叉。现在不是问题，属于结构性风险。
- **U-3 `useProviderImportSources` 的加载成本**：`src/components/providers/forms/hooks/useProviderImportSources.ts:44-84` 在每个表单挂载时对所有其它可见应用各发一次 `providersApi.getAll`，不论用户是否打开导入弹窗。注释已说明是有意为之；上游每新增一个应用都会放大这个成本，未量化。
- **U-4 `SearchableModelPicker` 的覆盖范围**：README #6 写「以及各 ProviderForm」，实际只在 Claude（经典）、Copilot、Gemini 三个表单生效（经 `ModelInputWithFetch`）；Codex/Hermes/Kimi/OpenClaw/OpenCode/Pi/Qoder/WorkBuddy/Codebuddy 等仍用上游 `ModelDropdown`。无法从代码判断这是有意分期还是遗漏，未列为问题。
- **U-5 测试是否被改弱**：不在本审查范围（`tests/` 另有人处理）。只确认了 fork 删除的 `AutoUpdatePrompt.test.tsx`、`UpdateContext.autoUpdate.test.tsx` 对应已删除的功能，且 src/tests 中没有残留对已删模块的 mock。
