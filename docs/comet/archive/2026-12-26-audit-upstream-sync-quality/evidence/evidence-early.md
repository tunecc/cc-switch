# 上游同步验证报告可信度审计（早期 25 轮）

- 审计对象：`docs/comet/archive/` 下 25 个上游同步轮次的 `brief.md` + `verification.md`（目录见第 1 节）。
- 工作树：`/Users/tune/Downloads/ccs/cc-switch/.worktrees/audit-upstream-sync-quality`（下文路径均相对该工作树；`A/` = `docs/comet/archive/`）。HEAD = `19326c3ab`，与 `upstream/main` 的 merge-base = `v4.0.62` = `bca0bb639`，`v4.0.62..HEAD` 共 287 个 fork 提交。
- 方法：只读。通读 25 份 `verification.md`，部分 `brief.md` / `spec.md`；用 `git rev-list / merge-base / grep / diff / show / log -S` 独立复算报告中的数字，并对“已知限制”逐项看 HEAD 现状。未运行任何测试、构建、安装，未改任何仓库文件。
- 下文 `:N` 均指该轮 `verification.md` 的行号，另注明者除外。
- 口径说明：每轮都是 `git rebase <新上游 tag>` 后 `--force-with-lease` 改写历史，fork tag（`vX.Y.Z-N`）指向的是旧历史。因此“在 tag 上复算”得到的是当时交付的历史，不等于今天历史里被再次重放后的对应提交。

## 0. 五行结论

1. 报告里的**结构数字是可信的**：24 组上游提交数、25 个 fork tag 的提交数、merge-base、版本串（除 `v4.0.24-2`）、tag 树零冲突标记，全部复算一致。
2. **独立性不均匀且不单调**：Verifier 自己重跑构建与测试检查的只有 6 轮（v406、v408、v412、v416、v420、v425），其中含 `format:check` 与 `build:renderer` 的只有后 4 轮；10 轮是读绑定候选的 Runtime 日志，5 轮直接“复用 / 沿用”，2 轮（0918、v415）连 Runtime 记录都没有；0918 的验收表把 Builder 自述写成了“Runtime 执行”。
3. **“验收通过”两次不等于“可发布”**：v4.0.1 当晚 CI/Release 全红，v4.0.24 交付后 rustfmt 红 + Release runner 失败并重打 tag。CI 等价门禁（`format:check`、`build:renderer`、`cargo fmt --check`、frozen-lockfile）在 0909–v409 共 13 轮里从未出现，之后又在 v422 / v424 / v425 回落。
4. **最严重的漏检是 v4.0.2 的 schema 合并**：验收表扬了 v18→v19 的合并，实际升级库启动即坏，由用户发现而不是任何检查；v4.0.18 同类问题再现。
5. **历史冲突标记是贯穿性盲区**：当前历史 287 个 fork 提交里 146 个的 tree 带未清理标记（含 Rust 源码）。前 6 轮零提及，v410 记为“69 个提交…不影响交付”，25 轮内没有一轮清理，HOW_TO 直到 v4.0.26 轮才把它写成“新发现”。

## 1. 逐轮结论表

说明：“复算”列中 ✓ 表示我的独立复算与报告一致；“重叠文件”指上游区间改动文件与 fork 侧改动文件的交集（以旧 fork tag 近似同步前 tip，tag 指向旧历史，属近似）。所有 25 个 fork tag 的 merge-base 都等于对应上游 tag 提交，tag 树内 `src/ src-tauri/ tests/` 冲突标记均为 0，不再逐行重复。

