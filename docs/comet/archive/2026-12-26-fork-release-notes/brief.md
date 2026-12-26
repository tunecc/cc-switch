# 目标

让 fork 的每一个 Release 都有看得懂的更新公告：GitHub 上已有的 54 个 Release 全部补上对应版本的公告，`CHANGELOG.md` 成为每个 fork 版本的唯一事实来源，以后的发版由 Release CI 自动读取对应段落作为正文。

# 背景与现状（已调查）

- GitHub `tunecc/cc-switch` 上有 54 个 Release：`v3.20.0-1`（2026-08-20）至 `v4.0.60-1` 共 53 个，加上本轮刚发的 `v4.0.62-1`。53 个历史 Release 的正文全部是同一份写死的模板（标题、官网提示、下载文件名、未签名说明），没有任何版本内容；无草稿、无预发布标记。
- `CHANGELOG.md` 共 128 个 `## [版本]` 段落：上游段落 108 个，fork 版本段落 20 个。fork 段落里 15 个对应已发布 Release（英文，写法是「Upstream Sync / Fork preservation」），2 个（`4.0.45-2`、`4.0.49-1`）对应的 tag 没有发布 Release，3 个 `3.9.0-x` 早于本仓库的发版历史。其余 39 个已发布 Release 在仓库里没有任何记录。
- `.github/workflows/release.yml` 的发布任务用固定的 `body:` 字符串，不读取仓库内任何文件。
- 应用内「更新摘要」对 fork 版本不出现（`4.0.62-1` 在语义化版本里小于 `4.0.62`）。本轮不做，见非目标。
- 历史内容可以可靠重建：每个 Release 的 tag 都能确定它基于的上游版本（上游 tag 是该 tag 的祖先）以及相对上一个 Release 新纳入的上游版本区间；fork 侧的新增可以通过「该区间内新归档的 Comet change」加「新出现的功能/修复提交」定位。fork 每次同步都会把整条 fork 提交链重放到新上游上，所以 fork 提交要按标题做跨版本的累计差集，不能直接数 `上一个 tag..本 tag`。

# 用户已确认的决定

- D1 工作区：新 worktree。分支 `comet/fork-release-notes`，目标 `main`，目录 `.worktrees/fork-release-notes`。
- D2 渠道：GitHub Release 正文（授权直接在 GitHub 上改写全部历史 Release 的正文）与仓库 `CHANGELOG.md`（唯一事实来源，以后每次发版都从这里出）。
- D3 语言：中文。`CHANGELOG.md` 里现有的英文 fork 段落一并改写为中文；上游自己写的段落保持英文原样，不翻译、不改动。
- D4 以后发版：改 `release.yml`，由 CI 从 `CHANGELOG.md` 读取对应版本的段落作为 Release 正文；找不到段落时回退到现有模板，不中断发版。
- D5（2026-12-26 修订）：允许改 `knip.json`。knip 不把脚本的类型声明文件与同名 `.mjs` 配对，`pnpm knip` 要通过只能在 `ignore` 列表加 `scripts/*.d.mts`；其余验收标准不变。

# 范围

## 目录结构

### 修改 `CHANGELOG.md`

- 为全部 54 个已发布 Release 各提供且仅提供一个 fork 版本段落，格式见「公告规则」。
- 现有 15 个对应 Release 的英文 fork 段落改写为同一中文结构。
- `4.0.45-2`、`4.0.49-1` 两个段落的内容并入各自下一个实际发布的版本（`4.0.45-3`、`4.0.49-2`）后删除；`3.9.0-1/2/3` 三个段落的内容与位置不动。
- 上游段落数量与内容不变（108 个）。完成后 fork 段落共 57 个（54 个 Release + 3 个 `3.9.0-x`）。

### 修改 `.github/workflows/release.yml`

- `publish-release` 任务在上传 Release 前检出仓库（稀疏检出 `CHANGELOG.md` 与脚本即可），运行 `scripts/release-notes.mjs <tag>` 生成正文文件，改用 `body_path` 发布。
- 脚本找不到对应段落时输出 warning，并用脚本的 `--template <tag>` 生成与现在完全相同的模板正文。
- Release 名称、资产上传、`prerelease: false`、触发条件和其余任务不变。

### 新建 `scripts/release-notes.mjs`

- `node scripts/release-notes.mjs <tag> [--changelog <path>]`：从 `CHANGELOG.md` 提取 `<tag>` 对应的 fork 段落，输出完整 Release 正文（标题、官网提示、一句简介、更新内容、下载列表、未签名说明）到 stdout；段落缺失时非零退出。
- `node scripts/release-notes.mjs --template <tag>`：输出与现有 workflow 完全一致的模板正文。
- 只依赖 Node 内置模块，无需 `pnpm install`；同时导出提取与渲染函数供测试使用，并附带类型声明文件。

### 新建 `tests/config/releaseNotes.test.ts`

- 校验 `CHANGELOG.md` 的 fork 段落：每个段落标题格式正确且唯一、含「上游更新」与「Fork 改动」两个小节、不再出现旧的英文写法；全文 `## [版本]` 标题按语义化版本严格降序；`package.json` 的当前版本有对应段落（以后漏写公告会直接测试失败）。
- 校验脚本：能按版本取到正确段落、缺失时失败、模板输出与预期一致。

### 修改 `knip.json`

- `ignore` 列表增加 `scripts/*.d.mts`，其余不动。knip 会把没有被引用的类型声明文件报成未使用文件，而它不把 `scripts/release-notes.d.mts` 与同名的 `.mjs` 配对；不在测试里写绕开它的取巧导入。

### 修改 `docs/HOW_TO_REBASE_UPSTREAM.md`

