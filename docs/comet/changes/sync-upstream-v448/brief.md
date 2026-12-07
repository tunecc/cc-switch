# 目标

将 fork `tunecc/cc-switch` 的 `main` 从上游已发布 tag `v4.0.47` 同步到 `v4.0.49`，最终基线为 peeled commit `def5f2a05fc67410371060d0b4c61f3fa4894f72`。按原顺序重放 `v4.0.47..main` 的 242 个 fork 提交，fork 版本号从 `4.0.47-1` 更新为 `4.0.49-1`。上游本轮功能与修复全部落地（fork 已裁剪或已移除的功能域除外），fork 全部魔改保留且可用，无丢失、无行为回归。

用户要求：继续同步上游更新并保留自己的修改；如果上游实现了 fork 已有功能，必须先询问用户，分析保留上游实现、fork 实现或混合实现哪一种更好，再按用户决定执行。

# 范围

## 同步区间与取证

- 目标基线：已发布 annotated tag `v4.0.49`，peeled commit `def5f2a05fc67410371060d0b4c61f3fa4894f72`。
- 本轮区间：`v4.0.47..v4.0.49`，共 83 个提交（v4.0.48 / v4.0.49 分别 50 / 33 个）、407 个文件、+31,523/−2,344；其中新增 46、修改 361、删除 0。
- 同步前 fork main：`b12863cfda6fb82a0196974a5aaa6006752842d8`；`v4.0.47..main` 共 242 个 fork 提交。
- `v4.0.49` 之后的 `upstream/main` 有 3 个未发布提交（`6e02dfff0` 工具探测缓存与重试、`9bdb7973b` forked Claude 会话元数据恢复、`e002265cc` agy base URL 尾斜杠），本轮不纳入，沿用历轮「只锁已发布 tag」口径。
- 两侧共同改动 60 个文件；共享文件按 `docs/HOW_TO_REBASE_UPSTREAM.md` §3/§4 合并，保留 fork 语义并接纳上游新增。
- 取证性 fetch 只允许 `git fetch upstream --tags`（不带 prune）或 `git fetch upstream tag <name>`。
- 工作区：独立 worktree `.worktrees/sync-upstream-v448`，分支 `comet/sync-upstream-v448`；主目录未跟踪的 `scripts/clean-target.sh` 保持原样，不纳入本轮提交。
- 同步方式沿用完整 `git rebase v4.0.49`，重放全部 242 个 fork 提交，不 cherry-pick、不 merge；冲突共享文件取上游结构并叠加 fork 必要语义。
- rebase 前的安全参照分支 `pre-sync-v448` 已存在（指向同步前 main `b12863cfd`），不推送。

## 上游主题（v4.0.48–v4.0.49）