| 目录 | 上游区间 | 独立性 | 实际重算了哪些数字、是否一致 | 已知限制及下文 | 一句话结论 |
|---|---|---|---|---|---|
| 2026-09-09-sync-upstream | 3217f725..v3.20.2（54） | 差：结构项自算，构建/测试项 A5–A8“按验收约定采信该结果”（:25-28）；A8 失败后把标准改成 `cargo test -- --skip …proxy_takeover_is_active`（:28, :44, :63-64） | 上游 54 = 54 ✓；fork tag v3.20.2-1 = 99 ✓；merge-base ✓ | HOW_TO §3.2 第 93 行 ours/theirs 方向写反（:52）→ 0918、0923 两轮未跟进，v4.0.1 轮才修（`b1a7f9ffc`）；被 skip 的用例在 HEAD 已不存在；冲突标记：零提及 | 一般：数字可信，但关键检查靠采信，标准在失败后被放宽 |
| 2026-09-18-sync-upstream-3203 | v3.20.2..06082e18（upstream/main = v3.20.3+9，33） | 差：:35 写明“没有记录 Runtime 检查”，A6–A9 证据栏却写“Runtime 执行 … exit 0”（:26-29）；证据段自认“Builder 报告，不等同于 Runtime 检查凭据”（:37-48）；12 次验收尝试后以“前序验收记录为 passed”收尾（:15, :67） | 上游 33 = 33 ✓；fork tag v3.20.3-1 = 112（102 + 9 个上游 tag 后提交 + 1）✓ | 端口 15721 skip 沿用（:29, :48）；HOW_TO §3.2 未跟进；冲突标记：零提及 | 差：证据来源标注失真，验收表本身无法区分自跑与转述 |
| 2026-09-23-sync-upstream-latest | 06082e18..8e478b2b（upstream/main = v3.20.4+1，40） | 差：A2/A3/A6“沿用此前独立核实，本轮无代码变化”（:22, :23, :26）；A7–A10“采信 Runtime”（:27-30）；A5 两次失败后收窄成“vitest.config.ts 含 testTimeout: 30000”（:24, :58-59） | 上游 40 = 40 ✓；fork tag v3.20.4-1 = 109 ✓；版本 3.20.4-1 ✓ | vitest `testTimeout` 5s→30000 随同步进库（brief.md:45），HEAD `vitest.config.ts:24` 仍为 30000；冲突标记：零提及 | 差：40 个上游提交的 rebase 被记成“本轮无代码变化” |
| 2026-10-05-sync-upstream-v401 | 8e478b2b..4804b723（v4.0.1，220） | 差：A8–A11“复用 Runtime 检查记录 … 未重跑”（:28-31）；候选冻结后又删死代码（:55, :71-73）；brief + verification 中 `format:check`、`build:renderer` 各 0 次提及 | 上游 220 = 220 ✓；fork tag v4.0.1-1 = 111（108 + 归档 + 2 个验收后的 CI 修复）✓；重叠文件复算 77，报告“约 89”；版本 4.0.1-1 ✓ | 验收通过当晚 CI/Release 红，由 `a003fbb8d`（锁文件、cargo fmt、prettier 6 个文件）和 `b82bbed62`（`tailwindcss-animate` 丢失致 `build:renderer` 失败）修复后才发 tag；“兜底模型直达区在 Stack 布局不渲染”（:54）HEAD 仍在；冲突标记：零提及 | 差：pass ≠ 可发布，CI 等价门禁整体缺位 |
| 2026-10-06-sync-upstream-v402 | v4.0.1..v4.0.2（17） | 一般：Verifier 读 Runtime 日志（:28-31），非自跑 | 上游 17 = 17 ✓；fork tag v4.0.2-1 = 114 ✓；重叠文件 23 = 23 ✓；版本 ✓ | schema v18→v19 合并受表扬（:23），实际升级库报 `no such column: enabled_mcode`，由用户发现，在 fix-mcp 轮修复；AboutSection 先整取 fork 侧再补（:52）；devpanel 键只有 en/zh（:61）→ HEAD 已有 en/zh/ja/zh-TW，tr 仍无；冲突标记：零提及 | 一般：数字准确，但漏掉了当轮最严重的回归 |
| 2026-10-07-fix-mcp-enabled-mcode-sync | 无上游变化（修复轮） | 一般：A3–A6 为 Runtime 回执（:23-26）；Verifier 读了测试代码（:21-22, :30-34）；未跑 GUI | 不适用（未单独复算；fork tag v4.0.3-2 = 122，merge-base = v4.0.3 ✓） | v20+skills 组合未测（:64）；根因回指 v4.0.2 轮的冲突解法（brief.md:5-9）；冲突标记：零提及 | 一般：回执式验收，修复方向正确但没有升级路径测试 |
| 2026-10-07-sync-upstream-v403 | v4.0.2..v4.0.3（31） | 好：Runtime 检查带日志/时间线绑定，Verifier 读日志、未重跑（:28-31）；抓到 Builder 夸大的“四语言 devpanel 键段”（:61） | 上游 31 = 31 ✓；fork tag v4.0.3-1 = 117 ✓；重叠文件复算 30，报告 31；版本 ✓ | 只有最终树的标记扫描（:23）；历史标记未提 | 好：首次出现可追溯的执行凭据，并纠正了 Builder |
| 2026-10-08-sync-upstream-v404 | d35726e2..v4.0.4（6） | 一般：A8–A11“复用 … 直接复用未重跑”（:28-31）；有双向 delta diff（:23） | 上游 6 = 6 ✓；fork tag v4.0.4-1 = 123 ✓；重叠文件复算 15，报告 14；Builder 计数 121 对 Verifier 122（:46 对 :21） | push / tag / `origin == main` 从验收里移出（:52, :64）；stream_check 前端死链（:67）→ HEAD 只剩未接线的 `src-tauri/src/services/stream_check.rs`；冲突标记：仅最终树 | 一般：保真算法有进步，但交付边界同时被放宽 |
| 2026-10-09-sync-upstream-v405 | v4.0.4..v4.0.5（20） | 好：Runtime 回执（未重跑）+ `lsof` 复核端口占用（:31）；patch-id 与重叠文件复算（:22, :32） | 上游 20 = 20 ✓；fork tag v4.0.5-1 = 126 ✓；重叠文件 25 = 25 ✓ | SessionManagerPage 时间窗 flaky 用例（:49, :52）；冲突标记：仅最终树 | 好 |
| 2026-10-10-sync-upstream-v406 | v4.0.5..v4.0.6（24） | 好：Verifier 重跑 4 项（:28-31） | 上游 24 = 24 ✓；fork tag v4.0.6-1 = 130 ✓；重叠文件 28 = 28 ✓ | 点名历史标记提交 `4b437070` 与截断提交 `9ee6f1f7`（:54-55），只登记未清理 | 好：首次如实披露历史标记 |
| 2026-10-10-sync-upstream-v407 | v4.0.6..v4.0.7（22） | 一般：A8–A11 为 Runtime 检查 + 读日志正文，Verifier 未重跑（:28-31）；重叠文件独立复算（:32） | 上游 22 = 22 ✓；fork tag v4.0.7-1 = 133 ✓；重叠文件 24 = 24 ✓ | 无视觉验收（:61, :71）；冲突标记：仅最终树 | 一般：证据可追溯，但没有自跑，也没有额外抓取 |
| 2026-10-11-sync-upstream-v408 | v4.0.7..v4.0.8（10） | 好：4 项全部独立执行（:28-31） | 上游 10 = 10 ✓；fork tag v4.0.8-1 = 135 ✓；重叠文件 12 = 12 ✓ | 验收时版本号尚未提交（:15, :83）；Runtime c3 的 argv 缺陷（:77-82）；点名 `83a9d90d` 带标记（:60） | 好 |
| 2026-10-12-sync-upstream-v409 | v4.0.8..v4.0.9（35） | 好：首轮 FAIL（A12 数字，:73）后返工再审；A8–A11 为绑定候选的 Runtime 记录 + 读日志，未重跑（:28-31） | 上游 35 = 35 ✓；fork tag v4.0.9-1 = 138 ✓；重叠文件 33 = 33 ✓ | 返工删掉 9 行重复 `{{count}}` 和重复的表格行（:32, :47-49），是真实同步缺陷被抓到；中间提交 `77458dd9` 的 en.json 带标记（:53） | 好：验收真正起了作用的正面样本 |
| 2026-10-13-sync-upstream-v410 | v4.0.9..v4.0.10（34） | 一般：A8–A13“采信 … Runtime passed 记录并逐条抽查日志正文”（:15, :28-33）；首次出现 `format:check`、`build:renderer` | 上游 34 = 34 ✓；fork tag v4.0.10-1 = 142 ✓；重叠文件 31 = 31 ✓ | “69 个提交的 tree 带冲突标记 … 不影响交付”（:58, :70）；没有进入 HOW_TO；本轮之后仍无人清理 | 一般：数字最扎实，但把已知结构问题定性成无害 |
| 2026-10-15-sync-upstream-v412 | v4.0.10..v4.0.12（67） | 好：Verifier 重跑 6 项（:28-33） | 上游 67 = 67 ✓；fork tag v4.0.12-1 = 150 ✓；重叠文件复算 33，报告 34 | 停车日志无法从 git 对象复原（:76）；A17 无覆盖因为 `IS_FORK_BUILD` 固定为 false（:77）→ HEAD 仍在；tr.json 无 fork 键（:62）→ HEAD 仍是；冲突标记：零提及 | 好：但对标记问题比 v410 退步（不再提） |
| 2026-10-18-sync-upstream-v415 | v4.0.12..v4.0.15（98） | 差：:39“没有记录 Runtime 检查”；build/test 未明确重跑，cargo test 写“约 4040”（:28-33）；patch-id 只抽样（:22） | 上游 98 = 98 ✓；fork tag v4.0.15-1 = 156 ✓；重叠文件复算 47，报告自相矛盾 49（:23）对 48（:34） | portable zip URL 仍指上游（:55, :66）→ HEAD 已修；fork CI 未在本地跑（:56）；冲突标记：仅最终树（:53） | 差：证据最弱的一轮，数字靠“约” |
| 2026-10-20-sync-upstream-v416 | v4.0.15..v4.0.16（42） | 好：Verifier 重跑 6 项（:28-33）；A22–A24 专查“静默失效点”（:42-44） | 上游 42 = 42 ✓；fork tag v4.0.16-1 = 166 ✓；重叠文件 35 = 35 ✓ | 托盘修复第三次才成（:15, :97）；两次平台 HTTP 400 执行错误（:93, :95）；GUI 点击未验证（:69, :81） | 好 |
| 2026-10-21-sync-upstream-v417 | v4.0.16..v4.0.17（18） | 一般：“reused Runtime C1–C6”，自跑 typecheck / format:check / 定向 vitest 62 / cargo 三组（:15, :84, :93） | 上游 18 = 18 ✓；fork tag v4.0.17-1 = 170 ✓；重叠文件 12 = 12 ✓ | Q1/Q2 主动不采纳上游方案（:34, :41）；冲突标记：只扫 HEAD（:68） | 一般：全量测试未自跑 |
| 2026-10-22-sync-upstream-v418 | v4.0.17..v4.0.18（39） | 一般：A8–A13 全部是“Runtime check C1–C6”，未重跑（:28-33） | 上游 39 = 39 ✓；fork tag v4.0.18-1 = 178 ✓；重叠文件 45 = 45 ✓；SCHEMA_VERSION 22 ✓（:24） | AGY 未做运行时验证（:76）；第二次 schema 版本撞号（fork 21 对上游 21）→ 追加修复迁移；冲突标记：只扫 HEAD（:43, :68） | 一般 |
| 2026-10-24-sync-upstream-v419 | v4.0.18..v4.0.19（47） | 一般：A8–A13“Runtime check … exit 0”，未重跑（:28-33） | 上游 47 = 47 ✓；fork tag v4.0.19-1 = 182 ✓；重叠文件 47 = 47 ✓；schema 23 ✓ | 无新增已知限制；冲突标记：只扫 HEAD（:23, :44） | 一般 |
| 2026-10-25-sync-upstream-v420 | v4.0.19..v4.0.20（39） | 好：Verifier 自跑全部检查（:15, :28-33） | 上游 39 = 39 ✓；fork tag v4.0.20-1 = 180 ✓；重叠文件 51 = 51 ✓；5 个空提交 ✓（:22） | spec 停车表哈希笔误（:90）；Q1/Q2 在同步轮内新增 fork 行为（:25, :38-39）；冲突标记：只扫最终态（:44, :57） | 好：但范围有夹带 |
| 2026-10-29-sync-upstream-v421 | v4.0.20..v4.0.21（54） | 一般：A11–A15 复用 Runtime V1–V6“未重跑”（:31-35, :90） | 上游 54 = 54 ✓；fork tag v4.0.21-1 = 183 ✓；重叠文件 31 = 31 ✓ | 4 处记录不一致（:86-89）；冲突标记：只扫最终态（:52） | 一般 |
| 2026-10-31-sync-upstream-v422 | v4.0.21..v4.0.22（58） | 一般：Runtime 只有 3 项（typecheck / test:unit / cargo test，:42-44），Verifier 未重跑；没有 format:check、build:renderer、cargo check | 上游 58 = 58 ✓；fork tag v4.0.22-1 = 187 ✓；重叠文件 45 = 45 ✓ | 首轮 A6 FAIL 后把 A6 和 spec 改成“不适用”（:76-77）；flaky keep-alive 用例重跑通过（:64）；冲突标记：只扫 HEAD（:33） | 一般：门禁回落 + 标准被改写 |
| 2026-11-02-sync-upstream-v424 | v4.0.22..v4.0.24（45） | 差：复用 Runtime 的 test:unit 287/3695 与 cargo test 4612（:15, :22）；自跑 typecheck / cargo check / frozen-lockfile / 定向套件（:15, :28-31） | 上游 45 = 45 ✓；fork tag v4.0.24-2 = 195；**版本串 4.0.24-1 ≠ tag 名** | A10 点名的 `cargo nextest run`“本机未安装、未执行”仍记 pass（:30, :77）；无 build:renderer；交付后 CI rustfmt 红 + Release runner 失败 → `b394c282c`、`ec22ba10b`，重打 tag | 差：v4.0.1 的教训 19 轮后重现 |
| 2026-11-03-sync-upstream-v425 | v4.0.24..v4.0.25（31） | 好：Verifier 自跑 install / typecheck / test:unit 290/3749 / cargo check / cargo test 4691 / fmt（:15, :28-31）；A13 两次 fail 后才 pass（:84, :87） | 上游 31 = 31 ✓；fork tag v4.0.25-1 = 203 ✓；重叠文件 32 = 32 ✓；版本 ✓ | Runtime 计划按用户决定缩到 2 项只读（:56-57, :75）；`format:check`、`build:renderer` 各 0 次提及；stream_check 死链（:73）；冲突标记：只扫最终态（:84） | 好：独立性最强，但缺两项门禁 |

