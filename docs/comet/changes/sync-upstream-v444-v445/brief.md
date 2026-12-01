# 目标

将 fork `tunecc/cc-switch` 的 `main` 从上游已发布 tag `v4.0.43` 同步到 `v4.0.45`，最终基线为 peeled commit `be8dddcd32499b554626f5d417bf9a09cbbdb52d`（annotated tag 对象 `922a571124df685b7c05b015af20bbf5348f3d23`，日期 2026-11-29）。按原顺序重放 `v4.0.43..main` 的 234 个 fork 提交，fork 版本号从 `4.0.43-1` 更新为 `4.0.45-1`。上游本轮功能与修复全部落地（fork 已裁剪或已移除的功能域除外），fork 全部魔改保留且可用，无丢失、无行为回归。

用户要求：继续同步上游更新并保留自己的修改；如果上游实现了 fork 已有功能，必须先询问用户，分析保留上游实现、fork 实现或混合实现哪一种更好，再按用户决定执行。

# 范围

## 同步区间与取证

- 目标基线：已发布 annotated tag `v4.0.45`，tag 对象 `922a571124`，peeled commit `be8dddcd3`。
- 本轮区间：`v4.0.43..v4.0.45`，现取 91 个提交（v4.0.44 36 个、v4.0.45 55 个）、369 个文件、+26,510/−10,513；上游新增文件 44 个、删除 10 个、修改 315 个。
- 同步前 fork main：`44a75d7254933f2886f1321cfb4efff3c0608548`；`v4.0.43..main` 现取 234 个提交。
- `v4.0.45` 之后的 `upstream/main` 有 11 个未发布提交，本轮不纳入（沿用历轮「只锁已发布 tag」口径）：Codex per-model Fast/Lite 三项、agy 桌面登录/终端加固三项、Gemini/Claude 代理修复两项、CI 分层、Windows agy 后台刷新、THB 显示货币。
- 两侧共同改动 55 个文件；共享文件按 `docs/HOW_TO_REBASE_UPSTREAM.md` §3/§4 合并，保留 fork 语义并接纳上游新增。
- 取证性 fetch 只允许 `git fetch upstream --tags`（不带 prune）或 `git fetch upstream tag <name>`。本轮首次取证实际执行过一次 `git fetch upstream --tags --prune`，偏离手册的 no-prune 约定；影响仅为 upstream 远端跟踪引用，未删除 origin、本地分支或本地 tag，后续 fetch 严格使用不带 prune 的命令。
- 工作区：用户已选择独立 worktree（`.worktrees/sync-upstream-v444-v445`，分支 `comet/sync-upstream-v444-v445`）；主目录未跟踪的 `scripts/clean-target.sh` 保持原样，不纳入本轮提交。
- 同步方式沿用完整 `git rebase v4.0.45`，重放全部 234 个 fork 提交，不 cherry-pick、不 merge；冲突共享文件取上游结构并叠加 fork 必要语义。

## 上游主题（v4.0.44–v4.0.45）

