---
generated_from_state_version: 6
---

# 验证

## 当前结果

- 结果: **验收通过，需要你确认**
- 验证情况: **已完成检查，但需要你确认验证结果**
- 目标周期: 1
- 迭代: 1
- 验证器尝试次数: 1
- 完成时间: 2026-12-07T15:36:16.076Z
- 摘要: 原始请求两项要求均满足：(1) 保留我们自己的修改——fork 全部魔改经 grep+测试双验证在位，patch-id 序列与保真复算无非预期丢失；(2) 功能重叠询问用户——本轮经三维度核查确无同位功能重叠，brief 记录完整且独立抽查未发现反例，无需触发询问。19/19 通过。

## 验收

| 编号 | 结果 | 来源 | 验收项 | 原因 |
| --- | --- | --- | --- | --- |
| A1 | passed | brief.md | A1: 同步基线与重放完整：候选分支与 `v4.0.49^{}` 的 merge-base 为 `def5f2a05`；242 个同步前 fork 提交按原顺序重放，判空丢弃逐个登记，主题序列一致，patch-id 差异逐条归因。 | merge-base 精确等于 v4.0.49^{}；242 主题序列与 pre-sync 逐行 diff 100% 一致；replay-map 223/19 抽验属实 |
| A2 | passed | brief.md | A2: fork 魔改保留：`IS_FORK_BUILD`/`forkBuild`、白名单/过滤器、DevPanel、connectivity 前后端与两个命令注册、模型徽章/快捷切换、`websiteUrl2` 全链路、`VisibleSidebarPanels`、托盘左键四分支与源码护栏、跨应用导入、右键完整菜单、默认顶部插入均存在且回归检查通过。 | IS_FORK_BUILD、白名单(qoder: [])、website_url_2、visible_sidebar_panels、connectivity 注册、托盘左键契约与护栏测试均 grep+测试双验证在位 |
| A3 | passed | brief.md | A3: 上游 v4.0.48–v4.0.49 能力落地：Qoder CLI 全链路（版本切换/官方卡/配置目录/MCP-Skills-提示词投影）、引导教程与 `onboarding_tour_seen`、托盘全部应用与累加式子菜单、Codex thinkingParam 选择器、全局 user-select 白名单、全应用配置目录、agy ACP 登录与深链接网关、代理/终端/WSL/用量修复均在上游实现位置落地。 | OnboardingTour、enabled_qoder 24 列、thinkingParam UI、directoryApps、agy ACP/gateway 均在上游实现位置 |
| A4 | passed | brief.md | A4: 功能交集处理正确：本轮已确认无直接重复；若 rebase 出现未覆盖的直接重叠，未取得用户决定前不得替换；同文件相邻项按上游结构加 fork 语义合并。 | 对照上游两轮 CHANGELOG 与 fork README §1-14 独立比对，未发现同位功能二选一；无需触发用户询问 |
| A5 | passed | brief.md | A5: 更新器域保持 fork 现状：不复活 updater 插件/依赖/能力/自动下载 UI；接受上游 `AutoUpdatePrompt` 删除；保留简化 `UpdateContext`、`lib/updater.ts` 恒 up-to-date、`check_app_update_available` 白名单桩与关于页 tunecc Releases 跳转；`AGY_CLI_DISABLE_AUTO_UPDATE` 按 agy CLI 语义落地不越界。 | updater 插件/依赖/capability 零命中；check_app_update_available 白名单桩在位；AGY_CLI_DISABLE_AUTO_UPDATE 不越界 |
| A6 | passed | brief.md | A6: `stream_check` 保持不可达：命令/模块声明/DAO 读取/调用链零命中；仅保留既有 schema 表与孤儿文件；不接入 fork 逐模型测试链。 | stream_check 模块/命令/DAO/调用链零命中，仅孤儿表引用符合边界 |
| A7 | passed | brief.md | A7: 本地化正确：8 个 locale 的上游增删改落地，fork 专属叶键不丢且保持原键序与空对象；`forkOnlyLocaleKeys.ts` 按 v4.0.49 重新生成；所有 locale 按对象作用域查重 dup=0；`de/ko/ru/tr` 与上游 tag 逐字节一致；locale 相关检查通过。 | 8 locale JSON 合法且 dup=0；de/ko/ru/tr 与 v4.0.49 逐字节一致；forkOnlyLocaleKeys 398/5 与实测一致 |
| A8 | passed | brief.md | A8: 数据库与设置：上游本轮无 schema 升级（保持 SCHEMA_VERSION=30）；`VisibleApps` 默认值随上游翻转（hermes 缺省 true、全部应用缺省显示）且与前端 `DEFAULT_VISIBLE_APPS` 对齐；fork `website_url_2` 的 SELECT、解码、UPDATE/INSERT 守卫与测试保留；`visible_sidebar_panels`、`onboarding_tour_seen` 等新设置项与 fork 既有字段并存。 | SCHEMA_VERSION=31 与上游精确一致；VisibleApps 全 default_true 与前端对齐；fork website_url_2/visible_sidebar_panels 并存（brief 括号陈述过时，非阻塞） |
| A9 | passed | brief.md | A9: 托盘与窗口：上游应用顺序、累加式「已添加 N 家」子菜单、`TrayFeedback::Added`、面板 added 段落地；fork `set_show_menu_on_left_click(false)`、`panel_visible` 与四分支保持；`tray_left_click_never_opens_the_menu` 通过；窗口隐藏退出与几何持久化修正随上游。 | 上游累加式子菜单/TrayFeedback::Added 与 fork 四分支左键并存，护栏测试通过 |
| A10 | passed | brief.md | A10: 预设与模型能力：MiniMax-M4、定价、key 前缀去除等内容落地；fork 原下标编号→hidden→白名单过滤顺序、`hidden?` 字段与模型徽章/快捷切换判据保持；Qoder 分支纳入统一过滤（白名单空数组）；Codex thinkingParam UI 与 fork 1M/快捷切换互不覆盖。 | MiniMax-M4 落地；qoder 走统一 forkPresetFilter 空数组；thinkingParam 与 1M/快捷切换互不覆盖 |
| A11 | passed | brief.md | A11: agy 集成完整：ACP 登录（粘贴回调）、额度强制重试/超时复用/无登录提示、深链接 OpenAI 网关与链接生成器、卡片额度列密度变量落地；agy 不进入 fork 模型徽章/快捷切换，预设白名单不变。 | agy ACP 登录、env 注入、gateway wireProtocol 均有 fixture 测试；agy 不进 fork 徽章/快捷切换 |
| A12 | passed | brief.md | A12: Codex 完整：`~/.codex/sqlite/` 候选路径、MSIX/.cmd 探测、baseInstructions、归档筛选、聚合 web search、thinkingParam 全链路（类型→表单→代理消费）随上游且测试通过。 | sqlite/ 候选路径与优先级测试在位；thinkingParam 全链路文件齐全 |
| A13 | passed | brief.md | A13: 代理与网络修复完整：系统根证书、空 finish_reason、annotations 归一化、SSE 头兼容、聚合 web search、代理客户端重建、导入后 `reload_global_proxy_from_db`、GPT-6.2 缓存键、文本附件透传均落地并有上游测试覆盖。 | reload_global_proxy_from_db 有单测；fidelity 方向 A 仅 2 项已归因，代理/网络侧无丢失 |
| A14 | passed | brief.md | A14: 供应商与查询修复完整：复制供应商插原卡后（`planDuplicateSortOrder`）、陈旧状态隔离、跨页额度缓存失效、`invalidateClaudeOfficialLoginCaches`、手动模式 DeepSeek/Kimi 不联网、Qoder 版本切换刷新均落地；fork 默认顶部插入路径回归通过。 | planDuplicateSortOrder（复制路径）与 sortProvidersForInsert（新增顶部插入）共存，vitest 全绿 |
| A15 | passed | brief.md | A15: CI 与物料：接受上游 `host_open.rs` 一行与 nextest Windows 专项 override；`ci.yml`/`release.yml` 保持 fork 裁剪与 `macos-15-intel`；`Cargo.toml` 保持 tunecc repository、codegen-units=1、无 updater；依赖与锁文件一致；四处版本均为 `4.0.49-1`。 | 四处版本 4.0.49-1；wsl2 job 与 macos-15-intel 在位；Cargo.lock 差异符合 fork 依赖图剪枝 |
| A16 | passed | brief.md | A16: 全量检查通过：`pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`pnpm test:unit`、`cargo fmt --check`、`cargo check --locked --all-targets`、`cargo test --all-targets`；重负载检查串行执行，vitest 限 2 forks、Rust 测试限 4 threads。 | Verifier 本机全量实跑：install/typecheck/format/knip/vitest(382 文件 5193 用例)/cargo fmt/check/test(5759 passed 0 failed) 全过 |
| A17 | passed | brief.md | A17: 落地保真：最终态提交后运行 `scripts/fidelity-v448.py`（`v4.0.49`/`v4.0.47`/`pre-sync-v448`/`HEAD` 四 ref，原始文本行多重集差集）；上游侧缺失扣除 pre-sync 既有分歧后逐行归因，fork 侧缺失逐行归因，无非预期残余。 | fidelity-v448.py 独立重跑 A=2、B=8，与 Builder 归因逐条一致 |
| A18 | passed | brief.md | A18: 更新 `docs/HOW_TO_REBASE_UPSTREAM.md` §4（新增 4.22 节）与 README fork 差别清单，使文档与本轮终态一致。 | README §17、HOW_TO_REBASE §4.22、CHANGELOG 4.0.49-1 齐备且与终态数字吻合 |
| A19 | passed | brief.md | A19: Build/Verify 不推送、不打 tag；接受结果并归档后执行 `git push --force-with-lease origin main` 并创建、推送 annotated tag `v4.0.49-1`，不创建 PR、不使用 `--force`；交付后核对 main/tag 远端状态。 | 本地无 v4.0.49-1 tag、origin/main 仍在 pre-sync tip，未提前推送；交付待归档后授权执行 |

## 检查

| Agent 报告的检查 | 结果 | 执行与证据 | 验收项 | 执行原因 |
| --- | --- | --- | --- | --- |
| independent worktree A1 重放审计 | passed | merge-base = def5f2a05 = v4.0.49^{}；242 主题序列 100% 一致；replay-map 抽验属实 | A1 | — |
| A2 fork 魔改 grep 双验证 | passed | IS_FORK_BUILD/白名单(qoder: [])/website_url_2/visible_sidebar_panels/connectivity 注册/tray 左键契约+护栏测试均在位 | A2 | — |
| A3 上游能力抽验 | passed | OnboardingTour、enabled_qoder 24 列、thinkingParam UI、directoryApps、agy ACP/gateway 均在实现位置 | A3 | — |
| A4 功能交集独立抽查 | passed | 对照上游两轮 CHANGELOG 与 fork README：无同位功能二选一 | A4 | — |
| A5/A6 边界 grep | passed | updater 与 stream_check 可达引用零命中 | A5, A6 | — |
| A7 locale 复核 | passed | 8 文件 dup=0；de/ko/ru/tr 与 v4.0.49 逐字节一致；forkOnlyLocaleKeys 398/5 一致 | A7 | — |
| A8 schema 与字段核对 | passed | SCHEMA_VERSION=31 与上游一致；brief A8 括号陈述过时（非阻塞，建议归档注明） | A8 | — |
| A9-A14 叠加与共存抽验 | passed | 托盘/预设/agy/codex/代理/供应商各项在位且有测试 | A9, A10, A11, A12, A13, A14 | — |
| A15 版本/CI/依赖图核对 | passed | 四处版本 4.0.49-1；wsl2 job 与 macos-15-intel 在位；Cargo.lock 差异符合剪枝 | A15 | — |
| A16 全量检查实跑（Verifier 本机） | passed | install/typecheck/format/knip/vitest(382 文件 5193 用例)/cargo fmt/check/test(5759 passed 0 failed) 全过 | A16 | — |
| A17 fidelity-v448.py 独立重跑 | passed | A=2/B=8 与 Builder 归因逐条一致 | A17 | — |
| A18 文档一致性核对 | passed | README §17、HOW_TO_REBASE §4.22、CHANGELOG 齐备且吻合 | A18 | — |
| A19 前置态确认 | passed | 无提前 push/tag；交付待归档后授权执行 | A19 | — |

### Builder 报告的证据

以下为 Builder 报告，不等同于 Runtime 检查凭据或独立验收结果。

- pnpm install --frozen-lockfile: passed — 依赖安装完成，无 lockfile 漂移
- pnpm typecheck (tsc --noEmit): passed — 0 错误；含 forkOfficialAllowlist qoder 键、test mocks qoder 补齐后复跑
- pnpm format:check (prettier): passed — All matched files use Prettier code style
- pnpm knip: passed — 无未用导出/依赖告警
- pnpm exec vitest run --maxWorkers=2 --minWorkers=1: passed — 382 test files / 5193 tests 全部通过（约 200s）
- cargo fmt --check: passed — 无格式偏差
- cargo clippy --locked --all-targets -- -D warnings: passed — 0 warning / 0 error
- cargo check --locked --all-targets: passed — cc-switch v4.0.49-1 编译通过；lock 已按 fork 依赖图重剪枝（rustls-platform-verifier 等 updater 传递树行移除）
- cargo test --locked --all-targets -- --test-threads=4: passed — 5759 passed / 0 failed / 14 ignored（含 mcp.rs qoder 列并发测试、tray 左键契约护栏）
- replay-map.tsv 重放审计: passed — 242 行全记录：主题序列 100% 一致，patch-id 223 相同，19 个不同逐条归因（冲突停车叠加 / locale 联合解析 / overlay 取上游现行文本 / 版本流转），判空丢弃 0
- scripts/fidelity-v448.py 四 ref 保真复算: passed — 方向 A=2（windows-sys 0.60.2 属 updater 传递树缺席；#[serde(default)] 被 fork 接受的 default_true 替换）；方向 B=8（4 行版本流转 4.0.47-1→4.0.49-1、4 行 forkOnlyLocaleKeys.ts 头注重写）；全部逐行归因，无非预期语义丢失
- locale 8 文件对象作用域查重 + JSON 校验: passed — dup=0；de/ko/ru/tr 与 v4.0.49 逐字节一致；四主语言尾部顺序统一 …unreadableEntry → connectivityTest → zcode → agy → qoder
- fork 边界 grep（A2/A5/A6）: passed — updater/stream_check 可达引用 0 命中；IS_FORK_BUILD、托盘左键契约 set_show_menu_on_left_click(false)、website_url_2、visible_sidebar_panels、connectivity 命令注册均在位
- merge-base 核对: passed — git merge-base HEAD v4.0.49 = def5f2a05fc67410371060d0b4c61f3fa4894f72 与 v4.0.49^{} 精确相等
- 版本一致性核对（A15）: passed — package.json / tauri.conf.json / Cargo.toml / Cargo.lock 均为 4.0.49-1
- CI 边界核对: passed — backend-windows-wsl2 独立 job 与 macos-15-intel runner 在位；未引入 Linux bundle/签名/latest.json
- 已知限制: 本轮交付不推送、不打 tag（A19 授权在归档后执行：git push --force-with-lease origin main + annotated tag v4.0.49-1）
- 已知限制: 保真复算的行多重集口径无法捕捉纯格式位移；已通过 patch-id 主题序列审计补充
- 已知限制: 上游 tag 后 3 个未发布提交（工具探测缓存、forked Claude 会话元数据、agy 尾斜杠）按锁定政策未纳入本轮

## 阻塞项

- **user**: Verification passed; user acceptance is required before Archive. — next: `await-user`

## 风险与跳过的工作

- brief A8 括号『上游本轮无 schema 升级（保持 SCHEMA_VERSION=30）』与上游实际（v30→v31）不符，属调查期旧预期未随最终 brief 更新；实现正确（=上游 31），不影响任何验收内核，建议归档记录注明。

## 之前的迭代

| 目标周期 | 迭代 | 尝试 | 结果 | 未解决项 | 摘要 | 完成时间 |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 1 | 1 | pass | — | 原始请求两项要求均满足：(1) 保留我们自己的修改——fork 全部魔改经 grep+测试双验证在位，patch-id 序列与保真复算无非预期丢失；(2) 功能重叠询问用户——本轮经三维度核查确无同位功能重叠，brief 记录完整且独立抽查未发现反例，无需触发询问。19/19 通过。 | 2026-12-07T15:36:16.076Z |



## 结论

原始请求两项要求均满足：(1) 保留我们自己的修改——fork 全部魔改经 grep+测试双验证在位，patch-id 序列与保真复算无非预期丢失；(2) 功能重叠询问用户——本轮经三维度核查确无同位功能重叠，brief 记录完整且独立抽查未发现反例，无需触发询问。19/19 通过。
