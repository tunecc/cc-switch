# 完整目标规格：upstream-sync（v4.0.54 轮）

## 概述

fork `tunecc/cc-switch` 在不丢失 fork 行为的前提下，保持可干净 rebase 到上游已发布版本之上。本轮把 fork 从上游 `v4.0.53` 推进到已发布 `v4.0.54`，目标 peeled commit 为 `89ba960397b01acb848b6727bc355e8a015c27a0`，并按原顺序重放同步前 fork 的 265 个提交。`v4.0.54` 之后的两个未发布 deep link 提交不属于本轮。

## Git 与同步终态

- 候选分支的 merge-base 等于 `v4.0.54^{}`。
- `v4.0.54..候选分支` 仅包含重放后的 fork 提交、本轮同步/验证/归档提交和 Comet 正式产物；不包含 `upstream/main` 的未发布提交。
- `pre-sync-v454` 仅作为本地安全参照，指向同步前 fork HEAD，不推送。
- 同步前 fork 的 265 个提交按原顺序重放；每个判空、跳过和 patch-id 差异都在 replay map 中记录原因。
- 不使用 merge 或 cherry-pick；Build/Verify 不 push、不创建 tag。

## 上游 v4.0.54 能力

### Antigravity 官方卡与额度

当 Antigravity 使用第三方网关卡且列表没有可见的官方登录卡时，创建本机登录官方卡 `agy-official`，使用户可以切回官方账号并移除网关。启动、保存第三方卡、深链导入和官方账号同步路径均保持该兜底行为。

额度查询在成功输出后尽快返回，并按成功/失败和手动刷新区分缓存策略；重启或账号切换时复用有效快照。网关卡生效时的刷新提示明确说明需切回官方卡，托盘刷新和 React Query 缓存保持一致。

### Sessions 与 Skills

从侧栏进入或恢复 Sessions 页面默认显示全部应用；只有应用页的“查看会话”入口使用当前应用过滤。同一仓库存在同名 Skill 时，所有搜索结果基于完整结果集判断碰撞，并显示仓库内相对路径。

### Codex

按 access token JWT 的 `exp` 判断登录是否过期，无法读取时回退到原有的时间规则。有效登录不强制使用 bundled model list；登录过期且身份完整时，复用同一账号当前 Codex 版本的缓存官方模型列表，不能跨账号复用，也不能刷新过期 token。启动 Codex 0.177 时不传递已不受支持的 `model_supports_reasoning_summaries` 字段。

### 代理与工具协议

Messages ↔ Responses bridge 保留 DeepSeek 没有 `encrypted_content` 的 plaintext reasoning 内容，并正确处理签名封套与流式签名增量。GPT-6.3 Astra 复用可缓存的开发者指令路径和稳定 prompt cache key。Claude base URL 在已包含完整 endpoint 后缀时先去除后再拼接目标路径。工具发现只扫描直接 `input[]` 项，不从嵌套结构注入工具。

### 运行时与 Windows

周期备份、后台会话同步和轻量模式适时回收 SQLite 页缓存；空闲 FTS5 writer 在任务结束或进入轻量模式时关闭并按需重开；Codex replay cache 超过上限时淘汰条目。Windows 下由 Tern 管理的 OMP 安装、目录和 bundled copy 不参与发现与 PATH 默认选择。

## fork 保留行为

### 构建与预设

`IS_FORK_BUILD`、`__CCS_FORK_BUILD__`、fork DevPanel、fork 标识和隔离预览配置保持。fork 预设过滤策略保持，当前完整上游预设不因本轮上游新增而扩大 fork 白名单。

### 供应商表单、卡片与连通性

供应商卡片的模型徽章和快捷切换保持：Claude、Codex、Gemini 与 Grok Build 使用各自配置格式，Grok Build 使用 `[models] default` 和对应 profile 表。Claude 自动审查模型同步保持。逐模型连通性探测、请求详情、批量探针、跨应用供应商导入、双官网链接、右键完整菜单、置顶/置底、顶部插入和添加供应商左右键行为保持。

上游新增官方账号卡、官方编辑器和账号同步功能与 fork 入口叠加；fork 的模型徽章、连通性入口和供应商导入不额外复制到不适用的官方账号卡。

### 托盘、侧栏与裁剪域