## 2. 问题清单

### EV-E-01 · high · v4.0.1：“12/12 通过”当晚发布链路全红

- evidence：
  - `A/2026-10-05-sync-upstream-v401/verification.md:28-31`（A8–A11“复用 Runtime 检查记录 … 未重跑”），`:55, :71-73`（候选冻结后又删死代码）。
  - `git -C <W> show --stat a003fbb8d` → 2026-10-05 23:54 +0800 “chore: fix CI/release failures from the v4.0.1 sync”：`pnpm-lock.yaml` 删 12 行，`cargo fmt` 改 `lib.rs` / `live.rs`，prettier 重排 `ProviderCard` / `ClaudeFormFields` / `ProviderForm` / `ProviderCardActions` / `ProviderList` / `GeneralSection`。
  - `git -C <W> show --stat b82bbed62` → 2026-10-06 08:00 “fix: restore tailwindcss-animate as a devDependency”，正文“breaking build:renderer with Cannot find module 'tailwindcss-animate'”，`package.json` +1、`pnpm-lock.yaml` +12。
  - `git -C <W> tag -l --format='%(contents)' v4.0.1-1` → “Includes CI/release fixes after the sync”。
  - `git -C <W> grep -c -F 'format:check' <tag>:docs/comet/archive/<轮>/verification.md`（及 brief.md）：0909、0918、0923、v401、v402、fix-mcp、v403–v409 共 13 轮 `format:check` 与 `build:renderer` 均为 0。
