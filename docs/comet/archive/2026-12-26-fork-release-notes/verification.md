---
generated_from_state_version: 17
---

# 验证

## 当前结果

- 结果: **已归档**
- 验证情况: **已在实现会话中完成验收**
- 目标周期: 2
- 迭代: 1
- 验证器尝试次数: 1
- 完成时间: 2026-12-26T10:08:01.005Z
- 摘要: 候选 8837a2b1d 按修订后的 Shape 验收：A1–A8 全部通过。实现相对上次确认没有变化，唯一差异是 knip.json 的 1 行已进入 A8 的文件清单。未运行的检查与 Build 报告一致：整跑 pnpm test:unit（按用户约束只分批跑了 tests/config）、cargo 检查（无 Rust 改动）、真实的 Release CI 运行（要等下一次推送 fork tag）；没有任何验收项要求它们。Builder 报告里「release-notes.mjs extraction and template」一条 note 末尾的「MISSING」是报告生成脚本的解析笔误，实际结果为逐字节一致（见本结果同名检查与「template against the previous workflow body」）。

## 验收

| 编号 | 结果 | 来源 | 验收项 | 原因 |
| --- | --- | --- | --- | --- |
| A1 | passed | specs/release-notes/spec.md | 覆盖完整：CHANGELOG.md 为 GitHub 上全部 54 个 fork Release（v3.20.0-1 至 v4.0.62-1）各提供且仅提供一个 `## [X.Y.Z-N] - 日期` 段落，日期为 Release 发布日期；除 3.9.0-1/2/3 外不存在没有对应 Release 的 fork 段落；全文 `## [版本]` 标题按语义化版本严格降序。 | 独立脚本对 git show HEAD:CHANGELOG.md 与 GitHub 实时数据核对：54 个 Release 各有且仅有一个段落、无多余 fork 段落、段落日期等于 published_at 的东八区日期、全文降序、每个 fork 段落紧贴其上游基线段落之上 |
| A2 | passed | brief.md | 结构与语言：每个 fork 段落为中文，含 `### 上游更新` 与 `### Fork 改动` 两个小节；旧的英文写法（`**Upstream Sync**`、`**Fork preservation**`）全部消失；上游段落数量保持 108 个且内容不变。 | 相对基线提交 6b66a9d8f：段落 128 → 165；上游段落 108 → 108 且逐段逐字相同、顺序与文件头不变；3 个段落（4.0.60、4.0.55、4.0.54）仅补回段间空行；54 个 fork 段落均为中文，依次含 `### 上游更新` 与 `### Fork 改动`；旧英文写法 21 处 → 0；3.9.0-1/2/3 内容与位置不变 |
| A3 | passed | specs/release-notes/spec.md | 内容准确：每个 Release 段落的「上游更新」与「Fork 改动」符合公告规则（上游版本区间与 1–3 条要点；fork 侧只列用户可见的新增与修复；纯同步与无新增上游更新的版本按约定写法），每条都能在溯源表 provenance.tsv 中找到对应的上游 CHANGELOG 段落、fork 提交或已归档的 Comet change。 | 用 git 祖先关系重算每个 Release 的上游基线与新纳入版本，54 个全部与段落一致（首个 1、无新增 9、有新增 44）；44 个版本下每个上游版本 1–3 条要点且每条至少有一个代码片段或专有名词出现在上游段落里（0 条不符）；38 条 Fork 改动分布在 22 个 Release，逐条对照 provenance.tsv 复核；docs/comet/changes/fork-release-notes/provenance.tsv 54 行 × 10 列：发布日期、上游基线、新纳入上游版本及其 CHANGELOG 段落、已归档 Comet change、新出现的 fork 提交（tag 当时的 SHA）、核对后不写入公告的提交及原因 |
| A4 | passed | specs/release-notes/spec.md | 提取脚本：scripts/release-notes.mjs 对任意已发布 tag 输出完整 Release 正文；段落缺失时非零退出；`--template` 输出与现有 workflow 模板逐字一致；单元测试覆盖这些分支并通过。 | 54 个 tag 均输出完整正文；缺失段落退出码 1（stdout 为空、stderr 写明 tag）；非 fork tag 退出码 2（stdout 为空）；`--template` 与基线 release.yml 的旧 body 模板代入 tag 后 cmp 逐字节一致：True；50 个现存 Release 正文与 `--template` 输出逐字一致；最早的 v3.20.0-1 … v3.20.3-1 四个只差换行符（GitHub 上为 CRLF）；54 个均非草稿、非预发布、各 4 个附件 |
| A5 | passed | specs/release-notes/spec.md | CI 自动读取：release.yml 的发布任务改为检出后调用脚本并以 body_path 发布，找不到段落时回退模板并输出 warning，不中断发版；Release 名称、资产上传、prerelease 与触发条件不变；在本地对 tag v4.0.62-1 的检出内容运行脚本可得到完整正文。 | 在只含 CHANGELOG.md 与 scripts/release-notes.mjs（取自 HEAD）的目录里执行 publish-release 的步骤脚本：v4.0.62-1 退出码 0，生成正文与脚本直接输出逐字节相同：True；v4.0.62-9 退出码 0 并回退模板 |
| A6 | passed | specs/release-notes/spec.md | 配置守卫：新增的 tests/config/releaseNotes.test.ts 通过，且在人为删除一个 fork 段落或写乱顺序时测试会失败（变异验证）；pnpm typecheck、pnpm format:check、pnpm knip 不受新增文件影响。 | 在候选 8837a2b1d 上运行：14 passed (14)；在候选 8837a2b1d 上运行：10 / 10 变异被测试拦下（删除非当前段落、删除当前段落、挪动位置、重复段落、改小节名、旧英文写法、workflow 退回 body:、删除检出步骤、改模板文字、版本号无段落），每次变异后文件均已还原；exit 0；exit 0；exit 0（knip.json 的 ignore 列表含 scripts/*.d.mts）；52 个文件 / 892892 + 162162 + 401401 + 8989 条，4 批（14/14/14/10）串行、每批 --maxWorkers=2，各批退出码 0,0,0,0；分批执行，不是一次整跑 pnpm test:unit |
| A7 | passed | specs/release-notes/spec.md | 补写就绪：dry-run 为 54 个 Release 全部生成预期正文并逐个通过结构校验，执行脚本只改正文字段；Build 与 Verify 阶段不改写 GitHub 上的任何 Release。 | docs/comet/changes/fork-release-notes/backfill-releases.py 默认 dry-run：54 个 Release 全部渲染并通过结构校验，54 个待改写、0 个已是最新；Release 数量与 --expect 不符时在渲染前中止；GitHub 未被修改（dry-run only） |
| A8 | passed | brief.md | 范围受控：除 `CHANGELOG.md`、`release.yml`、脚本及其类型声明、新测试、`knip.json`、`HOW_TO_REBASE_UPSTREAM.md` 的维护约定与本 change 目录外无其它改动；不改应用源码与运行时行为。 | exit 0（knip.json 的 ignore 列表含 scripts/*.d.mts）；git diff --check 6b66a9d8f..HEAD：exit 0；git diff --name-only 6b66a9d8f..HEAD = CHANGELOG.md、.github/workflows/release.yml、scripts/release-notes.d.mts、scripts/release-notes.mjs、tests/config/releaseNotes.test.ts、docs/HOW_TO_REBASE_UPSTREAM.md、knip.json；全部在修订后的 A8 文件清单内，src/ 与 src-tauri/ 零改动 |

## 检查

| Agent 报告的检查 | 结果 | 执行与证据 | 验收项 | 执行原因 |
| --- | --- | --- | --- | --- |
| independent CHANGELOG verification | passed | git show HEAD:CHANGELOG.md 对比基线提交 6b66a9d8f 与 GitHub 实时数据（独立脚本）：sections: base 128 -> candidate 165；A2 upstream blocks identical and in order: True \| head identical: True；A2 old English wording hits in candidate: 0 \| in base: 21；A2 legacy trio identical and in place: True；A2 fork sections with wrong structure: []；A1 live releases: 54 \| without exactly one section: [] \| sections without release: []；A1 heading date != GitHub publish date (Asia/Shanghai): []；A1 strictly descending outside legacy trio: True；A1 fork section not directly above its base: [] | A1, A2 | Verifier 独立核对，不依赖 Builder 的测试与装配脚本 |
| section content against git history | passed | git 祖先关系重算上游基线与新纳入版本：A3 upstream range/base mismatches: []；A3 kinds: {'first': 1, 'fork_items': 38, 'new': 44, 'none': 9}；A3 bullet problems: 0 | A3 | Verifier 独立核对，不依赖 Builder 的测试与装配脚本 |
| provenance | passed | docs/comet/changes/fork-release-notes/provenance.tsv 54 行 × 10 列：发布日期、上游基线、新纳入上游版本及其 CHANGELOG 段落、已归档 Comet change、新出现的 fork 提交（tag 当时的 SHA）、核对后不写入公告的提交及原因 | A3 | 溯源表未变 |
| release-notes.mjs extraction and template | passed | 54 个 tag 均输出完整正文；缺失段落退出码 1（stdout 为空、stderr 写明 tag）；非 fork tag 退出码 2（stdout 为空）；`--template` 与基线 release.yml 的旧 body 模板代入 tag 后 cmp 逐字节一致：True | A4 | 本轮在候选上重新执行。Builder 报告该条 note 末尾的「MISSING」是 Builder 报告生成脚本的解析笔误（把冒号分隔的日志行按等号解析），实际日志行为 template-identical-to-old-workflow-body: True |
| template against the previous workflow body | passed | node scripts/release-notes.mjs --template v4.0.60-1 的输出与从基线提交 6b66a9d8f 的 release.yml 取出的旧 body 模板（代入 tag）cmp 逐字节一致：True | A4 | Verifier 独立核对，不依赖 Builder 的测试与装配脚本 |
| release workflow invariants | passed | 解析新旧 release.yml（基线 6b66a9d8f 与 HEAD）对比：on / permissions / concurrency / name / 任务列表一致 = True，`release` 任务逐字一致 = True；publish-release 的 name / runs-on / needs / if / permissions 不变、上传步骤除 body → body_path 外 with 与 env 不变 = True。顶层那一项第一次的检查脚本少传了一个参数而输出 false，已用正确写法单独复核（workflow-top.json） | A5 | Verifier 独立核对，不依赖 Builder 的测试与装配脚本 |
| release workflow step (sparse checkout simulation) | passed | 在只含 CHANGELOG.md 与 scripts/release-notes.mjs（取自 HEAD）的目录里执行 publish-release 的步骤脚本：v4.0.62-1 退出码 0，生成正文与脚本直接输出逐字节相同：True；v4.0.62-9 退出码 0 并回退模板 | A5 | 本轮在候选上重新执行 |
| tests/config/releaseNotes.test.ts | passed | 在候选 8837a2b1d 上运行：14 passed (14) | A6 | 本轮在候选上重新执行 |
| mutation verification | passed | 在候选 8837a2b1d 上运行：10 / 10 变异被测试拦下（删除非当前段落、删除当前段落、挪动位置、重复段落、改小节名、旧英文写法、workflow 退回 body:、删除检出步骤、改模板文字、版本号无段落），每次变异后文件均已还原 | A6 | 本轮在候选上重新执行 |
| pnpm typecheck | passed | exit 0 | A6 | 本轮在候选上重新执行 |
| pnpm format:check | passed | exit 0 | A6 | 本轮在候选上重新执行 |
| pnpm knip | passed | exit 0（knip.json 的 ignore 列表含 scripts/*.d.mts） | A6, A8 | 本轮在候选上重新执行 |
| vitest tests/config (batched) | passed | 52 个文件 / 892892 + 162162 + 401401 + 8989 条，4 批（14/14/14/10）串行、每批 --maxWorkers=2，各批退出码 0,0,0,0；分批执行，不是一次整跑 pnpm test:unit | A6 | 本轮在候选上重新执行 |
| backfill script (dry-run) | passed | docs/comet/changes/fork-release-notes/backfill-releases.py 默认 dry-run：54 个 Release 全部渲染并通过结构校验，54 个待改写、0 个已是最新；Release 数量与 --expect 不符时在渲染前中止；GitHub 未被修改（dry-run only） | A7 | 本轮在候选上重新执行 |
| no GitHub Release was modified during Build or Verify | passed | 每次 dry-run 前后读取 GitHub Release，正文与会话早期的快照逐字相同；dry-run 输出 dry-run only: GitHub was not modified | A7 | Verifier 独立核对，不依赖 Builder 的测试与装配脚本 |
| live release bodies vs template | passed | 50 个现存 Release 正文与 `--template` 输出逐字一致；最早的 v3.20.0-1 … v3.20.3-1 四个只差换行符（GitHub 上为 CRLF）；54 个均非草稿、非预发布、各 4 个附件 | A4 | Build 前后的快照一致 |
| git diff --check | passed | git diff --check 6b66a9d8f..HEAD：exit 0 | A8 | 本轮在候选上重新执行 |
| maintenance rules in HOW_TO_REBASE_UPSTREAM.md | passed | §5 新增发版公告、Release 正文由 CI 读取、公告守卫、同步时 CHANGELOG 冲突处理四条约定；§4 白名单表的 CHANGELOG 行改为新规则 | A8 | Verifier 独立核对，不依赖 Builder 的测试与装配脚本 |
| scope of the candidate diff | passed | git diff --name-only 6b66a9d8f..HEAD = CHANGELOG.md、.github/workflows/release.yml、scripts/release-notes.d.mts、scripts/release-notes.mjs、tests/config/releaseNotes.test.ts、docs/HOW_TO_REBASE_UPSTREAM.md、knip.json；全部在修订后的 A8 文件清单内，src/ 与 src-tauri/ 零改动 | A8 | 按修订后的 A8 文本核对 |

- independent CHANGELOG verification · new
- section content against git history · new
- provenance · reused · Builder #4
- release-notes.mjs extraction and template · rerun · Builder #5
- template against the previous workflow body · new
- release workflow invariants · new
- release workflow step (sparse checkout simulation) · rerun · Builder #6
- tests/config/releaseNotes.test.ts · rerun · Builder #7
- mutation verification · rerun · Builder #8
- pnpm typecheck · rerun · Builder #9
- pnpm format:check · rerun · Builder #10
- pnpm knip · rerun · Builder #11
- vitest tests/config (batched) · rerun · Builder #12
- backfill script (dry-run) · rerun · Builder #13
- no GitHub Release was modified during Build or Verify · new
- live release bodies vs template · reused · Builder #14
- git diff --check · rerun · Builder #15
- maintenance rules in HOW_TO_REBASE_UPSTREAM.md · new
- scope of the candidate diff · rerun · Builder #16

### Builder 报告的证据

以下为 Builder 报告，不等同于 Runtime 检查凭据或独立验收结果。

- CHANGELOG fork sections cover all 54 releases: passed — 独立脚本对 git show HEAD:CHANGELOG.md 与 GitHub 实时数据核对：54 个 Release 各有且仅有一个段落、无多余 fork 段落、段落日期等于 published_at 的东八区日期、全文降序、每个 fork 段落紧贴其上游基线段落之上
- upstream sections unchanged: passed — 相对基线提交 6b66a9d8f：段落 128 → 165；上游段落 108 → 108 且逐段逐字相同、顺序与文件头不变；3 个段落（4.0.60、4.0.55、4.0.54）仅补回段间空行
- section structure and language: passed — 54 个 fork 段落均为中文，依次含 `### 上游更新` 与 `### Fork 改动`；旧英文写法 21 处 → 0；3.9.0-1/2/3 内容与位置不变
- section content against git history and upstream sections: passed — 用 git 祖先关系重算每个 Release 的上游基线与新纳入版本，54 个全部与段落一致（首个 1、无新增 9、有新增 44）；44 个版本下每个上游版本 1–3 条要点且每条至少有一个代码片段或专有名词出现在上游段落里（0 条不符）；38 条 Fork 改动分布在 22 个 Release，逐条对照 provenance.tsv 复核
- provenance: passed — docs/comet/changes/fork-release-notes/provenance.tsv 54 行 × 10 列：发布日期、上游基线、新纳入上游版本及其 CHANGELOG 段落、已归档 Comet change、新出现的 fork 提交（tag 当时的 SHA）、核对后不写入公告的提交及原因
- release-notes.mjs extraction and template: passed — 54 个 tag 均输出完整正文；缺失段落退出码 1（stdout 为空、stderr 写明 tag）；非 fork tag 退出码 2（stdout 为空）；`--template` 与基线 release.yml 的旧 body 模板代入 tag 后 cmp 逐字节一致：MISSING
- release workflow step (sparse checkout simulation): passed — 在只含 CHANGELOG.md 与 scripts/release-notes.mjs（取自 HEAD）的目录里执行 publish-release 的步骤脚本：v4.0.62-1 退出码 0，生成正文与脚本直接输出逐字节相同：MISSING；v4.0.62-9 退出码 0 并回退模板
- tests/config/releaseNotes.test.ts: passed — 在候选 8837a2b1d 上运行：14 passed (14)
- mutation verification: passed — 在候选 8837a2b1d 上运行：10 / 10 变异被测试拦下（删除非当前段落、删除当前段落、挪动位置、重复段落、改小节名、旧英文写法、workflow 退回 body:、删除检出步骤、改模板文字、版本号无段落），每次变异后文件均已还原
- pnpm typecheck: passed — exit 0
- pnpm format:check: passed — exit 0
- pnpm knip: passed — exit 0（knip.json 的 ignore 列表含 scripts/*.d.mts）
- vitest tests/config (batched): passed — 52 个文件 / 892892 + 162162 + 401401 + 8989 条，4 批（14/14/14/10）串行、每批 --maxWorkers=2，各批退出码 0,0,0,0；分批执行，不是一次整跑 pnpm test:unit
- backfill script (dry-run): passed — docs/comet/changes/fork-release-notes/backfill-releases.py 默认 dry-run：54 个 Release 全部渲染并通过结构校验，54 个待改写、0 个已是最新；Release 数量与 --expect 不符时在渲染前中止；GitHub 未被修改（dry-run only）
- live release bodies vs template: passed — 50 个现存 Release 正文与 `--template` 输出逐字一致；最早的 v3.20.0-1 … v3.20.3-1 四个只差换行符（GitHub 上为 CRLF）；54 个均非草稿、非预发布、各 4 个附件
- git diff --check: passed — git diff --check 6b66a9d8f..HEAD：exit 0
- scope of the candidate diff: passed — git diff --name-only 6b66a9d8f..HEAD = CHANGELOG.md、.github/workflows/release.yml、scripts/release-notes.d.mts、scripts/release-notes.mjs、tests/config/releaseNotes.test.ts、docs/HOW_TO_REBASE_UPSTREAM.md、knip.json；全部在修订后的 A8 文件清单内，src/ 与 src-tauri/ 零改动
- full pnpm test:unit: not-run — 按用户约束不做一次整跑；只跑了 tests/config 分批与新测试，未触及 src/ 与 Rust 代码
- cargo fmt / check / clippy / test: not-run — 本 change 不含 Rust 改动
- real Release CI run: not-run — publish-release 的真实运行要等下一次推送 fork tag；本地已用同一脚本在稀疏检出模拟中验证
- 已知限制: tests/config 之外的前端测试与全部 cargo 检查未运行（分批约束 + 无相关代码改动）。
- 已知限制: GitHub 上 54 个 Release 的正文尚未改写：留到验收通过后的交付步骤。
- 已知限制: 最早的 4 个 Release 现存正文是 CRLF 换行，补写后的正文统一为 LF。

## 阻塞项

_无。_

## 风险与跳过的工作

- publish-release 的真实 CI 运行要等下一次推送 fork tag 才会发生；命中与回退两条路径只在本地用同一脚本验证过。
- backfill-releases.py 的 --apply 路径按规格未执行（留到交付步骤）；执行后会逐个回读比对正文、名称、附件与预发布标记。
- 最早的 4 个 Release（v3.20.0-1 … v3.20.3-1）现存正文是 CRLF 换行，补写后统一为 LF。

## 之前的迭代

| 目标周期 | 迭代 | 尝试 | 结果 | 未解决项 | 摘要 | 完成时间 |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 1 | 1 | fail | A8 | 候选 8837a2b1d：A1–A7 通过，A8 不通过。CHANGELOG 的 54 个 fork 段落、提取脚本、Release workflow、守卫测试与维护文档都经独立核对成立；唯一问题是 diff 里多了一个 knip.json。 | 2026-12-26T09:47:08.326Z |
| 1 | 2 | 1 | fail | A8 | 候选 8837a2b1d 未变：A1–A7 通过，A8 按现行文本不通过（knip.json 的 1 行不在原文件清单内）。不越界的替代方案已验证行不通：去掉 knip.json 的忽略项后 knip 把类型声明文件报成未使用文件；在测试里显式导入声明文件则报其导出未被使用。用户已在 2026-12-26 的单选卡中选择「允许改 knip.json」，下一步用 --revise-requirements 修订 A8 的文件清单，再重新验收。 | 2026-12-26T09:59:18.975Z |
| 1 | 3 | 0 | recovery | — | 用户决定（2026-12-26，单选卡「A8 修订」→ 允许改 knip.json）：调整需求并重新确认 Shape。唯一变化是 A8 的文件清单加入 knip.json：knip 不把 scripts/release-notes.d.mts 与同名 .mjs 配对，pnpm knip 要通过只能在 knip.json 的 ignore 列表加 scripts/*.d.mts 一项（1 行）。其余目标、范围、决定、验收项与非目标不变；候选提交 8837a2b1d 已包含该改动，无需重做实现。 | 2026-12-26T10:00:10.242Z |
| 2 | 1 | 1 | pass | — | 候选 8837a2b1d 按修订后的 Shape 验收：A1–A8 全部通过。实现相对上次确认没有变化，唯一差异是 knip.json 的 1 行已进入 A8 的文件清单。未运行的检查与 Build 报告一致：整跑 pnpm test:unit（按用户约束只分批跑了 tests/config）、cargo 检查（无 Rust 改动）、真实的 Release CI 运行（要等下一次推送 fork tag）；没有任何验收项要求它们。Builder 报告里「release-notes.mjs extraction and template」一条 note 末尾的「MISSING」是报告生成脚本的解析笔误，实际结果为逐字节一致（见本结果同名检查与「template against the previous workflow body」）。 | 2026-12-26T10:08:01.005Z |



## 结论

候选 8837a2b1d 按修订后的 Shape 验收：A1–A8 全部通过。实现相对上次确认没有变化，唯一差异是 knip.json 的 1 行已进入 A8 的文件清单。未运行的检查与 Build 报告一致：整跑 pnpm test:unit（按用户约束只分批跑了 tests/config）、cargo 检查（无 Rust 改动）、真实的 Release CI 运行（要等下一次推送 fork tag）；没有任何验收项要求它们。Builder 报告里「release-notes.mjs extraction and template」一条 note 末尾的「MISSING」是报告生成脚本的解析笔误，实际结果为逐字节一致（见本结果同名检查与「template against the previous workflow body」）。
