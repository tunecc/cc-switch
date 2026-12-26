# 审查上下文包（子代理共用）

## 你在做什么

你在审计一个 fork 仓库的「上游同步」质量。fork = tunecc/cc-switch（本仓库），上游 = farion1231/cc-switch。
fork 每隔几天把 fork 提交重放到上游新 tag 之上，历次由较弱的模型解决冲突。现在的任务是**独立审查同步结果里有没有做错的地方**。
这是一次只读审计：**不修复、不改任何文件、不运行测试/构建/安装、不 push**。

## 路径与参照

- 仓库（worktree，HEAD = `19326c3ab`，即 fork 当前 main）：`/Users/tune/Downloads/ccs/cc-switch/.worktrees/audit-upstream-sync-quality`
  - 读 fork 当前文件：直接用 Read 工具读这个目录下的文件。
- 上游基线：tag `v4.0.62^{}`。看上游版本某文件：`git -C <仓库> show 'v4.0.62^{}':<path>`
- 看某个更早的上游版本：`git -C <仓库> show 'v4.0.50^{}':<path>`（上游 tag 形如 `v4.0.50`）
- 看某行/某段代码的来历：`git -C <仓库> log --format='%h %ad %s' --date=short -S'<片段>' -- <path>`（可加 `v4.0.62^{}` 限定只看上游历史，或 `19326c3ab` 看含 fork 的历史）
- fork 相对上游的差异：`git -C <仓库> diff 'v4.0.62^{}' 19326c3ab -- <path>`
- 预先切好的差异文件在 `/tmp/audit-uqs/diff/`（`src-modified.diff`、`src-tauri-modified.diff`、`tests-modified.diff`、`config.diff`、`readme.diff`、`name-status.txt`）。
- 注意：`/Users/tune/Downloads/ccs/cc-switch`（主目录）正在后台跑检查，**不要在那里运行任何命令**；命令一律带 `-C` 指向上面的 worktree。
- 只用轻量命令（git log/show/diff/grep、Read）。不要运行 pnpm/cargo/npm/node。

## fork 有意的改动（README 记载的「与上游的差异」，属于预期）