- why：验收只断言 typecheck / test:unit / cargo check / cargo test。四类失败里三类（锁文件条目丢失、devDependency 丢失、格式漂移）都是重放引入的回归，跑一次 CI 等价命令就能在“通过”之前拦住。验收时点（候选冻结）与交付时点也不一致。
- suggestion：把验收集固定成一份“CI 等价门禁”清单（`pnpm install --frozen-lockfile`、`typecheck`、`format:check`、`build:renderer`、`test:unit`、`cargo fmt --check`、`cargo check --all-targets`、`cargo test`），每轮逐项报告退出码；任一项未跑不得记 passed。

### EV-E-02 · high · 0918：Builder 自述在验收表里被写成“Runtime 执行”

- evidence：`A/2026-09-18-sync-upstream-3203/verification.md:35`（“_没有记录 Runtime 检查。_”）；`:26-29`（A6–A9 证据栏“Runtime 执行 … exit 0”）；`:37-48`（“以下为 Builder 报告，不等同于 Runtime 检查凭据”）；`:15, :67`（12 次验收尝试后以“A1-A10 已由前序验收记录为 passed”收尾）。
- why：最常被读的验收表把证据来源标错了，单看表格会当成独立执行。0923 的“沿用此前独立核实”（EV-E-18）和 v415 的“没有记录 Runtime 检查”（EV-E-16）是同一类问题的不同表现。
- suggestion：证据栏必须逐行写明执行者（Runtime / Verifier / Builder）和日志路径；没有 Runtime 记录时，要么 Verifier 重跑，要么状态记“未验证”，不能记 passed。

### EV-E-03 · high · 历史提交带冲突标记：前 6 轮零提及，v410 定性为无害，至 HEAD 未清理

- evidence：
  - `git -C <W> grep -c -E '冲突标记|<<<<<<<|>>>>>>>' A/<轮>/verification.md`：0909、0918、0923、v401、v402、fix-mcp、v412 = 0；v403–v410、v415–v425 的验收项只扫最终树（v406、v408、v409 另点名了个别带标记的历史提交），如 `A/2026-10-21-sync-upstream-v417/verification.md:68`、`A/2026-10-29-sync-upstream-v421/verification.md:52`、`A/2026-11-02-sync-upstream-v424/verification.md:51`）。
  - `A/2026-10-13-sync-upstream-v410/verification.md:58`：“重放区间内 69 个提交的 tree 带冲突标记，来自 fork 历史自身 … 因此重放中途不能编译校验；只要求最终态工作树与 HEAD 零命中”；`:70`“不影响交付”。
  - `A/2026-10-10-sync-upstream-v406/verification.md:54-55`、`A/2026-10-11-sync-upstream-v408/verification.md:60` 点名过具体标记提交。
  - 我的扫描：`for c in $(git -C <W> rev-list v4.0.62..HEAD); do git -C <W> grep -l -E '^(<<<<<<<|>>>>>>>) ' $c -- src src-tauri tests; done | cut -d: -f1 | sort -u | wc -l` → **146**（分母 287，占 50.9%）；在 tag `v4.0.25-1` 上同法得 65 / 203。
  - 按文件（含标记的提交数）：`src-tauri/src/proxy/providers/codex.rs` 137、`proxy/providers/claude.rs` 137、`database/backup.rs` 127、`database/tests.rs` 21、`UpdateContext.tsx` 6、`gemini_auth.rs` 5、`tests/components/ProviderList.test.tsx` 3、`forkOfficialAllowlist.ts` 3。连续区间 `1a4b4046f`（2026-09-05）→ `a0ad90240`（2026-11-19）。
  - 原始 tag 是干净的（`git -C <W> grep -c '<<<<<<<' 'v3.20.4-1^{}' -- src-tauri/src/proxy/providers/claude.rs` → 0），说明标记是后续轮次重放时引入的；HEAD 树 0 命中。
  - `docs/HOW_TO_REBASE_UPSTREAM.md:457` 直到 v4.0.26 轮（2026-11-08）才写“历史 blob 自带冲突标记（本轮新发现的停车类型）”。
