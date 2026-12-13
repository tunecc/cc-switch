# 目标

让 fork 的「模型快捷切换」对 Grok Build 真正可用：卡片模型徽章与弹窗按 Grok Build 自己的配置格式读取当前模型，应用模型时按同一格式写回，使 Grok CLI 实际使用所选模型。

## 背景（取证于 2026-12-13，基线 `76714d2fd` = `v4.0.53-1`）

- Grok Build 的 `config.toml` 用 `[models] default = "<别名>"` 指向一张 `[model."<别名>"]` 表，表内的 `model` 才是发给上游的真实模型。上游自 v4.0.0（`1c0ee0c58`，2026-07-17）加入 Grok Build 支持起就是这个结构：编辑表单经 `src/utils/grokBuildConfig.ts` 读写，后端 `grok_config::validate_config_toml` 按此结构校验，写入 live 配置时后端按 `[models] default` 取表（`src-tauri/src/live/project/grok.rs`）。
- fork 的 `src/utils/providerModelUtils.ts` 把 grokbuild 并入 codex 分支，用 `extractCodexModelName` / `setCodexModelName` 读写 TOML **顶层**的 `model`。这是 fork v3.20 时代 Grok 预设以 Codex 风格 TOML 作载体时留下的做法（`src/config/grokBuildProviderPresets.ts` 的载体至今仍是 Codex 风格，由表单转换成 Grok 结构）。
- 后果：
  1. 徽章读不到模型——真实配置里没有顶层 `model`，卡片只显示「未设置模型」占位。
  2. 点「应用」后，`setCodexModelName` 在第一个表头前插入 `model = "…"`，与 `[model."…"]` 表冲突，整个文件变成非法 TOML（实测：Python `tomllib` 报 `Cannot overwrite a value`，前端用的 smol-toml 报 `trying to redefine an already defined table or value`）。
  3. 后端 `ProviderService::update` 在保存前调用 `validate_provider_settings` 拒绝，弹窗提示「Grok Build config.toml 格式错误」，原配置不变。也就是说功能对 Grok Build 一直不可用，但没有数据损坏。
- 已发布的规格 `docs/comet/specs/provider-model-quick-view-switch/spec.md` 在「卡片显示当前模型」「模型写回契约」两条 Requirement 里也写着 grokbuild 读/写顶层 `model`，需随实现一并更正。
- 已核对的相邻事实：
  - 弹窗「拉取模型」的凭据提取（`src/utils/providerCredentials.ts`）已经用 `parseGrokBuildConfig` 按 Grok 结构读取，无需改动。
  - 非官方 Grok Build 供应商保存时，后端要求 `[models] default` 指向一张字段齐全的表，所以已保存的自定义供应商一定读得到模型；官方卡（`category = "official"`）的 config 可以为空，或只含非模型设置。
  - 自定义供应商的 config 由表单用 `stringifyToml` 生成，没有手工注释；按「解析 → 修改 → 重新序列化」写回不会丢失用户内容。
- 需求来源：用户原话「按第一种方案开一个 Comet change 来修」，指上一条回复中提出的方案（读写改用 Grok Build 自己的格式、保留其他表、官方卡不显示快捷切换、测试换成真实 Grok Build TOML）。

# 范围

## 关键决定

- **D1 对齐 Grok Build 原生格式（用户确认）**：读取与写回都按 `[models] default` → `[model."<别名>"]` 进行，与上游表单和 Grok CLI 实际读取的键一致。
- **D2 官方登录卡不显示快捷切换（用户确认）**：`category` 为 `official` 的 Grok Build 卡片不渲染模型徽章、占位按钮，也不挂载弹窗。官方卡走 Grok CLI 自带的登录与内置模型，没有自定义模型表可读写。
- **D3 徽章显示真实模型**：显示所选表里的 `model`；别名与它不同时，悬停提示为「别名 → 模型」。
- **D4 应用时保留其他表**：已有表的模型就是所选模型时只切换 `default`；否则以当前所选表为模板新建一张表再切换 `default`。不删除任何已有表，用户可以再切回去。不直接复用上游 `updateGrokBuildConfig` 的写回，因为它在别名变化时会删除旧表。
- **D5 读不到就是未设置**：config 为空、不可解析、没有 `[models] default` 或所指表不存在时，一律视为没有模型，不编造默认模型，也不读取顶层 `model`。
- **D6 实现位置**：读写逻辑放在新建的 fork 专属模块 `src/utils/grokBuildModelConfig.ts`，`providerModelUtils.ts` 的 grokbuild 分支改为调用它。上游文件 `grokBuildConfig.ts`、Rust 后端与 locale 都不改。

## 目录结构

### 新建

- `src/utils/grokBuildModelConfig.ts`：fork 专属纯函数模块。`readGrokBuildModel` 读取当前真实模型与别名；`applyGrokBuildModel` 按原生格式写回。
- `src/utils/grokBuildModelConfig.test.ts`：上述两个函数的用例，夹具为真实的 Grok Build TOML。

### 修改

