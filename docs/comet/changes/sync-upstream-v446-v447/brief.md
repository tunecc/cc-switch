# 目标

将 fork `tunecc/cc-switch` 的 `main` 从上游已发布 tag `v4.0.45` 同步到 `v4.0.47`，最终基线为 peeled commit `95d4ce7bfdd1814b239ec8961d6dd29cc69e4945`。按原顺序重放 `v4.0.45..main` 的 240 个 fork 提交，fork 版本号从 `4.0.45-3` 更新为 `4.0.47-1`。上游本轮功能与修复全部落地（fork 已裁剪或已移除的功能域除外），fork 全部魔改保留且可用，无丢失、无行为回归。

用户要求：继续同步上游更新并保留自己的修改；如果上游实现了 fork 已有功能，必须先询问用户，分析保留上游实现、fork 实现或混合实现哪一种更好，再按用户决定执行。

# 范围

## 同步区间与取证

- 目标基线：已发布 annotated tag `v4.0.47`，peeled commit `95d4ce7bfdd1814b239ec8961d6dd29cc69e4945`。
- 本轮区间：`v4.0.45..v4.0.47`，现取 71 个提交、260 个文件、+18,881/−2,700；其中新增 19、删除 1、修改 239、重命名 1。
- 同步前 fork main：`4444bede8fd869bde6d93c43b68a5031760f3644`；`v4.0.45..main` 现取 240 个提交。
- `v4.0.47` 之后的 `upstream/main` 有 24 个未发布提交，本轮不纳入，沿用历轮「只锁已发布 tag」口径。
- 两侧共同改动 45 个文件；共享文件按 `docs/HOW_TO_REBASE_UPSTREAM.md` §3/§4 合并，保留 fork 语义并接纳上游新增。
- 取证性 fetch 只允许 `git fetch upstream --tags`（不带 prune）或 `git fetch upstream tag <name>`。
- 工作区：用户已选择独立 worktree（`.worktrees/sync-upstream-v446-v447`，分支 `comet/sync-upstream-v446-v447`）；主目录未跟踪的 `scripts/clean-target.sh` 保持原样，不纳入本轮提交。
- 同步方式沿用完整 `git rebase v4.0.47`，重放全部 240 个 fork 提交，不 cherry-pick、不 merge；冲突共享文件取上游结构并叠加 fork 必要语义。

## 上游主题（v4.0.46–v4.0.47）

1. **Antigravity 路由、故障转移与聚合**：agy 接入本地代理、route/failover/stack 模式；按 genai/openai 协议限制队列与聚合成员；官方卡和缺少 Key/自定义 CA 的第三方卡不能路由；请求与用量按上游链路记录。
2. **Antigravity 模型选项**：显示名、上下文窗口、输出上限、思考等级变体、默认档位、图片输入与自定义请求头；models.dev 自动补全；保存前校验 agy 会拒绝的上下文/输出组合。
3. **Antigravity 账号与额度**：桌面版登录、Windows 终端退出/关窗立即结束、官方卡默认查询额度、非当前账号与失败快照处理、托盘按应用页顺序显示并拆分 Gemini/Claude 的 5 小时和每周额度。
4. **Codex 每模型 Fast/Lite**：模型目录每行独立保存 `fast`/`lite`，替换卡片级「保留官方 Fast 档」开关；官方 Fast 迁移、聚合生效与 Lite 历史推理计量按上游。
5. **云同步加密**：WebDAV/S3 可选 AES-256-GCM 客户端加密，处理密钥缺失/不匹配、明文覆盖确认与旧版本兼容。
6. **用量统计**：热力图原地详情与 Shift 日期范围、CodeBuddy IDE 插件用量、THB、长附件耗时恢复、每小时桶包含结束时刻。
7. **授权中心**：不再自动收录未添加登录；被换下的未收录登录本机 stash；Claude/WorkBuddy/agy 的显式收录与恢复按上游。
8. **Skills**：已安装/仓库/skills.sh 三页签与统一工具栏；批量开关仅回滚失败单元；仓库刷新与状态查询优化。
9. **托盘与面板**：应用顺序跟随应用页；紧凑短标签、进度条对齐、agy 每周额度独立行；问题图标/提示只在变化时更新。
10. **供应商与查询**：页面重新聚焦时刷新供应商列表、跨页额度缓存失效、OpenClaw 编辑新增模型注册、OMO 删除/停用/切换失败回滚、WorkBuddy 保留图片模型。
11. **代理与终端**：Gemini 中途系统消息降级、Claude 响应模型名回写、Codex 聚合会话请求头保留、全局代理覆盖终端/工具安装/MCP/登录、Windows 临时设置文件名 ASCII 化。
12. **预设与物料**：Codex Gemini 官方预设、TeleAI 更名 XingChenAGI、预设可选排序权重；CI 后端检查分层与 macOS 右键菜单本地化。
13. **数据库**：schema v29→v30，为 `proxy_config` 增加 agy 行并保留既有应用配置；fork `website_url_2` 与历史迁移继续保留。