- why：报告只查最终树，“最终态 0 命中”字面为真，但一半以上的 fork 提交是不可编译的 Rust，`git bisect` 和逐提交编译校验在整段历史上不可用；每轮重放这些提交都会再次触发停车（HOW_TO §4.12、§4.13 已记录）。v410 的结论既没有进入 HOW_TO，也没有产生清理动作，25 轮内无一轮处理。缓解因素：发布 tag 树和 HEAD 树都干净。
- suggestion：每轮对整个重放区间扫描（`git log -G'^<<<<<<< '` 或逐提交 `git grep`），在验收表里固定一行“历史健康度”并写出数字；另立一次性变更清理历史（或在 HOW_TO §3 明示接受并给出绕过办法），不要写“不影响交付”了事。

### EV-E-04 · high · v4.0.2：schema 合并通过验收，升级库启动即坏，由用户发现

- evidence：`A/2026-10-06-sync-upstream-v402/verification.md:23`（对 v18→v19 合并的正面评价）；`A/2026-10-07-fix-mcp-enabled-mcode-sync/brief.md:5-9`（根因 = v4.0.2 同步的冲突解法）；`A/2026-10-07-fix-mcp-enabled-mcode-sync/verification.md:21-34`（修复轮新增/核对的测试）。
- why：“行存在”的 grep 加上新鲜库上的绿色测试，不等于迁移正确。没有任何一轮用“上一个 fork 发布版生成的数据库”做升级测试。v4.0.18 同类再现（fork 21 对上游 21，`enabled_agy`），现在 fork 带着 v20→v25 一串幂等修复迁移。
- suggestion：每轮固定一项迁移矩阵测试：用上一 fork tag 对应 `SCHEMA_VERSION` 的库快照跑全部迁移，断言 fork 与上游两侧新列都在；spec 阶段先比较 fork 与上游的 `SCHEMA_VERSION` 是否撞号。

### EV-E-05 · medium · locale 检查是单向的：只比文件，不查“代码引用的键能否解析”

- evidence：
  - `git -C <W> grep -n -E 'batchHint|stopBatchHint' 'v4.0.25-1^{}' -- src/i18n` → 0；`git -C <W> grep -n 'connectivityCheck\.' 'v4.0.25-1^{}' -- src/App.tsx` → `App.tsx:1488, :1491, :1502, :1503` 调 `t("connectivityCheck.stopBatchHint" / "batchHint" / "stopping" / "batchTest", { defaultValue: "停止批量检测" … })`。
  - 引入者是 fork 功能提交 `99d7a0574`（2026-09-05，“fix(connectivity-test): UI 四项修复”），早于全部 25 轮，**不是同步引入的回归**。
  - 键首次出现在 `v4.0.35-1`（`a0ad90240`，2026-11-19），en / zh / ja / zh-TW 各有，tr 仍为 0；HEAD `src/App.tsx:1692-1707` 仍用这些键。
  - 正向核对：v4.0.25-1 上 `devpanel`、`connectivityTest` 两组被 fork 代码引用的键在 en.json 中缺失 0 个。
- why：各轮 locale 验收（重复键扫描、fork 键段按 key 比对、tr.json 与上游逐字节一致）验证的是“没有丢、没有重”，验证不了“fork 功能自己的键齐不齐”。结果是一个 fork 专属功能的 4 条文案在 3 个语言里缺了 17 轮，非中文界面靠硬编码中文兜底。严重度定 medium 是因为它是盲区的实证，而非同步事故。
- suggestion：加一项“代码 → 键”检查：抽取 `src/` 下全部 `t("…")` 键，断言 en / zh / ja / zh-TW 都能解析；tr 的策略单独写明。

### EV-E-06 · medium · v4.0.24：13/13 通过 → CI rustfmt 红 + Release runner 失败 → 重打 tag

- evidence：`A/2026-11-02-sync-upstream-v424/verification.md:30, :77`（A10 点名 `cargo nextest run`，“本机未安装、全程未执行”，以“等价证据”记 pass）；`git -C <W> show --stat b394c282c`（“chore(fork): rustfmt the fork v24→v25 schema test assertion”）；`git -C <W> show --stat ec22ba10b`（“fix(fork): keep Release on macos-14 runner”）；`git -C <W> show 'v4.0.24-2^{}:package.json' | /usr/bin/grep '"version"'` → 4.0.24-1（`Cargo.toml`、`tauri.conf.json` 同）；tag 说明“验收 13/13 通过 … Release macOS runner 回退 macos-14”；`docs/HOW_TO_REBASE_UPSTREAM.md:420`“fork CI 会单独跑 `cargo fmt --check`，本地必须同跑”。
- why：与 EV-E-01 同类，相隔 19 轮。点名的检查没执行却记 pass；重打的 tag 内部版本与 tag 名不一致。同类重打（`-2` tag、内部 `-1` 版本）还见于 v3.20.3-2、v3.20.4-2、v4.0.5-2、v4.0.49-2，多数是功能发布，但没有统一规则。
- suggestion：点名的检查未执行就只能记“未执行”；`cargo fmt --check` 进本地必跑清单；重打 tag 必须同步三处版本串。

### EV-E-07 · medium · HOW_TO §3.2 的 ours/theirs 写反，0909 已记为风险，后两轮未跟进

