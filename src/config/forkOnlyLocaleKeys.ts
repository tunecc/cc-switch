/**
 * Fork 专属的界面文案键（fork 构建才有，上游 en.json 中不存在）。
 *
 * 上游 v4.0.31 起 `tests/config/localeParity.test.ts` 要求 8 个语种与 en.json 一致；
 * fork 自有功能的文案只随 en/zh（部分 ja/zh-TW）维护，因此该测试用这份清单跳过
 * fork 专属键的跨语种校验。清单外的键（上游键与其它语种键）仍严格按 en.json 校验，
 * 不做任何宽松豁免。
 *
 * 2026-12-27 按 M-08 审计重算（口径：当前 en 叶键 − 上游 v4.0.62 en 叶键 − `src` 精确
 * 引用键）：保留 105 个真正在用的键，其中 100 个在 `src` 有精确字面量引用，5 个由
 * `ConnectivityDetailDialog.tsx` 的 `connectivityTest.${key}` 动态拼接（requestUrl /
 * requestHeaders / requestBody / responseHeaders / responseBody）；其余 292 个无引用
 * fork 键已从 en / zh / ja / zh-TW 删除。原 streamCheck 删除豁免声称 5 个
 * `streamCheck.*` 键“fork 有意不含”，实际 8 个语种与上游 en 都有这些上游键，因此移除
 * 该豁免，改按普通上游键校验；原注释误称 `providerForm.requiredFields` 有调用方，
 * 实际无引用并已删除。
 * 同时删除 L-15 的 16 个更新域无引用上游键（`autoUpdate.*` 11 个、`settings.updating` /
 * `settings.portableUpdateHint` / `settings.updateFailed`、`dbUpgrade.preparing` /
 * `dbUpgrade.downloading`），它们不属于 fork 专属键清单。
 * 生成方法见 docs/HOW_TO_REBASE_UPSTREAM.md §4.32。
 */
export const FORK_ONLY_LOCALE_KEYS: ReadonlySet<string> = new Set([
  "connectivityCheck.batchHint",
  "connectivityCheck.batchTest",
  "connectivityCheck.stopBatchHint",
  "connectivityCheck.stopping",
  "connectivityTest.addToTest",
  "connectivityTest.advancedParams",
  "connectivityTest.alreadyInList",
  "connectivityTest.customBody",
  "connectivityTest.customHeaders",
  "connectivityTest.defaultTestModel",
  "connectivityTest.defaultTestModelNone",
  "connectivityTest.disclaimer",
  "connectivityTest.errorInfo",
  "connectivityTest.failed",
  "connectivityTest.firstByteMs",
  "connectivityTest.invalidJson",
  "connectivityTest.maxTokens",
  "connectivityTest.model",
  "connectivityTest.noTestableModels",
  "connectivityTest.paramsSaveFailed",
  "connectivityTest.paramsSaved",
  "connectivityTest.prompt",
  "connectivityTest.requestBody",
  "connectivityTest.requestDetails",
  "connectivityTest.requestHeaders",
  "connectivityTest.requestUrl",
  "connectivityTest.responseBody",
  "connectivityTest.responseHeaders",
  "connectivityTest.results",
  "connectivityTest.running",
  "connectivityTest.saveParams",
  "connectivityTest.searchAdd",
  "connectivityTest.selectAll",
  "connectivityTest.selectModelFirst",
  "connectivityTest.selectedCount",
  "connectivityTest.start",
  "connectivityTest.statFailed",
  "connectivityTest.statPending",
  "connectivityTest.statRunning",
  "connectivityTest.statSelected",
  "connectivityTest.statSuccess",
  "connectivityTest.status",
  "connectivityTest.stream",
  "connectivityTest.success",
  "connectivityTest.temperature",
  "connectivityTest.timeoutSecs",
  "connectivityTest.title",
  "connectivityTest.totalMs",
  "connectivityTest.waiting",
  "devpanel.badge",
  "devpanel.buildMode",
  "devpanel.description",
  "devpanel.forkBuild",
  "devpanel.title",
  "devpanel.upcomingFeatures",
  "devpanel.upcomingFeaturesHint",
  "devpanel.upstreamSync",
  "devpanel.upstreamSyncPending",
  "devpanel.version",
  "provider.addProviderTip",
  "provider.quickMoveAlreadyBottom",
  "provider.quickMoveAlreadyTop",
  "provider.quickMoveBottom",
  "provider.quickMoveTop",
  "provider.websiteUrl2",
  "providerCard.action.quickModel",
  "providerForm.modelOneMToggleAll",
  "providerForm.noModelsFound",
  "providerForm.quickSetSuccessWithReview",
  "providerForm.searchModels",
  "providerForm.websiteUrl2Placeholder",
  "providerImport.button",
  "providerImport.confirm",
  "providerImport.dialogDescription",
  "providerImport.dialogTitle",
  "providerImport.emptyNotes",
  "providerImport.field.apiKey",
  "providerImport.field.baseUrl",
  "providerImport.field.name",
  "providerImport.field.notes",
  "providerImport.field.websiteUrl",
  "providerImport.field.websiteUrl2",
  "providerImport.fieldsEmpty",
  "providerImport.fieldsTitle",
  "providerImport.label",
  "providerImport.noAddress",
  "providerImport.overwriteWarning",
  "providerModel.appliedOneMOnly",
  "providerModel.applyFailed",
  "providerModel.applyOneM",
  "providerModel.currentModel",
  "providerModel.noCredentials",
  "providerModel.notSet",
  "providerModel.oneMBadge",
  "providerModel.oneMEnabledHint",
  "providerModel.title",
  "settings.sidebarPanels.batchTest",
  "settings.sidebarPanels.description",
  "settings.sidebarPanels.mcp",
  "settings.sidebarPanels.prompts",
  "settings.sidebarPanels.sessions",
  "settings.sidebarPanels.skills",
  "settings.sidebarPanels.title",
  "universalProvider.websiteUrl2",
  "universalProvider.websiteUrl2Placeholder",
]);

/** 一致性测试用：fork 专属键不参与跨语种校验。 */
export const isForkLocaleKeyExempt = (key: string): boolean =>
  FORK_ONLY_LOCALE_KEYS.has(key);