## 功能交集调查结论

按目标对象、执行链路、UI 位置三个维度核对，不以功能名或关键词命中直接判重。

- **直接重复功能：本轮未发现。** 逐项核对 fork 的构建标识/DevPanel、预设白名单、Claude 表单布局与 1M 全选、模型搜索、模型徽章/快捷切换、侧栏面板显隐、关闭应用内更新器、右键完整菜单与顶部插入、逐模型/批量连通性测试、双官网链接、跨应用导入、托盘左键切换；上游 diff 未新增这些功能的 competing 实现。
- **Codex 每模型 Fast/Lite ≠ fork 模型快捷切换**：前者编辑 Codex `modelCatalog` 的速度档与 Lite 协议，后者切换供应商当前模型及 Claude `[1M]` 标记；两套入口和数据字段不同，均保留。
- **授权中心显式收录 ≠ fork 跨应用供应商导入**：前者管理 CLI 登录账号，后者从其他已启用应用预填供应商配置；入口、数据源与写入目标不同，均保留。
- **预设排序权重 ≠ fork 官方预设白名单**：排序只改变展示顺序，fork 仍在原数组下标编号后执行 hidden/白名单过滤；取上游排序并保留 fork ID 与可见性契约。
- **托盘排序/紧凑额度 ≠ fork 托盘左键契约**：接受上游应用顺序与额度布局，保留 `show_menu_on_left_click(false)`、`panel_visible` 与四分支。
- **WorkBuddy 图片模型例外**：上游仅对 WorkBuddy 关闭非对话模型过滤；fork 两个消费者继续接受上游共享行为，不增加绕过参数。
- **OMO 修复无 fork competing 实现**：上游修复 OMO 当前指针与配置回滚，fork 没有自有 OMO 状态机，直接采纳。
- **同文件相邻合并**：`ProviderForm`/`ProviderCard`/`ProviderList`/`tray.rs`/`SettingsPage`/`App.tsx`/locale/数据库等取上游结构，叠加 fork 导入、双链接、右键、探针、侧栏、左键、DevPanel、无 updater 与 schema 迁移语义。
- 若完整 rebase 中发现本表未覆盖的直接功能重叠，暂停实现并向用户展示保 fork、取上游、混合三种方案，等待明确选择。

## 目录结构

### 新建

- 本 change 正式产物：`docs/comet/changes/sync-upstream-v446-v447/{brief.md,specs/upstream-sync/spec.md,replay-map.tsv}`；能力关联由 Runtime 维护，完整目标规格按旧格式整体重写。
- rebase 前新增本地安全参照分支 `pre-sync-v446-v447`（指向同步前 main `4444bede8`），不推送。
- 本轮落地保真脚本 `scripts/fidelity-v446-v447.py`，沿用四 ref 原始文本行多重集差集口径。
- 重放映射与归因证据 `docs/comet/changes/sync-upstream-v446-v447/replay-map.tsv`，逐行记录 240 个原提交、重放提交、patch-id 状态与差异原因。
- 随上游落地的新增源码、测试、文档、物料与 release notes（v4.0.46/v4.0.47、sync crypto、ReasoningLevelsPicker、presetSortOrder、CodeBuddy IDE usage、agy proxy 等）。

### 修改

- 重放全部 240 个 fork 提交；45 个共享文件按 §3/§4 合并。
- 版本与物料：`package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json` 终态统一 `4.0.47-1`。
- 后端：`database/{mod,schema}.rs`、`lib.rs`、`settings.rs`、`tray.rs`、`services/{agy_account,omo,provider,proxy,sync_*,session_usage*,usage_stats}`、`proxy/*`、`commands/*`、`app_config.rs` 等。
- 前端：`ProviderForm`/`ProviderCard`/`ProviderList`、Codex/agy/WorkBuddy 表单、`appSpecs.ts`/`types.ts`、Skills/Usage/Auth/Settings/tray-panel、8 个 locale。
- 预设目录与 `presetSortOrder.ts`：内容取上游；fork `hidden?`、原下标编号与白名单过滤保持。
- CI：接受上游 backend 分层；`ci.yml` 保持 fork 独立 WSL2/nextest/裁剪语义；`release.yml` 保持 fork 裁剪与 `macos-15-intel`。
- fork 文档：按 Q2 决定更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4 与 README fork 差别清单。