托盘左键切换主窗口、原生菜单左键不误弹出、`panel_visible` 分支和相关测试保持。侧栏面板显隐和批量连通性开关保持。updater 插件、命令、依赖、托盘菜单和面板下载入口保持移除；`stream_check` 保持不可达。fork 的 CI 发布范围、WSL2 非阻塞约束、`codegen-units = 1` 和 `tunecc` 仓库标识保持。

## 合并和冲突规则

- `CHANGELOG.md` 同时保留上游 `4.0.54` 发布段和 fork `4.0.53-2` / `4.0.53-1` 等历史段，顺序按版本从新到旧。
- `package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json` 的版本统一为 `4.0.54-1`，fork 的依赖、发布开关、仓库和构建约束保留。
- locale 文件合入上游 Codex/Antigravity 新增和改写键，同时保留 fork 的 DevPanel、连通性测试、模型快捷切换、深链和其他专属键；对象作用域内不允许重复键，fork-only 统计以目标 tag 的 `en.json` 差集重新计算。
- `src-tauri/src/database/backup.rs`、`src-tauri/src/lib.rs`、`src-tauri/src/services/provider/mod.rs`、`src-tauri/src/tray.rs` 等共享源码合入上游内存/账号/缓存逻辑，并保留 fork 的 updater、stream_check、托盘、网站字段和供应商行为。
- 如果实施阶段发现同一用户触发或同一数据字段存在互斥实现，暂停 rebase，分别评估保留 fork、采用上游、混合合并三种方案，向用户询问后才继续。

## 版本与物料

- `package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json` 的应用版本为 `4.0.54-1`。
- 落地上游 `CHANGELOG.md`、`docs/release-notes/v4.0.54-{en,ja,zh}.md`、`src/whats-new/4.0.54.json`，并按 fork 版本规则保留 fork 发布说明。
- 不修改 `scripts/clean-target.sh`。

## 验收标准

### A1：基线与重放完整

候选分支 merge-base 为 `v4.0.54^{}`；265 个 fork 提交均已按原顺序重放，判空/跳过/patch-id 差异逐条登记。

### A2：上游功能落地

Antigravity 官方卡兜底与额度缓存、Sessions 全应用入口、同仓库同名 Skills 路径、Codex 过期与缓存模型列表、代理协议修复、运行时内存回收和 Windows Tern OMP 排除均存在于目标实现位置并通过对应检查。

### A3：fork 功能保留

构建标识、DevPanel、预设过滤、模型徽章/快捷切换、Claude 自动审查模型同步、连通性测试、跨应用导入、双官网链接、供应商菜单与排序、添加供应商左右键、侧栏显隐和托盘左键契约均存在且通过回归检查。

### A4：裁剪域与构建约束

updater 和 `stream_check` 不可达；`createUpdaterArtifacts` 为 `false`；fork 仓库标识、`codegen-units = 1`、发布范围和 WSL2 非阻塞语义保持。

### A5：locale 与版本

八个 locale 合入上游新增/改写键并保留 fork 专属键，作用域内重复键为零；`forkOnlyLocaleKeys.ts` 按目标 tag 差集复算；四个版本字段为 `4.0.54-1`；release notes 与 whats-new 文件存在，CHANGELOG 同时保留上游与 fork 历史。

### A6：保真与交集处理

`fidelity-v454.py` 对共同差异文件、逐文件增删行多重集、locale 键序和上游新增/删除文件给出可复算结果；无未归因残余。所有实际直接功能重叠均有用户决定或可证明为可叠加行为。

### A7：检查结果真实可追溯

按设备资源约束分批运行前端单测，并执行 `pnpm typecheck`、`pnpm format:check`、`pnpm knip`、`cargo fmt --check`、先无锁后锁定的 `cargo check`、`cargo clippy` 和分线程 Rust 测试；报告每项真实结果，失败、阻塞和环境限制不伪装为通过。

### A8：范围与交付边界

Build/Verify 不 push、不打 tag、不创建 PR、不清理工作区；主工作区原有 `scripts/clean-target.sh` 未修改、未纳入候选。

## 非目标

- 不纳入 `v4.0.54` 之后的 `upstream/main` 未发布提交。
- 不恢复 updater 或 `stream_check`。
- 不扩展 fork 功能或改变用户已确认的交互。
- 不处理与同步无关的新功能、依赖升级或远端交付。