1. **ZCode 新应用**（#9824 及后续）：第 18 个受管应用，additive 多供应商；`~/.zcode/v2/provider_config.json` 个人层、模型上下文/输出上限、`~/.zcode/cli/config.json` MCP、`AGENTS.md` Prompts、SQLite 会话/用量、深链接、GLM Coding Plan 套餐额度；Apps 页不提供安装升级。
2. **Antigravity 账号改造**（v4.0.44）：移除借用 agy OAuth client 的登录/续期/直连额度请求；添加账号走 `agy /logout` + `/login`，额度只读 `agy /usage`，非当前账号使用最后快照，套餐行移除。
3. **Antigravity 桌面登录同步**（#9999）：切号/登录核验后清理桌面缓存并同步独立令牌；添加账号中途退出时恢复原登录；失效账号重登识别同账号。
4. **Antigravity 第三方卡切换式**（v4.0.45）：写 `~/.gemini/config/config.json` 顶层 `gateway`/`models`，支持 genai/openai 协议、模型行列表、CA 证书、配置预览；主按钮由打开终端改为切换；托盘按供应商卡片展示并切换；启动导入当前网关。
5. **Claude Desktop 完整 URL**（#8713）：模型映射卡新增完整 URL 开关，避免版本段被重复拼接；切回直连或换预设时复位，官方/托管登录不显示。
6. **Skills 发现与安装**：发现页缓存、HEAD 默认分支解析、最多 3 仓库并发下载（#10061）；skills.sh 隐藏目录回退；Windows 软链接失败时回退目录 junction。
7. **模型列表过滤**（#10026）：按 new-api `supported_endpoint_types` 过滤图片、视频、向量、重排模型；无标注或异常形状保留。
8. **表单与输入法**：Claude、Pi、Claude Desktop 的输入框接入 `ImeSafeInput`（#6648）；Pi/Kimi 提取 `normalizeProviderKey`；Pi 模型提交与 JSON 草稿一致性守卫。
9. **托盘与账号修复**：Copilot 无用量配置也显示额度；托盘面板高度上限 620→760；只显示 Grok Build 时显示 xAI 卡；非当前 agy 账号只读本地额度并禁用刷新；agy 失败额度最多沿用 20 秒、进程树清理、全局代理传递、Windows 桌面安装器 `agy.exe` 探测。
10. **代理与流式修复**：Gemini Chat 工具 schema 去除 `encrypted`/非字符串枚举；Codex→Gemini 工具 schema 兼容；Fable 5.2 无签名工具续轮 adaptive thinking；SSE 单事件 64 MiB 上限；Read 空参数回退；工具调用 name/call_id 回填；Copilot 无工具请求保持 Auto；Codex 聚合独立联网搜索按模型选供应商；Claude 响应模型改写。
11. **MCP、深链接、会话与用量**：Hermes/OpenCode 远程 MCP 按 Streamable HTTP 导入；MCP 保留空参数；ZCode MCP/会话/用量/深链接；深链接确认显示应用名、additive 应用导入后重读；账号文件不可读时保留 `.unreadable-*`；env 只删选中行；Pi 大会话导入；用量自定义日期选满全天；页面 lang 跟随界面语言。
12. **预设与物料**：新增 TeleAI Xing4.1-Preview、FastAIToken、APIONE、Claude Desktop Command Code；SudoCode 升级 full sponsor；移除 V-API；新增 ZCode 预设目录与图标。
13. **数据库与 CI**：schema v28→v29，为 `mcp_servers`/`skills` 增加 `enabled_zcode`；上游 CI 仅清理 labeler/stale，并在 Linux AppImage 排除宿主显示栈库（fork 无 Linux bundle，相关 release hunk 不适用）。

## 功能交集调查结论

按目标对象、执行链路、UI 位置三个维度核对，不以功能名或关键词命中直接判重。

- **直接重复功能：本轮未发现。** 逐项核对 fork 的构建标识/DevPanel、预设白名单、Claude 表单布局与 1M 全选、模型搜索、模型徽章/快捷切换、侧栏面板显隐、关闭应用内更新器、右键完整菜单与顶部插入、逐模型/批量连通性测试、双官网链接、跨应用导入、托盘左键切换；上游 diff 对 `TrayIconEvent`、`toggle_main_window`、`websiteUrl2`、`visible_sidebar_panels`、fork 连通性接线等关键语义零命中。
- **共享行为影响 fork 功能，已确认（Q1=A）**：上游 #10026 在共享 `fetch_models` 后端过滤非对话模型；fork 的 `ModelQuickSwitchDialog` 与 `ConnectivityTestDialog` 都调用该接口，两处统一接受上游过滤，不增加绕过参数。
- **同域相邻，合并而非替换**：
  - 上游 agy 网关卡显示默认模型、托盘列供应商卡片；fork 明确未把 agy 纳入模型徽章/快捷切换，且托盘左键四分支与 `panel_visible` 独立。接受上游内容/结构，保留 fork 左键契约，不新增 agy 模型徽章。
  - 上游 Claude Desktop 完整 URL 是新增能力；fork 没有 competing 实现，现有 `delete meta.isFullUrl` 来自上游旧逻辑而非 fork 魔改。按上游接纳。
  - 上游 `ImeSafeInput`、Pi/Kimi helper、ProviderCard/ProviderList/ProviderForm 重构与 fork 的 `rightSlot`、1M、导入、双链接、过滤、右键菜单、探针徽标同文件相邻；取上游结构并叠加 fork 字段/插槽。
  - 上游 ZCode 是新应用，不是 fork 已有功能；沿用既有新应用先例，在 fork 所有穷尽匹配处补齐。ZCode 上游预设无官方条目，按 fork 既有政策使用 `zcode: []`，只显示自定义。
  - 上游 MCP 连通性检测与 fork 逐模型连通性测试目标、执行链和 UI 均不同，继续并存；上游 `stream_check.rs` 新增 ZCode 匹配臂不构成接线，fork 保持孤儿不可达。
  - 上游 Linux AppImage/release 改动不进入 fork 裁剪版；fork `macos-15` 与 Windows x64/macOS arm64 unsigned 口径保持。

