# 完整目标规格：release-notes

本规格描述本 change 归档后的 release-notes 能力状态：fork 的每个已发布版本在 `CHANGELOG.md` 中有一个中文公告段落，GitHub Release 正文由 Release CI 从该段落自动生成；历史 54 个 Release 的正文已按同一来源补全。

## Requirement: 公告的唯一来源

`CHANGELOG.md` 是 fork 版本公告的唯一事实来源。每个已发布的 fork 版本 `X.Y.Z-N` 有且仅有一个 `## [X.Y.Z-N] - YYYY-MM-DD` 段落，日期为该 Release 在 GitHub 上的发布日期（东八区）。fork 段落紧跟在它所基于的上游版本段落之上，同一上游版本的多个 fork 版本按 `-N` 从大到小排列；全文所有 `## [版本]` 标题按语义化版本严格降序（`X.Y.Z-N` 大于 `X.Y.Z`、小于下一个上游版本）。上游自己写的段落保持英文原样，数量与内容不因本能力改变。没有发布 Release 的本地 tag 不单独成段，其内容计入下一个实际发布的版本；`3.9.0-1/2/3` 三个早于本仓库发版历史的段落保留不动。

#### Scenario: 当前版本必须有公告

- 当 `package.json` 的 `version` 为 `X.Y.Z-N` 时
- 且 `CHANGELOG.md` 中没有 `## [X.Y.Z-N]` 段落
- 则配置测试 `tests/config/releaseNotes.test.ts` 失败，指出缺失的版本

#### Scenario: 段落重复或乱序

- 当同一版本号出现两个段落，或任一相邻 `## [版本]` 标题不满足降序
- 则配置测试失败，指出重复或乱序的位置

## Requirement: 段落内容

每个 fork 段落为中文，依次包含 `### 上游更新` 与 `### Fork 改动` 两个小节，不再使用「Upstream Sync / Fork preservation」英文写法。

「上游更新」列出相对上一个 fork Release 新纳入的上游版本，每个上游版本给 1–3 条中文要点，要点取自上游 `CHANGELOG.md` 对应版本段落。首个 Release 写明「Fork 首个 Release，基于上游 v3.20.0」，不列上游要点；没有新纳入上游版本时写明「无新增上游更新（仍基于上游 `vX.Y.Z`）」。

「Fork 改动」只列用户可见的 fork 新增、行为变化与修复，每条一句话；每条对应一个已归档的 Comet change 或一组功能/修复提交。CI、构建、文档、测试和同步内部维护类提交不写。纯同步的 Release 写「仅同步上游，fork 既有功能全部保留」。

#### Scenario: 只做上游同步的版本

- 当某个 Release 相对上一个 Release 只有上游同步
- 则「上游更新」列出新纳入的上游版本及要点，「Fork 改动」为「仅同步上游，fork 既有功能全部保留」

#### Scenario: 只含 fork 改动的版本

- 当某个 Release 与上一个 Release 基于同一上游版本
- 则「上游更新」为「无新增上游更新（仍基于上游 `vX.Y.Z`）」，「Fork 改动」列出该版本的 fork 新增或修复

#### Scenario: 每条内容可追溯

- 当验收核对任一 Release 段落
- 则溯源表 `provenance.tsv` 中该 Release 的一行给出上游版本区间、对应的 fork 提交与已归档的 Comet change，「上游更新」要点对应上游 `CHANGELOG.md` 的版本段落

## Requirement: Release 正文生成

`scripts/release-notes.mjs <tag> [--changelog <path>]` 从 `CHANGELOG.md` 提取 `<tag>` 的 fork 段落，向 stdout 输出 Release 正文：只有该段落的正文（不含段落标题），不带版本标题、官网提示、简介、下载列表与未签名说明——Release 标题由 GitHub 显示，安装包由 GitHub 列在正文下方（2026-12-26 用户决定去掉这几段）。找不到段落时向 stderr 说明并以非零状态退出。`node scripts/release-notes.mjs --fallback` 输出一句占位提示，不含版本号。脚本只依赖 Node 内置模块，无需安装依赖；导出提取与渲染函数并附带类型声明供测试使用，类型声明文件登记在 `knip.json` 的 `ignore` 列表里，`pnpm knip` 不因它失败。

#### Scenario: 命中段落

- 当 `CHANGELOG.md` 含该 tag 的段落
- 则输出的正文与该段落标题下的正文完全相同，只在末尾补一个换行

#### Scenario: 段落缺失

- 当 `CHANGELOG.md` 不含该 tag 的段落
- 则 stdout 无正文，退出状态非零

#### Scenario: 占位回退

- 当以 `--fallback` 运行
- 则输出一句占位提示（公告尚未录入，指向 `CHANGELOG.md`），不含任何版本号

## Requirement: Release CI 自动读取

`.github/workflows/release.yml` 的 `publish-release` 任务在上传 Release 前检出仓库（至少包含 `CHANGELOG.md` 与 `scripts/release-notes.mjs`），运行 `node scripts/release-notes.mjs <tag>` 把正文写入文件，并以 `body_path` 发布。脚本失败时输出 `::warning::`，改用 `--fallback` 的输出，发版不中断。Release 名称、资产上传、`prerelease: false`、任务触发条件与其余任务保持不变。

#### Scenario: 正常发版

- 当推送的 tag 在 `CHANGELOG.md` 中有段落
- 则发布的 Release 正文为该段落生成的正文

#### Scenario: 漏写段落时发版不中断

- 当推送的 tag 在 `CHANGELOG.md` 中没有段落
- 则工作流输出 warning，Release 正文为一句占位提示，资产照常上传

## Requirement: 历史公告补全与一致性

GitHub `tunecc/cc-switch` 上全部 54 个 Release（`v3.20.0-1` 至 `v4.0.62-1`）的正文与 `CHANGELOG.md` 对应段落渲染出的正文逐字一致（2026-12-26 先补全公告，同日再去掉每个正文里的版本标题、官网提示、简介、下载列表与未签名说明，现在正文只有公告段落）。补写只改正文字段：Release 名称、tag、附件、预发布标记与补写前相同。补写在验收通过后的交付步骤执行，先为全部 Release 生成预期正文并做结构校验，再逐个改写。

#### Scenario: 补写后核对

- 当 54 个 Release 的正文改写完成
- 则重新读取的每个正文与本地渲染结果逐字一致，名称、附件数量、预发布标记与改写前的记录相同

## Requirement: 维护约定

`docs/HOW_TO_REBASE_UPSTREAM.md` 的「文档维护约定」写明：每次 fork 发版（包括上游同步的收尾提交）必须在 `CHANGELOG.md` 添加该版本的 fork 段落；Release 正文由 CI 自动读取；上游同步时 `CHANGELOG.md` 顶部与 fork 段落附近出现冲突的处理方式。

#### Scenario: 同步收尾时补公告

- 当一轮上游同步的收尾提交确定 fork 版本为 `X.Y.Z-N`
- 则同一提交在 `CHANGELOG.md` 添加 `## [X.Y.Z-N]` 段落，配置测试通过后才能交付

## Requirement: 交付边界

Build 与 Verify 只形成候选和验收结论：不推送、不改写 GitHub Release，补写只做本地 dry-run。快进并推送 `main`、清理 worktree 与分支需要本 change 自己的交付授权。改写 54 个 Release 正文已由用户明确授权，在验收通过后的交付步骤执行，执行后立即核对并汇报。