1. **Qoder CLI（第 19 个应用）**：国际版（`~/.qoder` / `qodercli`）与国内版（`~/.qoder-cn` / `qoderclicn`）作为同一应用管理；供应商写入 `settings.json`、官方账号卡、MCP/Skills/AGENTS.md 同步、会话与用量导入、托盘添加；暂不支持本地路由。`qoder_config.rs` 新增 `QoderEdition`、`edition_for`、`get_qoder_override_dir`。
2. **引导教程**：`OnboardingTour.tsx`（约 1000 行）替换欢迎框流程，侧栏/卡片/设置等埋 `data-tour` 锚点；`onboarding_tour_seen` 新设置项；老用户更新后看一次，看完接更新摘要。
3. **托盘列出全部应用**：`tray.rs` 大改（约 +330 行）——应用行跟随应用页可见性与顺序；累加式应用子菜单「已添加 N 家」、点击未添加项即添加；官方登录卡跳应用页；`additive_membership`、`membership_summary`、`TrayFeedback::Added`、面板 `added` 段。fork 叠加：左键四分支与 `set_show_menu_on_left_click(false)` 契约不丢。
4. **Codex 思考开关字段选择器**：`CodexFormFields` 新增 `thinkingParam` 下拉（thinking / enable_thinking / reasoning_split / 不发送）；fork 的 types 与预设已有 `thinkingParam` 字段，上游补的是 UI，二者互补不冲突。
5. **界面文字不再默认可选中**：`index.css` 全局 `user-select: none` + 白名单（input/textarea/contenteditable/cm-editor/pre/code/.selectable）；`disableContextMenu.ts` 白名单同步扩展；RequestDetailPanel、WebDAV/S3 错误块、sonner、DatabaseUpgrade、SessionDiff 加 `.selectable`。fork 叠加点：供应商卡片右键菜单走 React `onContextMenu`，系统菜单被抑制不影响自绘菜单；fork 可复制面（连通性详情弹窗、快捷切换弹窗等）核对后按需补 `.selectable`。
6. **所有应用都能指定配置目录**：`directoryApps` 从 12 项扩到 21 项；`settings.rs` 为 claude-desktop/mcode/kimi/agy/copilot/workbuddy/codebuddy/qoder（国际/国内分开）补 `*_config_dir` 字段，`get_override_dir` 改为穷举 match。
7. **Antigravity**：ACP 应用内登录（`agy acp --login` + 粘贴回调，`acp_login.rs` 约 764 行）；额度强制重试、超时复用、无登录不弹页、`AGY_CLI_DISABLE_AUTO_UPDATE`；深链接导入 OpenAI 兼容网关（`build_agy_settings` 写 `gateway.wireProtocol/models/defaultModel`）与链接生成器入口；卡片额度列布局（`--w-quota-text/--w-quota-reset` 密度变量）。
8. **代理与网络**：hyper 上游信任系统根证书；空 `finish_reason` 不提前结束工具调用；Grok Build annotations 归一化；JSON Responses + SSE 头兼容；聚合尊重 web search 设置；系统代理客户端重建重试；同步/导入/恢复后 `reload_global_proxy_from_db`；GPT-6.2 Responses 缓存键改进；纯文本文档附件格式转换透传。
9. **Codex / 终端 / WSL**：`~/.codex/sqlite/` 状态库候选路径；MSIX 与 PATH `.cmd` 探测；Chat 路由 `baseInstructions` 生效；归档状态筛选会话；Ptyxis/GNOME Console/Terminator/WezTerm/foot 五款 Linux 终端；WSL 安装/升级走登录 shell（`wsl_login_shell_payload`，`--exec` 防提前展开）；退出后恢复 Bash job control。
10. **供应商与查询**：复制供应商插在原卡后（`planDuplicateSortOrder` 抽取共享排序）；跨应用切换陈旧状态隔离与跨页额度缓存失效补全；官方卡账号缓存失效细化（`invalidateClaudeOfficialLoginCaches` 等）；手动模式下 DeepSeek/Kimi 不联网；Qoder 版本切换后托盘与列表刷新。
11. **预设与定价**：MiniMax-M4 预设与 M4/GLM-5.4 定价；过期促销价恢复；Pi 系 `cc-switch-` 前缀从 kimi/mcode/qoder 预设 key 去除（fork 白名单按 `name` 匹配，不受影响）；Codex Chat 思考字段 UI；Azure OpenAI 预设用表单 Key。
12. **用量与其他**：用量脚本失败原因写日志（脱敏）；热力图/会话 Markdown 小修；工具探测、skills 未管理 Pi 条目跳过、jsonc 空行清理、dsh BOM 读取、Linux Wayland 托盘毛玻璃与 WebKitGTK 2.54.4 加速门槛、VMware 渲染规避、OpenSSL 3 依赖声明、rustls 栈更新、窗口隐藏退出与几何持久化修正、滚动条加粗、nextest Windows 专项独占槽位。
13. **CI**：上游仅在 backend 快速通道补 `src-tauri/src/host_open.rs` 一行；`ci.yml`/`release.yml` 其余保持 fork 裁剪（独立 WSL2 job、`macos-15-intel`、无 Linux bundle/签名/latest.json）。

## 功能交集调查结论

按目标对象、执行链路、UI 位置三个维度核对，不以功能名或关键词命中直接判重。