## 目录结构

### 新建

- 本 change 正式产物：`docs/comet/changes/sync-upstream-v444-v445/{brief.md,specs/upstream-sync/spec.md,replay-map.tsv}`；能力关联由 Runtime 维护，完整目标规格按旧格式整体重写。
- rebase 前新增本地安全参照分支 `pre-sync-v444-v445`（指向同步前 main `44a75d725`），不推送。
- 本轮落地保真脚本 `scripts/fidelity-v444-v445.py`，沿用四 ref 原始文本行多重集差集口径。
- 重放映射与归因证据 `docs/comet/changes/sync-upstream-v444-v445/replay-map.tsv`，逐行记录 234 个原提交、重放提交、patch-id 状态与差异原因。
- 随上游落地的新增源码、测试、文档、物料与 release notes（`docs/release-notes/v4.0.44-*.md`、v4.0.45、`src/whats-new/4.0.44.json`、`4.0.45.json`、ZCode/agy 新模块与组件、APIONE/FastAIToken/TeleAI/ZCode 图标等），最终清单以实际 rebase 为准。

### 修改

- 重放全部 234 个 fork 提交；55 个共享文件按 §3/§4 合并。
- 版本与物料：`package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json` 终态统一 `4.0.45-1`。
- 后端：`app_config.rs`、`commands/{config,misc,zcode}.rs`、`database/{schema,dao/mcp,dao/skills}.rs`、`deeplink/*`、`lib.rs`、`mcp/*`、`provider.rs`、`proxy/*`、`services/{provider,session_usage,session_usage_zcode,skill,usage_stats,agy_account}/*`、`session_manager/*`、`settings.rs`、`zcode_config.rs` 等。
- 前端：`App.tsx`、`ProviderCard.tsx`、`ProviderList.tsx`、`ProviderForm.tsx`、Claude/Pi/Kimi/Claude Desktop 表单、新增 ZCode/agy 组件与 hooks、`appConfig.tsx`/`appSpecs.ts`/`types.ts`、query/mutations、tray-panel、Skills/Usage/Sessions/MCP 页面、8 个 locale。
- ZCode 新 AppId/AppType 在 fork 侧全部穷尽匹配：`forkOfficialAllowlist`、托盘显示名、live 写入、`appConfig`、`ProviderList`、`VisibleApps`/`McpApps`/Skills/Prompts/用量/会话、测试字面量。
- 预设目录：上游内容逐项落地；fork `hidden?` 字段、编号顺序、白名单和过滤判定保持；ZCode 使用空白名单。
- CI：接受上游 labeler/stale 清理；`ci.yml` 保持 fork 现状；`release.yml` 保持 fork 裁剪与 `macos-15`，不引入 Linux bundle 或签名段。
- fork 文档：更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4 与 README fork 差别清单，记录 ZCode、agy 改造和本轮冲突叠加要点（Q4=A）。

### 删除

- 上游删除且 fork 同样零引用的文件/API 随上游删除并取证：`agy_account/{oauth,quota}.rs`、`AppCountBar`、`AppToggleGroup`、`ManagementListSearch`、`tomlUtils`、V-API banner 及对应测试。
- fork 已删除的 updater 与 `stream_check` 可达链路不得被重放带回；上游 `stream_check.rs` 的孤儿文件可随上游更新但不注册、不调用。

### 明确不建

- 不纳入 `v4.0.45` 后 11 个未发布提交。
- 不创建 PR；Build/Verify 不执行 push 或打 tag。
- 不改变 fork 功能形态，不做同步之外的功能开发。
- 不恢复应用内 updater、`stream_check` 接线或 Linux release 已裁剪段。
- 不清理主目录中与本轮无关的未跟踪文件。

# 非目标