1. **添加供应商：左键直达自定义，右键选预设**（App.tsx、AddProviderDialog、ProviderPresetSelector、presetStep、ProviderEmptyState、托盘面板）。预设列表只过滤 `hidden`。
2. **供应商右键菜单一键置顶/置底；新增供应商默认插到列表顶部**（ProviderCardActions、ProviderList、mutations、后端 dao/providers.rs）。
3. **Claude 表单**：API 格式选择器移到请求地址旁；删掉 API 格式长说明；1M 表头一键全选。
4. **第二个官网链接 `websiteUrl2`**（schema、迁移/备份、表单 BasicFormFields/EndpointField 等、ProviderCard）。
5. **从其他应用导入供应商六个字段**（ProviderImportEntry、useProviderImportApply、useProviderImportSources、utils/providerImport.ts）。
6. **可搜索模型选择器**（SearchableModelPicker、SearchableModelMultiPicker、ModelInputWithFetch，以及各 ProviderForm）。
7. **主页模型徽章与快捷切换**（providerModelUtils、ModelQuickSwitch、providerModelIds、ClaudeFormFields 的角色字段与自动模式模型同步 `CLAUDE_CODE_AUTO_MODE_MODEL`）。覆盖 Claude、Codex、Gemini、Grok Build；Antigravity 不参与。
8. **供应商逐模型连通性测试 + 批量检测**（ConnectivityTestDialog、ConnectivityBadge、connectivityEntry、useConnectivityTest、useConnectivityProbe、后端 services/connectivity_test、commands/connectivity_test.rs、schema 表）。**同时 fork 有意移除了上游旧的 `stream_check` 可达性探测链路**（删除 `src/lib/api/connectivity-check.ts`、`src/hooks/useStreamCheck.ts`、`src-tauri/src/commands/stream_check.rs`、`dao/stream_check.rs`、`services/stream_check.rs`，表结构保留）。
9. **侧边栏面板显隐开关**（Sidebar、SettingsPage/GeneralSection、后端 settings.rs、appConfig）。
10. **托盘左键切换主窗口**（tray.rs、tray_panel.rs、tray-panel/TrayPanel.tsx、tray-panel/api.ts）。
11. **Fork 构建标识**：编译期 `IS_FORK_BUILD` / `__CCS_FORK_BUILD__`（forkBuild.ts、vite-env.d.ts、vite.config.ts、vitest 配置）、DevPanel、`dev:fork` 脚本、tauri.dev.conf.json。
12. **关闭应用内自动更新**：移除 `tauri-plugin-updater`（Cargo.toml/Cargo.lock、lib.rs、commands/misc.rs 的 `check_app_update_available` 桩、commands/settings.rs、UpdateContext.tsx、lib/updater.ts、AboutSection.tsx、DatabaseUpgrade.tsx、删除 AutoUpdatePrompt.tsx 及其测试、capabilities/default.json、tauri.conf.json `createUpdaterArtifacts: false`、release.yml 裁剪、package.json）。
13. **发布/CI 边界**：仓库为 tunecc/cc-switch、只有带 `-N` 后缀的 tag 触发 Release、只发 Windows x64 与 macOS arm64、`codegen-units = 1`、rerun-unstarted.yml、保留 WSL2 契约测试与 nextest。
14. **fork 专属 locale 键**（另有人处理，不用你管 locale 文件本身）。
15. **小调整**：Claude 表单高级面板只在模型映射真正自定义时自动展开；快捷切换弹窗滚轮滚动修复；兜底模型快捷设置按钮对齐。
16. fork 新增了大量测试；为了 fork 行为改写了一部分上游测试（预期内，但要判断有没有「把测试改弱」）。

## 每一处差异要归的类

- `fork-intended`：实现上面列的 fork 功能，或是它们的必然结果（例如为连通性测试加的字段）。
- `upstream-stale`：fork 里留着**上游后来已经改掉/删掉的旧上游代码**，或上游重命名/重构后 fork 代码没有跟上（还在用旧的导出、旧签名、旧文案键），即「上游应改未改」。
- `merge-artifact`：冲突解决残留——两边逻辑都保留造成重复实现、半截接线、无用的参数/prop、注释与代码不一致、顺序错位。
- `dead-or-orphan`：fork 改动后留下的死代码、没人引用的导出/文件/模块（`#[allow(dead_code)]`、被 knip 配置豁免的东西也要算）。
- `suspicious`：其他值得注意的：测试被改弱（断言变松、删用例、加 skip/todo、从精确匹配改成模糊匹配）、`@ts-ignore`/`eslint-disable`/`#[allow(...)]`、注释掉的代码、调试残留、明显 bug。

## 输出要求

把完整结果写到指定的 `/tmp/audit-uqs/review-<name>.md`，包含：

1. **逐文件结论表**：每个文件一行——路径 | 归类（可多个，标注 hunk 位置）| 一句话说明。**范围内的每个文件都必须有结论**，不能漏。
2. **问题清单**：每条含 `ID`、`severity`（high / medium / low）、`title`、`evidence`（fork HEAD 下的 `文件:行号`，必要时给出上游对应内容或提交号）、`why`（为什么是问题、影响什么）、`suggestion`（建议怎么修，不要真的改）。
   - 每条都必须是你**实际读过代码后**确认的；推测性的单独放进「未核实」小节，不要混进问题清单。
3. 最后在回复消息里给 5 行以内的摘要 + 文件路径。

判断时 Remember：这是审计，不是重写。宁可少报一条没把握的，也不要把 fork 有意为之的东西报成问题；但对「测试被改弱」「上游新代码没进来」要格外敏感。