- `src/utils/providerModelUtils.ts`：`getCurrentModel`、`extractModelBadgeForProvider`、`applyModelToSettings` 的 grokbuild 分支改走新模块；新增 `supportsModelQuickSwitch`（官方 Grok Build 卡返回 false）。
- `src/utils/providerModelUtils.test.ts`：grokbuild 用例从 Codex 形状的夹具换成真实 Grok Build TOML。
- `src/components/providers/ProviderCard.tsx`：徽章/占位按钮的渲染条件和弹窗挂载条件改用 `supportsModelQuickSwitch`。
- `tests/components/ProviderCard.modelBadge.test.tsx`：增加 Grok Build 自定义卡与官方卡的用例。
- `README.md`：第 5 节补充 Grok Build 的读写口径；第 20 节的「已知差异（本轮未处理）」改为已修复。
- `docs/HOW_TO_REBASE_UPSTREAM.md`：§4.25 的同一条「已知差异」改为已修复；§3 表中 `providerModelUtils.ts` 一行注明 grokbuild 走 fork 专属模块。
- `docs/comet/changes/fix-grokbuild-quick-switch/specs/provider-model-quick-view-switch/spec.md`：完整目标规格，归档时发布到 `docs/comet/specs/provider-model-quick-view-switch/spec.md`。

### 明确不建

- 不新建 locale 键（沿用现有「未设置模型」等文案）。
- 不新增 Rust 代码。

# 非目标

- 不改变 claude / codex / gemini 的模型读取、写回、1M 标记与自动审查模型行为。
- 不修改上游文件 `src/utils/grokBuildConfig.ts`、`GrokBuildProviderForm.tsx` 和 Rust 后端。
- 不为 Grok Build 官方登录卡增加自定义模型入口，也不改它的 `config.toml` 编辑页。
- 不改弹窗的成功提示文案。它对非 claude 应用也显示「包含自动审查模型」，属既有文案问题，不在本次范围内。
- 不包含发版：推送 main、打 tag 在归档后由用户决定。

# 验收示例

- **A1 徽章读取**：Grok Build 供应商的 config 为合法 TOML 且 `[models] default` 指向存在的表时，`getCurrentModel("grokbuild")` 返回该表的 `model`（去首尾空白）；该值为空或不是字符串时回退为别名。徽章 label 为该值，别名与它不同时 title 为「别名 → 模型」，否则为模型本身。
- **A2 不编造、不读顶层**：config 缺失或为空白、不可解析、没有 `[models] default`、所指表不存在，或只有顶层 `model = "…"` 时，读取结果为空字符串，徽章提取结果为 `null`。
- **A3 已有同模型的表**：应用模型 M 时，若存在 `model` 为 M 的表，只把 `[models] default` 改为该表的键，所有表的内容与 `[models]` 下的其他键保持不变；有多张候选时优先当前所选表，否则取文档顺序的第一张。
- **A4 新建表**：若没有 `model` 为 M 的表，则新建一张，键为 M（已被占用时依次用 `M-2`、`M-3`…）。模板为当前 `default` 所指的表，没有则取文档顺序的第一张，再没有则为空表；复制模板的全部字段后把 `model` 设为 M，并让 `default` 指向新表。其他表、`[models]` 下的其他键（如 `web_search`）和根下的其他键（如 `mcp_servers`）原样保留。
- **A5 新建表的 `name`**：模板的 `name` 为空、等于模板的旧 `model` 或等于模板的键名时写为 M，其余情况保留用户自定义的名称。
- **A6 合法且不可变**：写回结果不含顶层 `model` 键，能被 smol-toml 解析，`getCurrentModel` 读回 M；入参 `settingsConfig` 不被修改。`config` 不是字符串、为空白或不可解析时，返回内容相同的深拷贝。
- **A7 官方卡与入口**：`category` 为 `official` 的 Grok Build 卡片不渲染模型徽章、占位按钮，也不挂载快捷切换弹窗；非官方的 Grok Build 卡片照常显示徽章或占位并能打开弹窗；claude / codex / gemini 的入口行为不变（现有用例继续通过）。
- **A8 后端接受写回结果**：对字段齐全的真实 Grok Build 配置应用新模型后，结果通过后端保存时的校验规则（`grok_config::validate_config_toml`：合法 TOML，`[models] default` 指向存在的表，表含 `model` / `base_url` / `name` / `api_backend` / `context_window` 以及 `api_key` 或 `env_key` 之一）。证据为以后端校验函数实测前端写回结果，加上前端用例。弹窗的「当前模型」显示与「拉取模型」沿用现有逻辑。
- **A9 检查通过**：改动的 vitest 用例与前端全量 vitest、`pnpm typecheck`、`pnpm format:check`、`pnpm knip` 全部通过。
- **A10 文档与规格**：README 第 5 节写明 Grok Build 的读写口径，第 20 节与 HOW_TO §4.25 的「已知差异（未处理）」改为已修复；能力规格更新为本 change 的完整目标规格。

# Open questions

无待决问题。

# 归档后的交付步骤

不属于验收项，归档后由用户决定是否执行：

- 推送 `main`（带租约的 `--force-with-lease` 仅在非快进时使用，本次预计为快进）。
- 如需发版，创建并推送 annotated tag `v4.0.53-2`，指向归档提交。
- 按用户规则清理本次的 worktree `.worktrees/fix-grokbuild-quick-switch` 和分支 `comet/fix-grokbuild-quick-switch`。