- evidence：`A/2026-09-09-sync-upstream/verification.md:52`；`git -C <W> show 'v3.20.4-1^{}:docs/HOW_TO_REBASE_UPSTREAM.md' | sed -n '91,95p'` → “# 取上游版本（rebase 中上游即 --theirs）/ `git checkout --theirs <file>`”；修复提交 `b1a7f9ffc`（2026-10-05，v4.0.1 同步）；HEAD 第 93 行已是“rebase 中上游即 --ours … `git checkout --ours`”。
- why：一条会直接导致冲突取错侧的文档错误，在 0918、0923 两次 rebase 期间一直留在文档里；这两轮的“冲突处理符合 HOW_TO §3”验收项是在文档自相矛盾的情况下 passed 的。
- suggestion：“已知限制”必须带承接轮次，下一轮验收开头逐条复核上轮限制。

### EV-E-08 · medium · 验收标准在失败后被改写

- evidence：`A/2026-09-09-sync-upstream/verification.md:28, :44, :63-64`（A8 在“blocked”后改成 `cargo test -- --skip update_current_claude_desktop_provider_syncs_profile_when_proxy_takeover_is_active`；:44 注明“用户已确认例外”；该用例在 HEAD 已不存在）；`A/2026-09-23-sync-upstream-latest/verification.md:24, :58-59`（A5 两次失败后收窄，内容变成“vitest.config.ts 含 testTimeout: 30000”）；`A/2026-10-31-sync-upstream-v422/verification.md:76-77`（A6 FAIL 后修订 A6 与 spec，把“OpenCode V2 baseURL”登记为不适用）。
- why：把 fail 改成 pass 发生在同一个 change 内，记录里看不到用户对收窄的确认（0909 的 skip 是例外，有注明）。
- suggestion：标准变更单独记“范围变更”并附用户确认；失败项保持 failed / withdrawn，不改成 passed。

### EV-E-09 · medium · 从 v4.0.4 起交付动作被移出验收

- evidence：`A/2026-10-08-sync-upstream-v404/verification.md:52, :64`（push / tag / `origin == main` 不再属于验收）。
- why：报告只覆盖本地候选。加上历史改写，验证过的树可以不等于发布的树：v401 冻结后删代码（`:55, :71-73`）、v408 验收时版本号未提交（`:15, :83`）、v424 重打 tag。没有任何后续报告能证明“推上去的历史就是验收过的那份”。
- suggestion：加一行只读的交付后检查：`git ls-remote origin main` 等于验收 HEAD、tag 对象等于 HEAD、版本串与 tag 名一致。

### EV-E-10 · medium · CI 等价门禁在 v422 / v424 / v425 回落

- evidence：对每轮 brief.md + verification.md 统计 `format:check` / `build:renderer` 出现次数：v410–v421 两项均大于 0；v422 = 0 / 0；v424 = 2 / 0；v425 = 0 / 0。`A/2026-10-31-sync-upstream-v422/verification.md:42-44`（Runtime 仅 typecheck、test:unit、cargo test，无 cargo check）；`A/2026-11-03-sync-upstream-v425/verification.md:56-57, :75`（Runtime 计划按用户决定缩到 2 项只读）。
- why：门禁集合随执行者和轮次漂移，v4.0.1 那类回归可以再发生（v4.0.24 已发生，见 EV-E-06）。
- suggestion：门禁清单写进 spec 模板；Runtime 计划缩减不得删掉门禁项。

### EV-E-11 · medium · 环境受阻被记成通过

- evidence：`A/2026-11-02-sync-upstream-v424/verification.md:30, :77`（nextest 未执行记 pass）；`A/2026-10-31-sync-upstream-v422/verification.md:64`（keep-alive 用例失败后重跑通过，未隔离原因）；端口 15721 被占用的 skip 从 0909 沿用到 v416（`A/2026-09-09-sync-upstream/verification.md:44`、`A/2026-10-18-sync-upstream-v415/verification.md:33`、`A/2026-10-20-sync-upstream-v416/verification.md:33`）。
- why：被跳过的那条用例恰好测的是“代理接管时同步 Claude Desktop 配置”，与 fork 改动面相邻；13 轮里本地从未跑过，只能靠 CI 兜底。flaky 重跑通过没有根因记录。
- suggestion：环境受阻项单列“未验证”，并给出解除办法（换端口、停应用、容器内跑）；flaky 用例记录失败输出并单独立项。

### EV-E-12 · medium · “兜底模型直达区保留”自 v4.0.1 起在 Stack 布局不渲染，却一直算作已保留

- evidence：`A/2026-10-05-sync-upstream-v401/verification.md:54`；HEAD `src/components/providers/forms/ClaudeFormFields.tsx`：`:1079` 定义 `fallbackQuickAccessSection`，`:1342` `if (variant === "stack") {`，该区块只在 `:1423` 渲染。
- why：保留判定基于“代码 / 键存在”，没有渲染测试。Stack 是否为默认布局我没有核实（见第 4 节），所以实际影响面不确定。
- suggestion：对每个 fork 专属 UI 功能，在默认布局下加一条渲染测试。

### EV-E-13 · low · 测试里 `IS_FORK_BUILD` 固定为 false，fork 预设过滤没有 vitest 覆盖

- evidence：`A/2026-10-15-sync-upstream-v412/verification.md:77`；HEAD `tests/setupTests.ts:17`（`IS_FORK_BUILD: false`）。
- suggestion：加一个把该标志置 true 的测试文件，覆盖 `forkOfficialAllowlist` / `forkPresetFilter`。

### EV-E-14 · low · locale 覆盖不齐：tr 没有 fork 键，devpanel 在 25 轮里长期只有 en / zh

- evidence：`A/2026-10-06-sync-upstream-v402/verification.md:61`；`A/2026-10-15-sync-upstream-v412/verification.md:62`；HEAD 上 tr 的 `devpanel` / `connectivityCheck` / `connectivityTest` 段均为 0；devpanel 现已在 en / zh / ja / zh-TW。
- why：tr.json 与上游逐字节一致被当成验收项，但 fork 界面在土耳其语下会落到英文或键名；策略没有写明。
- suggestion：在 HOW_TO 写明 tr 的策略（跟随上游还是补齐）。

### EV-E-15 · low · 先整取一侧、下一个提交再补