- **直接重复功能：本轮未发现。** 逐项核对 fork 的构建标识/DevPanel、预设白名单、Claude 表单布局与 1M 全选、模型搜索、模型徽章/快捷切换、侧栏面板显隐、关闭应用内更新器、右键完整菜单与顶部插入、逐模型/批量连通性测试、双官网链接、跨应用导入、托盘左键契约；上游 diff 未新增这些功能的 competing 实现（`websiteUrl2`/`VisibleSidebarPanels`/`IS_FORK_BUILD`/`DevPanel`/`connectivity_test`/`ModelQuickSwitch` 关键词在 `v4.0.47..v4.0.49` diff 中零命中）。
- **Codex thinkingParam UI ≠ fork 既有能力冲突**：fork 的 `types.ts`/预设早已携带 `thinkingParam` 数据字段，但一直没有 UI 选择器；上游本轮补的正是 UI。取上游 UI，fork 预设默认值保持。
- **托盘「全部应用」≠ fork 左键契约**：上游重写菜单构建与累加式子菜单，fork 的 `set_show_menu_on_left_click(false)`、`panel_visible`、四分支 `handle_tray_icon_event` 与 `toggle_main_window` 属于事件处理层，在冲突合并时叠加保留，历史护栏测试继续生效。
- **复制供应商排序修复 ≠ fork 顶部插入**：上游 `planDuplicateSortOrder` 管「副本插原卡后」（App.tsx + useDragSort），fork 的默认顶部插入在 `mutations.ts`（显式 sortIndex 时让位），两条路径数据字段相同、入口不同，共存。
- **Qoder 官方预设**：沿用新应用政策（zcode/codebuddy 先例）`forkOfficialAllowlist.qoder = []`，`ProviderForm` qoder 分支按「原数组下标编号 → 官方卡保留 → fork 白名单过滤」只显示自定义。
- **`cc-switch-` 前缀去除**：改的是预设 key/id，fork 白名单按预设 `name` 精确匹配，Kimi 四条官方名与各 app 本机推理名不变。
- **全局 user-select:none**：fork 的右键完整菜单是 React 受控菜单（系统菜单被 `disableContextMenu` 抑制不影响其弹出）；fork 追加的可复制面（连通性请求详情弹窗、模型快捷切换弹窗）在落地时核对并按需补 `.selectable`，属实现细节不构成取舍。
- **`AGY_CLI_DISABLE_AUTO_UPDATE`**：禁用的是 agy CLI 自身的自动更新，与 fork 已移除的应用内 updater 无关，直接采纳。
- **同文件相邻合并**：`App.tsx`（fork：setTitle/批量探针/websiteUrl2 复制/侧栏显隐；上游：qoder/教程锚点/复制排序/陈旧状态隔离）、`tray.rs`、`settings.rs`、`mutations.ts`、`ProviderCard`/`ProviderList`、`ClaudeFormFields`、locale、`directoryApps`、`Cargo.toml/lock` 等取上游结构，叠加 fork 导入、双链接、右键、探针、侧栏、左键、DevPanel、无 updater 语义。
- 若完整 rebase 中发现本表未覆盖的直接功能重叠，暂停实现并向用户展示保 fork、取上游、混合三种方案，等待明确选择。

## 目录结构

### 新建

- 本 change 正式产物：`docs/comet/changes/sync-upstream-v448/{brief.md,specs/upstream-sync/spec.md,replay-map.tsv}`；能力关联由 Runtime 维护，完整目标规格按旧格式整体重写。
- 本轮落地保真脚本 `scripts/fidelity-v448.py`，四 ref 为 `v4.0.49` / `v4.0.47` / `pre-sync-v448` / `HEAD`，沿用原始文本行多重集差集口径。
- 重放映射与归因证据 `docs/comet/changes/sync-upstream-v448/replay-map.tsv`，逐行记录 242 个原提交、重放提交、patch-id 状态与差异原因。
- 随上游落地的新增源码、测试、文档、物料与 release notes（v4.0.48/v4.0.49、OnboardingTour、qoder 全链路、acp_login.rs、wsl_login_shell_payload 等）。

### 修改