### 删除

- 上游删除且 fork 同样零引用的文件/API 随上游删除并取证。
- fork 已删除的 updater 与 `stream_check` 可达链路不得被重放带回；孤儿文件可随上游更新但不注册、不调用。

### 明确不建

- 不纳入 `v4.0.47` 后 24 个未发布提交。
- 不创建 PR；Build/Verify 不执行 push 或打 tag。
- 不改变 fork 功能形态，不做同步之外的功能开发。
- 不恢复应用内 updater、`stream_check` 接线或 Linux release 已裁剪段。
- 不清理主目录中与本轮无关的未跟踪文件。

# 非目标

- 不丢失或削弱逐模型/批量连通性测试、托盘左键切换、模型徽章/快捷切换、`websiteUrl2`、`VisibleSidebarPanels`、跨应用导入、右键完整菜单（含置顶置底/删除）、默认顶部插入、批量检测开关、DevPanel/fork 构建标识和 1M 快捷勾选。
- 不把上游 `appSpecs` 反向用于改写 fork 的 `MODEL_CAPABLE_APPS`/`shouldShowTestEntry`。
- 不为了让上游新功能可见而绕过 fork 官方预设白名单。
- 不把上游 MCP connectivity 或 stream_check 网络分类接入 fork 逐模型测试链。
- 不把 Linux-only AppImage 修复改写成 fork 的发布范围变化。

# 验收示例