- evidence：`A/2026-10-06-sync-upstream-v402/verification.md:52`（AboutSection 在 `8217f0b3` 整取 fork 侧，`fa9db600` 补回上游 whats-new 区块）；`A/2026-10-20-sync-upstream-v416/verification.md:23`、`A/2026-10-29-sync-upstream-v421/verification.md:22`（“除 README.md 外无整文件取一侧”）。
- why：中间提交语义是错的（丢了上游区块），如果那一轮停在中间就会带着丢失交付；README 与 `release.yml` 是整文件 fork 版，属于白名单但每轮都不比对上游更新。
- suggestion：冲突在一个提交内解决完；白名单整文件每轮列出上游该文件的变更并写“不采纳”的理由。

### EV-E-16 · low · v415：无 Runtime 检查记录、patch-id 仅抽样、重叠文件数自相矛盾

- evidence：`A/2026-10-18-sync-upstream-v415/verification.md:39`（“没有记录 Runtime 检查”）；`:28-33`（build / test 未明确重跑，“约 4040”）；`:22`（patch-id 抽样）；`:23` 对 `:34`（49 对 48，我的复算是 47）。
- suggestion：只写精确数字；patch-id 全量比对或注明抽样比例。

### EV-E-17 · low · 同步轮夹带非同步改动

- evidence：`A/2026-09-23-sync-upstream-latest/brief.md:45` 与 `verification.md:24`（vitest `testTimeout` 5s→30000 成为验收项；`git -C <W> grep -n testTimeout 'v3.20.2-1^{}' -- vitest.config.ts` 为空，HEAD `vitest.config.ts:24` 为 30000）；`A/2026-10-05-sync-upstream-v401/verification.md:53`（重建历史时修正 6 个重复提交）；`A/2026-10-25-sync-upstream-v420/verification.md:25, :38-39`（Q1/Q2 的 omp 白名单与导入口径）；`A/2026-10-21-sync-upstream-v417/verification.md:41`（`trayStyleHelp` 新文案）。
- why：“只同步、不新增功能”的边界被 Q 决策逐步侵蚀；全局 30 秒超时会掩盖变慢的测试。
- suggestion：增加行为的 Q 决策拆到独立 change。

### EV-E-18 · low · 0923：40 个上游提交的 rebase，三项验收写“沿用此前独立核实，本轮无代码变化”

- evidence：`A/2026-09-23-sync-upstream-latest/verification.md:22, :23, :26`。
- why：rebase 到新基线后“文件集合一致”不等于“内容未变”，这三项实际上没有被验证。

### EV-E-19 · low · 重叠文件数口径未定义，5 轮与复算不一致

- evidence：复算对报告：v401 77 对“约 89”；v403 30 对 31；v404 15 对 14；v412 33 对 34；v415 47 对 49 / 48。其余 16 轮一致（v402、v405–v411、v416–v422、v424、v425）。复算命令形如 `comm -12 <(git diff --name-only <旧上游tag> <新上游tag> | sort) <(git diff --name-only <旧上游tag> <上一 fork tag> | sort) | wc -l`。
- why：差异多在 1–2，可能是文档、锁文件是否计入的口径差；v401 的 12 多半与当时的历史改写有关。数字不可复现会削弱“A2 逐文件核对”的可信度。
- suggestion：在 spec 里写明计入范围（路径前缀），并给出文件清单。

### 正面发现（非问题）

- 结构数字可信：24 组上游提交数全部一致（54 / 33 / 40 / 220 / 17 / 31 / 6 / 20 / 24 / 22 / 10 / 35 / 34 / 67 / 98 / 42 / 18 / 39 / 47 / 39 / 54 / 58 / 45 / 31）；25 个 fork tag 的提交数与报告相符（含归档提交）；25 个 tag 的 merge-base 都等于上游 tag 提交；v4.0.1 之后作者只有 Tune；tag 树无冲突标记。
- v403 抓到 Builder 夸大、v409 首轮 FAIL 后返工、v416 的“静默失效点”验收项、v412 / v416 / v420 / v425 的 Verifier 全量自跑，是报告可信度较高的样本。

## 3. 跨轮模式

| 模式 | 涉及轮次 | 说明 |
|---|---|---|
| A. 构建与测试检查由谁执行 | 自跑 6 轮：v406、v408、v412、v416、v420、v425；部分自跑 2 轮：v417、v424；读绑定候选的 Runtime 日志 10 轮：v402、v403、v405、v407、v409、v410、v418、v419、v421、v422；直接复用 / 沿用 5 轮：0909、0923、v401、fix-mcp、v404；无 Runtime 记录 2 轮：0918、v415 | 19 轮的 Verifier 没有自己跑过构建与测试。独立性随轮次起伏：v406、v408 好，v410 / v415 回落，v412 / v416 好，v417–v419 回落，v420 好，v421–v424 再回落，v425 好。自己跑过 `format:check` 与 `build:renderer` 的只有 v412、v416、v420、v425。 |
| B. 只查最终树 | v403 起全部轮次；v412 零提及 | 历史标记 146 / 287（EV-E-03）。“0 命中”字面为真，结构上漏掉一半历史。 |
| C. “行存在 + 测试绿” ≠ 可用 | v402（schema）、v401–v425（缺 i18n 键）、v401–v425（兜底直达区） | EV-E-04、EV-E-05、EV-E-12。 |
| D. 验收 pass ≠ CI / Release pass | v401、v424 | EV-E-01、EV-E-06；门禁集合不稳定见 EV-E-10。 |
| E. 失败后改标准 | 0909、0923、v422 | EV-E-08。 |
| F. schema 版本撞号 | v4.0.2、v4.0.18 | EV-E-04；现已累积 v20→v25 修复迁移。 |
| G. 已知限制无承接 | HOW_TO §3.2（0909→v401）、devpanel locale（v402→v425）、stream_check 死链（v404、v425，HEAD 仍在）、兜底直达区（v401，HEAD 仍在）、历史标记（v406→v425） | 没有任何一轮的验收项要求复核上一轮的已知限制。 |
| H. 范围夹带 | 0923、v401、v416、v417、v420 | EV-E-17。 |
| I. 交付边界外移 | v404 起 | EV-E-09；验收对象与发布对象可以是不同的树。 |
| J. 结构数字可信 | 全部 | 见 EV-E-19 之后的“正面发现”。 |