- 重放全部 242 个 fork 提交；60 个共享文件按 §3/§4 合并。
- 版本与物料：`package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json` 终态统一 `4.0.49-1`。
- 后端：`qoder_config.rs`（新）、`settings.rs`、`commands/{settings,config,misc,global_proxy,tool_lifecycle_command,agy_account,...}`、`tray.rs`、`codex_{state_db,config}.rs`、`agy_config.rs`、`proxy/*`、`database/*` 等。
- 前端：`App.tsx`、`ProviderForm`/`ProviderCard`/`ProviderList`、`CodexFormFields`、`OnboardingTour`（新）、`directoryApps`、`useDragSort`、`mutations.ts`、`appSpecs.ts`/`types.ts`、`index.css`、8 个 locale。
- 预设目录：MiniMax-M4、qoder、kimi/mcode key 前缀去除等内容取上游；fork `hidden?`、原下标编号与白名单过滤保持。
- CI：接受上游 `host_open.rs` 一行；`ci.yml` 保持 fork 独立 WSL2/nextest/裁剪语义；`release.yml` 保持 fork 裁剪与 `macos-15-intel`。
- fork 文档：按既定口径更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4（新增 4.22 节）与 README fork 差别清单。

### 删除

- 上游删除且 fork 同样零引用的文件/API 随上游删除并取证（本轮上游区间无文件删除，主要为 API 层面的旧文案键清理）。
- fork 已删除的 updater 与 `stream_check` 可达链路不得被重放带回；上游 v4.0.48 的 `AutoUpdatePrompt` 移除与 fork 现状一致；孤儿文件可随上游更新但不注册、不调用。

### 明确不建

- 不纳入 `v4.0.49` 后 3 个未发布提交。
- 不创建 PR；Build/Verify 不执行 push 或打 tag。
- 不改变 fork 功能形态，不做同步之外的功能开发。
- 不恢复应用内 updater、`stream_check` 接线或 Linux release 已裁剪段。
- 不清理主目录中与本轮无关的未跟踪文件。

# 非目标

- 不丢失或削弱逐模型/批量连通性测试、托盘左键切换、模型徽章/快捷切换、`websiteUrl2`、`VisibleSidebarPanels`、跨应用导入、右键完整菜单（含置顶置底/删除）、默认顶部插入、批量检测开关、DevPanel/fork 构建标识和 1M 快捷勾选。
- 不把上游 `appSpecs` 反向用于改写 fork 的 `MODEL_CAPABLE_APPS`/`shouldShowTestEntry`。
- 不为了让上游新功能（Qoder 等）可见而绕过 fork 官方预设白名单。
- 不把上游 MCP connectivity 或 stream_check 网络分类接入 fork 逐模型测试链。
- 不为 Qoder 增加本地路由支持（上游也没有）。
- 不改写 fork 的 release 范围（Linux bundle、签名、latest.json 均不引入）。

# 验收示例