- A1: 同步基线与重放完整：候选分支与 `v4.0.47^{}` 的 merge-base 为 `95d4ce7bf`；240 个同步前 fork 提交按原顺序重放，判空丢弃逐个登记，主题序列一致，patch-id 差异逐条归因。
- A2: fork 魔改保留：`IS_FORK_BUILD`/`forkBuild`、白名单/过滤器、DevPanel、connectivity 前后端与两个命令注册、模型徽章/快捷切换、`websiteUrl2` 全链路、`VisibleSidebarPanels`、托盘左键四分支与源码护栏、跨应用导入、右键完整菜单、默认顶部插入均存在且回归检查通过。
- A3: 上游 v4.0.46–v4.0.47 能力落地：agy 路由/故障转移/聚合与模型选项、Codex 每模型 Fast/Lite、同步加密、热力图详情、CodeBuddy IDE 用量、Skills 三页签、托盘紧凑额度、Auth Center 显式收录、查询/OMO/OpenClaw/WorkBuddy 修复均在上游实现位置落地。
- A4: 功能交集处理正确：本轮已确认无直接重复；若 rebase 出现未覆盖的直接重叠，未取得用户决定前不得替换；同文件相邻项按上游结构加 fork 语义合并。
- A5: 更新器域保持 fork 现状：不复活 updater 插件/依赖/能力/自动下载 UI；保留简化 `UpdateContext`、`lib/updater.ts` 恒 up-to-date、`check_app_update_available` 白名单桩与关于页 tunecc Releases 跳转。
- A6: `stream_check` 保持不可达：命令/模块声明/DAO 读取/调用链零命中；仅保留既有 schema 表与孤儿文件；不接入 fork 逐模型测试链。
- A7: 本地化正确：8 个 locale 的上游增删改落地，fork 专属叶键不丢且保持原键序与空对象；`forkOnlyLocaleKeys.ts` 按 v4.0.47 重新生成；所有 locale 按对象作用域查重 dup=0；`de/ko/ru/tr` 与上游 tag 逐字节一致；locale 相关检查通过。
- A8: 数据库与 Provider DAO：上游 v29→v30 的 agy `proxy_config` 迁移完整落地并保留既有行；fork `website_url_2` 的 SELECT、解码、UPDATE/INSERT 守卫与测试保留；SCHEMA_VERSION=30。
- A9: 托盘与窗口：上游应用顺序、紧凑额度、agy 每周额度与问题提示优化落地；fork `show_menu_on_left_click(false)`、`panel_visible` 与四分支保持；`tray_left_click_never_opens_the_menu` 通过。
- A10: 预设与模型能力：上游预设内容与排序权重落地；fork 原下标编号→hidden→白名单过滤顺序、`hidden?` 字段与模型徽章/快捷切换判据保持；Codex Fast/Lite 与 Claude 1M 互不覆盖。
- A11: agy 集成完整：route/failover/stack、协议限制、模型选项/思考变体/图片输入/请求头、官方额度默认与桌面登录均落地；agy 不进入 fork 模型徽章/快捷切换。
- A12: Codex Fast/Lite 完整：每模型字段随目录往返保存，旧卡片开关按上游迁移，聚合与 Lite 计量行为由上游测试覆盖。
- A13: 云同步加密完整：WebDAV/S3 密钥、AES-256-GCM、远端状态、密钥不一致保护、明文覆盖确认与旧版本兼容按上游实现且测试通过。
- A14: 用量、Skills、Auth、查询与 OMO 修复完整：热力图范围、CodeBuddy IDE、THB/小时桶、三页签/单元回滚、显式收录/stash、聚焦刷新/缓存失效、OMO 回滚、OpenClaw 模型注册均落地。
- A15: CI 与物料：接受上游 CI 分层；`ci.yml`/`release.yml` 保持 fork 裁剪与 `macos-15-intel`；`Cargo.toml` 保持 tunecc repository、codegen-units=1、无 updater；依赖与锁文件一致；四处版本均为 `4.0.47-1`。
- A16: 全量检查通过：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`、`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo test --all-targets`；重负载检查串行执行，vitest 限 2 forks、Rust 测试限 4 threads。
- A17: 落地保真：最终态提交后运行 `scripts/fidelity-v446-v447.py`（`v4.0.47`/`v4.0.45`/`pre-sync-v446-v447`/`HEAD` 四 ref，原始文本行多重集差集）；上游侧缺失扣除 pre-sync 既有分歧后逐行归因，fork 侧缺失逐行归因，无非预期残余。
- A18: 更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4 与 README fork 差别清单，使文档与本轮终态一致。
- A19: Build/Verify 不推送、不打 tag；接受结果并归档后执行 `git push --force-with-lease origin main` 并创建、推送 annotated tag `v4.0.47-1`，不创建 PR、不使用 `--force`；交付后核对 main/tag 远端状态。

# 决策

- D1：锁已发布 tag `v4.0.47`，不纳入 tag 后 24 个未发布提交；沿用历轮口径。
- D2：同步方式沿用完整 `git rebase v4.0.47`，重放全部 240 个 fork 提交，不 cherry-pick、不 merge；共享文件取上游结构并叠加 fork 必要语义。
- D3：应用内更新器保持 fork 现状，不恢复 updater 插件、依赖、命令实现或自动检查。
- D4：`stream_check` 保持孤儿删除态；不注册、不调用、不接入 fork 逐模型测试链。
- D5：locale 按上游为准、fork 专属叶键按 pre-sync 原位置恢复；结构化 JSON 合并并显式查重，`de/ko/ru/tr` 不加 fork 键。
- D6：预设内容与排序取上游；fork 白名单判定、原下标编号与 hidden 过滤顺序不改。
- D7：CI/release 保持 fork 裁剪与 `macos-15-intel`；接受上游 backend 分层，不引入 Linux bundle、签名或 latest.json。
- D8：测试与结构重构随上游；knip/测试重构误判 fork 在用功能时以真实引用和回归结果为准做最小适配并登记。
- D9：采用单 change 推进（不拆 Supervisor）：rebase、冲突叠加、保真与全量回归围绕同一共享 Git 状态顺序执行。
- D10：本轮未发现上游新增与 fork 已有功能直接重复；Codex Fast/Lite、Auth Center、预设排序、托盘布局与 OMO 修复均按各自上游实现落地，fork 相邻语义保留。
- D11：WorkBuddy 按上游例外保留图片模型；fork 其他模型列表消费者继续接受共享过滤行为。
- D12（Q1=A，2026-12-03）：接受结果并归档后授权 `git push --force-with-lease origin main` 并创建、推送 annotated tag `v4.0.47-1` 触发 Release CI；不创建 PR，不使用 `--force`。
- D13（Q2=A，2026-12-03）：更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4 与 README fork 差别清单，使文档与本轮终态一致。

# Open questions

（Q1=A、Q2=A 已确认，无未决阻塞项。若 rebase 中出现新的直接功能重叠，仍按范围中的暂停规则另行询问。）