### 与 `docs/HOW_TO_REBASE_UPSTREAM.md` 的对照

- **矛盾 1（EV-E-07）**：fork tag v3.20.4-1 时 HOW_TO 第 93 行写“rebase 中上游即 --theirs”，0909 的验收已记为风险；0918、0923 两轮的“符合 §3”仍然 passed。
- **矛盾 2（EV-E-03）**：v406（2026-10-10）、v408（2026-10-11）、v410（2026-10-13）的验收已报告历史提交带标记；HOW_TO 第 457 行到 v4.0.26 轮（2026-11-08）才记录，并称“本轮新发现的停车类型”。
- **矛盾 3（EV-E-06）**：HOW_TO 第 420 行承认 v4.0.24 交付后 CI 三个平台的 Backend Checks 全红；同轮 `verification.md` 是 13/13 pass，未提 rustfmt 失败。
- **一致但同缺**：HOW_TO §4.1–§4.16（v4.0.12–v4.0.35）的“验证结果”行与对应报告一样不含 `format:check`；HOW_TO 从第 560 行（v4.0.39 轮）起才把 `format:check` 列入验证结果。
- **口径不一（非矛盾）**：v410–v421 的报告 Runtime 行里有 `format:check`，HOW_TO 对应小节的“验证结果”没列。

### 本次补查的三个结构性盲区（第 3 项检查）

- **上游删除的代码去向**：v3.20.1..v4.0.25 上游删除的 90 个文件在 HEAD 复活 0 个。fork 主动删掉了上游的 streamCheck UI 段（v4.0.25-1 上上游独有键 `reachable`、`reachableSlow`、`unreachable`、`unreachableHint`、`streamCheck`），后端 `src-tauri/src/services/stream_check.rs` 成了未接线的孤儿（`lib.rs` / `services/mod.rs` / `commands` 下 `stream_check` 0 引用）。
- **fork 测试完整性**：v4.0.25-1 上 16 个 fork 专属测试文件；HEAD 上仅 `tests/config/forkOfficialAllowlist.test.ts` 不在，它是 2026-12-13 在功能提交 `54c8a5dbd` 中删除的，有替代测试（`AddProviderDialog.hiddenPresets` 等）。未新增 `.skip` / `.only` / `.todo`。`tests/utils/providerImport.test.ts` 的 `it()` 从 43 降到 28，发生在功能提交 `0781dba29`（2026-12-19），不在同步轮。`ProviderList.test.tsx` 的 5 个右键测试与 `websiteUrl2` 测试在每个 fork tag 和 HEAD 都在。
- **fork 专属 locale 键的来历**：`provider.connectivityCheck` 是 fork 覆盖的上游键；`devpanel`、`connectivityTest` 是 fork 新增；`connectivityCheck.*`（顶层）4 个键被代码引用却从未在任何 locale 文件中定义过（EV-E-05）。

## 4. 未核实

以下都只是推测或没有做到的核对，不应作为结论引用：

1. 各轮的测试 / 构建通过数（vitest 文件与用例数、cargo test 通过数）没有重跑，无法判断真伪。
2. fork 专属 locale 键数（v412 的 313 / 313 / 303 / 303、v417 的 297 / 286、v425 的 284 / 274）没有复算，需要 JSON 解析，超出轻量命令范围。
3. v410 的“69 个带标记提交”没有在该 tag 上精确复现；我只得到 HEAD 的 146 / 287 和 v4.0.25-1 的 65 / 203。
4. “5 次交互式停车”“今日 reflog 佐证”无法从 git 对象复原；Runtime 日志本体（`/tmp` 下）已不存在，“逐条抽查日志正文”的真实性无法核对。
5. Stack 是否为默认布局未核实，直接影响 EV-E-12 的实际可见性。
6. i18next 缺键时渲染 `defaultValue` 是按库语义推断，没有执行验证。
7. 远端状态未核对（不联网）：`origin/main` 是否等于各轮验收 HEAD 未知。
8. v4.0.25 之后的轮次不在本次范围。上游在 v4.0.25..v4.0.62 删除的 `src/components/ui/table.tsx` 在 HEAD 存在，是否为 fork 有意保留未核实。
9. 0918 / 0923 的同步目标是 upstream/main（tag+9、tag+1），报告是否向用户说明“越过 tag”没有逐行核对。
10. EV-E-19 的差异归因（口径不同、历史改写）是推测。

## 附：主要复算命令

```sh
W=/Users/tune/Downloads/ccs/cc-switch/.worktrees/audit-upstream-sync-quality
git -C $W rev-list --count v4.0.1..v4.0.2                 # 上游提交数
git -C $W rev-list --count v4.0.2..v4.0.2-1               # fork tag 上的 fork 提交数
git -C $W merge-base 'v4.0.2-1^{}' 'v4.0.2^{}'            # 应等于上游 tag 提交
git -C $W grep -l -E '^(<<<<<<<|>>>>>>>) ' 'v4.0.25-1^{}' -- src src-tauri tests   # tag 树冲突标记
for c in $(git -C $W rev-list v4.0.62..HEAD); do git -C $W grep -l -E '^(<<<<<<<|>>>>>>>) ' $c -- src src-tauri tests; done | cut -d: -f1 | sort -u | wc -l   # 146
comm -12 <(git -C $W diff --name-only v4.0.21 v4.0.22 | sort) <(git -C $W diff --name-only v4.0.21 'v4.0.21-1' | sort) | wc -l   # 重叠文件（近似）
git -C $W show 'v4.0.24-2^{}:package.json' | /usr/bin/grep '"version"'   # 4.0.24-1
git -C $W grep -n 'connectivityCheck\.' 'v4.0.25-1^{}' -- src/App.tsx src/i18n
```