- A1: 同步基线与重放完整：候选分支与 `v4.0.49^{}` 的 merge-base 为 `def5f2a05`；242 个同步前 fork 提交按原顺序重放，判空丢弃逐个登记，主题序列一致，patch-id 差异逐条归因。
- A2: fork 魔改保留：`IS_FORK_BUILD`/`forkBuild`、白名单/过滤器、DevPanel、connectivity 前后端与两个命令注册、模型徽章/快捷切换、`websiteUrl2` 全链路、`VisibleSidebarPanels`、托盘左键四分支与源码护栏、跨应用导入、右键完整菜单、默认顶部插入均存在且回归检查通过。
- A3: 上游 v4.0.48–v4.0.49 能力落地：Qoder CLI 全链路（版本切换/官方卡/配置目录/MCP-Skills-提示词投影）、引导教程与 `onboarding_tour_seen`、托盘全部应用与累加式子菜单、Codex thinkingParam 选择器、全局 user-select 白名单、全应用配置目录、agy ACP 登录与深链接网关、代理/终端/WSL/用量修复均在上游实现位置落地。
- A4: 功能交集处理正确：本轮已确认无直接重复；若 rebase 出现未覆盖的直接重叠，未取得用户决定前不得替换；同文件相邻项按上游结构加 fork 语义合并。
- A5: 更新器域保持 fork 现状：不复活 updater 插件/依赖/能力/自动下载 UI；接受上游 `AutoUpdatePrompt` 删除；保留简化 `UpdateContext`、`lib/updater.ts` 恒 up-to-date、`check_app_update_available` 白名单桩与关于页 tunecc Releases 跳转；`AGY_CLI_DISABLE_AUTO_UPDATE` 按 agy CLI 语义落地不越界。
- A6: `stream_check` 保持不可达：命令/模块声明/DAO 读取/调用链零命中；仅保留既有 schema 表与孤儿文件；不接入 fork 逐模型测试链。
- A7: 本地化正确：8 个 locale 的上游增删改落地，fork 专属叶键不丢且保持原键序与空对象；`forkOnlyLocaleKeys.ts` 按 v4.0.49 重新生成；所有 locale 按对象作用域查重 dup=0；`de/ko/ru/tr` 与上游 tag 逐字节一致；locale 相关检查通过。
- A8: 数据库与设置：上游本轮无 schema 升级（保持 SCHEMA_VERSION=30）；`VisibleApps` 默认值随上游翻转（hermes 缺省 true、全部应用缺省显示）且与前端 `DEFAULT_VISIBLE_APPS` 对齐；fork `website_url_2` 的 SELECT、解码、UPDATE/INSERT 守卫与测试保留；`visible_sidebar_panels`、`onboarding_tour_seen` 等新设置项与 fork 既有字段并存。
- A9: 托盘与窗口：上游应用顺序、累加式「已添加 N 家」子菜单、`TrayFeedback::Added`、面板 added 段落地；fork `set_show_menu_on_left_click(false)`、`panel_visible` 与四分支保持；`tray_left_click_never_opens_the_menu` 通过；窗口隐藏退出与几何持久化修正随上游。
- A10: 预设与模型能力：MiniMax-M4、定价、key 前缀去除等内容落地；fork 原下标编号→hidden→白名单过滤顺序、`hidden?` 字段与模型徽章/快捷切换判据保持；Qoder 分支纳入统一过滤（白名单空数组）；Codex thinkingParam UI 与 fork 1M/快捷切换互不覆盖。
- A11: agy 集成完整：ACP 登录（粘贴回调）、额度强制重试/超时复用/无登录提示、深链接 OpenAI 网关与链接生成器、卡片额度列密度变量落地；agy 不进入 fork 模型徽章/快捷切换，预设白名单不变。
- A12: Codex 完整：`~/.codex/sqlite/` 候选路径、MSIX/.cmd 探测、baseInstructions、归档筛选、聚合 web search、thinkingParam 全链路（类型→表单→代理消费）随上游且测试通过。
- A13: 代理与网络修复完整：系统根证书、空 finish_reason、annotations 归一化、SSE 头兼容、聚合 web search、代理客户端重建、导入后 `reload_global_proxy_from_db`、GPT-6.2 缓存键、文本附件透传均落地并有上游测试覆盖。
- A14: 供应商与查询修复完整：复制供应商插原卡后（`planDuplicateSortOrder`）、陈旧状态隔离、跨页额度缓存失效、`invalidateClaudeOfficialLoginCaches`、手动模式 DeepSeek/Kimi 不联网、Qoder 版本切换刷新均落地；fork 默认顶部插入路径回归通过。
- A15: CI 与物料：接受上游 `host_open.rs` 一行与 nextest Windows 专项 override；`ci.yml`/`release.yml` 保持 fork 裁剪与 `macos-15-intel`；`Cargo.toml` 保持 tunecc repository、codegen-units=1、无 updater；依赖与锁文件一致；四处版本均为 `4.0.49-1`。
- A16: 全量检查通过：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`、`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo test --all-targets`；重负载检查串行执行，vitest 限 2 forks、Rust 测试限 4 threads。
- A17: 落地保真：最终态提交后运行 `scripts/fidelity-v448.py`（`v4.0.49`/`v4.0.47`/`pre-sync-v448`/`HEAD` 四 ref，原始文本行多重集差集）；上游侧缺失扣除 pre-sync 既有分歧后逐行归因，fork 侧缺失逐行归因，无非预期残余。
- A18: 更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4（新增 4.22 节）与 README fork 差别清单，使文档与本轮终态一致。
- A19: Build/Verify 不推送、不打 tag；接受结果并归档后执行 `git push --force-with-lease origin main` 并创建、推送 annotated tag `v4.0.49-1`，不创建 PR、不使用 `--force`；交付后核对 main/tag 远端状态。