- 不丢失或削弱逐模型/批量连通性测试、托盘左键切换、模型徽章/快捷切换、`websiteUrl2`、`VisibleSidebarPanels`、跨应用导入、右键完整菜单（含置顶置底/删除）、默认顶部插入、批量检测开关、DevPanel/fork 构建标识和 1M 快捷勾选。
- 不把上游 `appSpecs` 反向用于改写 fork 的 `MODEL_CAPABLE_APPS`/`shouldShowTestEntry`。
- 不为了让上游新功能可见而绕过 fork 官方预设白名单。
- 不把上游 MCP 连通性或 stream_check 网络分类接入 fork 逐模型测试链。
- 不把 Linux-only AppImage 修复改写成 fork 的发布范围变化。

# 验收示例

- A1: 同步基线与重放完整：`git merge-base main v4.0.45^{}` 为 `be8dddcd3`；234 个同步前 fork 提交按原顺序重放，判空丢弃逐个登记，主题序列一致，patch-id 差异逐条归因为冲突停车、仅上下文位移或被上游同名实现消化。
- A2: fork 魔改保留：`IS_FORK_BUILD`/`forkBuild`、白名单/过滤器、DevPanel、connectivity 前后端与两个命令注册、模型徽章/快捷切换、`websiteUrl2` 全链路、`VisibleSidebarPanels`、托盘左键四分支与源码护栏、跨应用导入、右键完整菜单（含置顶置底/删除）、默认顶部插入均存在且对应回归检查通过。
- A3: 上游 v4.0.44–v4.0.45 能力落地：ZCode 应用、agy 账号/桌面登录/网关切换/托盘卡片、Claude Desktop 完整 URL、Skills 缓存与 junction、模型列表过滤、IME 修复、账号/托盘/代理/流式/MCP/深链接/会话/用量修复均在上游实现位置落地，并由上游或新增测试覆盖。
- A4: 功能交集逐项有结论：Q1 在 Build 前得到明确决定；未决定项不得由 Agent 擅自替换；相邻项按「保留 fork 语义 + 接纳上游结构」合并。
- A5: 更新器域保持 fork 现状：不复活 updater 插件/依赖/能力/自动下载 UI；保留简化 `UpdateContext`、`lib/updater.ts` 恒 up-to-date、`check_app_update_available` 白名单桩与关于页 tunecc Releases 跳转。
- A6: `stream_check` 保持不可达：命令/模块声明/DAO 读取/调用链零命中；仅保留既有 schema 表与孤儿 `services/stream_check.rs`；不把上游 MCP connectivity 或网络错误分类接入 fork 逐模型测试链。
- A7: 本地化正确：8 个 locale 的上游增删改落地，fork 专属叶键不丢且保持原键序与空对象；`forkOnlyLocaleKeys.ts` 按 v4.0.45 重新生成；所有 locale 按对象作用域查重 dup=0；`de/ko/ru/tr` 与上游 tag 逐字节一致；localeParity/localeCoverage/readmeParity/CJK 检查通过。
- A8: 数据库与 Provider DAO：上游 v28→v29 的 `enabled_zcode` 迁移完整落地，fork `website_url_2` 的 SELECT、解码、UPDATE/INSERT 守卫与测试保留；SCHEMA_VERSION=29，新旧库迁移测试通过。
- A9: 托盘与窗口：上游 agy 供应商卡片、Copilot 额度、面板高度与账号额度修复完整落地；fork `show_menu_on_left_click(false)`、`panel_visible` 与四分支保持；`tray_left_click_never_opens_the_menu` 通过。
- A10: 预设与模型能力：上游预设内容落地；ZCode 按空白名单只显示自定义；fork 编号→hidden→白名单过滤顺序、`hidden?` 字段与模型徽章/快捷切换判据保持；1M 读写兼容不回归。
- A11: ZCode 集成完整：新 AppId/AppType 在 fork 的所有穷尽匹配处补齐（allowlist、托盘显示名、live 写入、appConfig、ProviderList、VisibleApps/McpApps/Skills/用量/会话），无编译缺口；供应商/MCP/Skills/Prompts/会话/用量/深链接按上游可用。
- A12: agy 改造完整：添加账号走 agy 终端、额度仅 `/usage`、桌面登录同步与中途退出恢复、第三方卡写 Enterprise Gateway、托盘卡片切换与启动导入均落地；fork 不恢复被上游删除的自有 OAuth/额度链路。
- A13: CI 与物料：`.github` 中 labeler/stale 随上游，`ci.yml`/`release.yml` 保持 fork 裁剪与 `macos-15`；`Cargo.toml` 保持 tunecc repository、codegen-units=1、无 updater；依赖与锁文件一致；四处版本均为 `4.0.45-1`。
- A14: 全量检查通过：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`、`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo test --all-targets`；重负载检查串行执行，vitest 限 2 forks、Rust 测试限 4 threads。
- A15: 落地保真：最终态提交后运行 `scripts/fidelity-v444-v445.py`（`v4.0.45`/`v4.0.43`/`pre-sync-v444-v445`/`HEAD` 四 ref，原始文本行多重集差集，不做空白/符号归一化）；上游侧缺失扣除 pre-sync 既有分歧后逐行归因，fork 侧缺失逐行归因，无非预期残余。
- A16: 文档与交付边界：更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4 与 README fork 差别清单；Build/Verify 不推送、不打 tag；接受结果并归档后执行 `git push --force-with-lease origin main` 并创建、推送 annotated tag `v4.0.45-1`，不创建 PR；交付核对且 worktree 干净后清理本轮 worktree 与分支。

# 决策

- D1：锁已发布 tag `v4.0.45`，不纳入 tag 后 11 个未发布提交；沿用历轮口径。
- D2：同步方式沿用完整 `git rebase v4.0.45`，重放全部 234 个 fork 提交，不 cherry-pick、不 merge；共享文件取上游结构并叠加 fork 必要语义。
- D3：应用内更新器保持 fork 现状，不恢复 updater 插件、依赖、命令实现或自动检查。
- D4：`stream_check` 保持孤儿删除态；上游 ZCode 匹配臂可留在孤儿文件，但不注册、不调用、不接入 fork 逐模型测试链。
- D5：locale 按上游为准、fork 专属叶键按 pre-sync 原位置恢复；结构化 JSON 合并并显式查重，`de/ko/ru/tr` 不加 fork 键。
- D6：预设内容取上游；fork 白名单判定不改；ZCode 无官方预设，按既有新应用政策使用 `zcode: []`，只显示自定义。
- D7：CI/release 保持 fork 裁剪与 `macos-15`；接受上游 labeler/stale 清理，不引入 Linux bundle、签名或 latest.json。
- D8：测试与结构重构随上游；knip/测试重构误判 fork 在用功能时以真实引用和回归结果为准做最小适配并登记。
- D9：采用单 change 推进（不拆 Supervisor）：rebase、冲突叠加、保真与全量回归围绕同一共享 Git 状态顺序执行。
- D10：新应用集成沿用既有先例：新 AppId 在 fork 穷尽匹配处补齐，第三方预设默认不显示；ZCode 作为 additive 应用进入跨应用导入来源/目标与用量/会话/MCP/Skills 列表。
- D11：上游 agy 卡片/托盘内容与结构按上游落地；fork 的 agy 不进入模型徽章/快捷切换，托盘左键四分支与 `panel_visible` 保持不变。
- D12：本轮未发现上游新增与 fork 已有功能直接重复的实现；Q1 是共享模型拉取行为对 fork 两处消费者的影响，不属于整套功能替换。
- D13（Q1=A，2026-12-01）：fork 的模型快捷切换与连通性测试统一接受上游 #10026 的非对话模型过滤；不为 fork 调用点增加绕过参数。
- D14（Q2=A，2026-12-01）：接受结果并归档后授权 `git push --force-with-lease origin main` 并创建、推送 annotated tag `v4.0.45-1` 触发 Release CI；不创建 PR，不使用 `--force`。
- D15（Q3=A，2026-12-01）：归档完成、交付核对且 worktree 干净后，清理本轮 `comet/sync-upstream-v444-v445` worktree/分支；主目录未跟踪文件不动。
- D16（Q4=A，2026-12-01）：更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4 与 README fork 差别清单，使文档与本轮终态一致。

# Open questions

（本轮问题已全部解决：Q1=A 两处都过滤；Q2=A 推送 main + tag `v4.0.45-1`；Q3=A 清理 worktree/分支；Q4=A 更新手册与 README。结论见 Decisions D13–D16。）