- 在「文档维护约定」补充：每次 fork 发版（包括上游同步的收尾提交）必须在 `CHANGELOG.md` 添加该版本的 fork 段落；Release 正文由 CI 自动读取；同步时该文件顶部与 fork 段落附近出现冲突的处理方式。

### 明确不建

- 不新建按版本拆分的公告文件目录（`CHANGELOG.md` 是唯一来源）。
- 不改动应用源码、`src/whats-new/`、locale 与任何运行时行为。
- 不改动 Release 的名称、tag、附件和预发布标记，不重打任何 tag。

# 公告规则

- 段落标题：`## [X.Y.Z-N] - YYYY-MM-DD`，日期取该 Release 在 GitHub 上的发布日期（东八区）。
- 位置：按「新在前」的语义化版本降序排列，fork 段落紧跟在它所基于的上游版本段落之上；同一上游版本有多个 fork 版本时 `-N` 大的在前。
- `### 上游更新`：列出相对上一个 fork Release 新纳入的上游版本（例如「同步到上游 `v4.0.62`，本版新纳入 v4.0.61、v4.0.62」），每个上游版本给 1–3 条中文要点，取自上游 `CHANGELOG.md` 对应段落。首个 Release（`v3.20.0-1`）写明「Fork 首个 Release，基于上游 v3.20.0」，不列上游要点；没有新纳入上游版本的 Release 写明「无新增上游更新（仍基于上游 `vX.Y.Z`）」。
- `### Fork 改动`：只列用户可见的 fork 新增、行为变化与修复，每条一句话；每条对应一个已归档的 Comet change 或一组功能/修复提交。CI、构建、文档、测试、同步内部维护类提交不写。纯同步的 Release 写「仅同步上游，fork 既有功能全部保留」。
- 没有 GitHub Release 的本地 tag（`v4.0.26-1`、`v4.0.45-2`、`v4.0.49-1`）不单独成段，其内容计入下一个实际发布的 Release。
- Release 正文 = `## CC Switch <版本>` + 官网提示 + 一句简介 + 该 fork 段落的正文（不含段落标题）+ 下载列表 + 未签名说明。

# 实施与溯源

- 溯源表保存在本 change 目录（`provenance.tsv`）：每个 Release 一行，记录发布日期、上游基线、新纳入的上游版本、对应的 fork 提交（按该 tag 当时的 SHA）与已归档的 Comet change，供验收逐条核对。
- 历史 Release 正文的改写在交付阶段执行：先 dry-run 为 54 个 Release 生成预期正文并逐个做结构校验，再调用 `gh release edit <tag> --notes-file <file>` 只改正文；随后重新读取 54 个正文与本地结果逐字比对，并核对名称、附件数量、预发布标记与改写前一致。
- 2026-12-26 当天发布的 `v4.0.62-1` 使用的是旧模板，也在这 54 个之列。

# 非目标

- 应用内「更新摘要」弹窗对 fork 版本生效（用户本轮未选；需要改版本比较逻辑并逐版维护条目，另立 change）。
- 翻译或改写上游自己写的 `CHANGELOG.md` 段落。
- 改动 `3.9.0-1/2/3` 三个段落；为没有 Release 的本地 tag 单独保留段落。
- 调整 Release 的其它字段或重新发布任何版本。

# 交付与授权

- Git 交付（快进并推送 `main`、清理 worktree 与分支）需要本 change 自己的交付授权，不沿用 `sync-upstream-v462` 的授权。
- 改写 54 个 GitHub Release 正文属于对外动作，已由用户在 D2 中明确授权；在验收通过后的交付步骤执行，执行后立即核对并汇报。
- Build 与 Verify 阶段不推送、不改写 GitHub Release；补写只做本地 dry-run。

# 验收示例

- A1 覆盖完整：`CHANGELOG.md` 为 GitHub 上全部 54 个 fork Release 各提供且仅提供一个 `## [X.Y.Z-N] - 日期` 段落，日期为 Release 发布日期；除 `3.9.0-1/2/3` 外不存在没有对应 Release 的 fork 段落；全文 `## [版本]` 标题按语义化版本严格降序。
- A2 结构与语言：每个 fork 段落为中文，含 `### 上游更新` 与 `### Fork 改动` 两个小节；旧的英文写法（`**Upstream Sync**`、`**Fork preservation**`）全部消失；上游段落数量保持 108 个且内容不变。
- A3 内容准确：每个 Release 段落的「上游更新」与「Fork 改动」符合公告规则，每条都能在溯源表里找到对应的上游 CHANGELOG 段落、fork 提交或已归档的 Comet change。
- A4 提取脚本：`scripts/release-notes.mjs` 对任意已发布 tag 输出完整 Release 正文；段落缺失时非零退出；`--template` 输出与现有 workflow 模板逐字一致；单元测试覆盖这些分支并通过。
- A5 CI 自动读取：`release.yml` 的发布任务改为检出后调用脚本并以 `body_path` 发布，找不到段落时回退模板并输出 warning，不中断发版；在本地对 tag `v4.0.62-1` 的检出内容运行脚本可得到完整正文。
- A6 配置守卫：新增的配置测试通过，且在人为删除一个 fork 段落或写乱顺序时测试会失败（变异验证）；`pnpm typecheck`、`pnpm format:check`、`pnpm knip` 不受新增文件影响。
- A7 补写就绪：dry-run 为 54 个 Release 全部生成预期正文并逐个通过结构校验，执行脚本只改正文字段。
- A8 范围受控：除 `CHANGELOG.md`、`release.yml`、脚本及其类型声明、新测试、`knip.json`、`HOW_TO_REBASE_UPSTREAM.md` 的维护约定与本 change 目录外无其它改动；不改应用源码与运行时行为。
