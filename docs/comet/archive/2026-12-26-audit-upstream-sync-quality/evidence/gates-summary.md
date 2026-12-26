# HEAD 门禁复核（2026-12-26，主工作区，HEAD 19326c3ab9e04b9c21a20ccf498f7b41bf7bff3e，分支 main）

执行方式：gates.sh 顺序执行；vitest 分 11 批（每批 40 个文件，最后一批 29 个），单批低并发 --maxWorkers=2 --minWorkers=1 --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2，NODE_OPTIONS=--max-old-space-size=3072；不是一次整跑 pnpm test:unit。cargo test 用 --test-threads=4。

```
typecheck rc=0 seconds=17 cmd=pnpm typecheck
format-check rc=0 seconds=9 cmd=pnpm format:check
knip rc=0 seconds=2 cmd=pnpm knip
cargo-fmt-check rc=0 seconds=5 cmd=cargo fmt --check --manifest-path src-tauri/Cargo.toml
vitest-batch-00 rc=0 files=40 seconds=37
vitest-batch-01 rc=0 files=40 seconds=49
vitest-batch-02 rc=0 files=40 seconds=25
vitest-batch-03 rc=0 files=40 seconds=45
vitest-batch-04 rc=0 files=40 seconds=46
vitest-batch-05 rc=0 files=40 seconds=24
vitest-batch-06 rc=0 files=40 seconds=15
vitest-batch-07 rc=0 files=40 seconds=9
vitest-batch-08 rc=0 files=40 seconds=19
vitest-batch-09 rc=0 files=40 seconds=20
vitest-batch-10 rc=0 files=29 seconds=10
cargo-check-locked rc=0 seconds=66 cmd=cargo check --locked --all-targets --manifest-path src-tauri/Cargo.toml
cargo-clippy-locked rc=0 seconds=32 cmd=cargo clippy --locked --all-targets --manifest-path src-tauri/Cargo.toml -- -D warnings
cargo-test-locked rc=0 seconds=250 cmd=cargo test --locked --all-targets --manifest-path src-tauri/Cargo.toml -- --test-threads=4
DONE
```

## vitest 分批明细（文件数 / 用例数 / 通过 / 失败 / 跳过）

| 批 00 | 40 | 612 | 612 | 0 | 0 |
| 批 01 | 40 | 617 | 617 | 0 | 0 |
| 批 02 | 40 | 361 | 361 | 0 | 0 |
| 批 03 | 40 | 479 | 479 | 0 | 0 |
| 批 04 | 40 | 624 | 624 | 0 | 0 |
| 批 05 | 40 | 625 | 625 | 0 | 0 |
| 批 06 | 40 | 1210 | 1210 | 0 | 0 |
| 批 07 | 40 | 582 | 582 | 0 | 0 |
| 批 08 | 40 | 514 | 514 | 0 | 0 |
| 批 09 | 40 | 322 | 322 | 0 | 0 |
| 批 10 | 29 | 282 | 282 | 0 | 0 |
| 合计 | 429 | 6228 | 6228 | 0 | 0 |

## cargo test

```
     Running unittests src/lib.rs (src-tauri/target/debug/deps/cc_switch_lib-2c46c83e8d19711c)
test result: ok. 6182 passed; 0 failed; 14 ignored; 0 measured; 0 filtered out; finished in 71.25s
     Running unittests src/main.rs (src-tauri/target/debug/deps/cc_switch-a0095548710f7453)
test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
     Running tests/integration/main.rs (src-tauri/target/debug/deps/integration-7d7ef23c295a1bfe)
test result: ok. 256 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 11.45s
```

## 前后状态

```
HEAD 19326c3ab9e04b9c21a20ccf498f7b41bf7bff3e
branch main
status:
?? scripts/clean-target.sh
node v24.22.3 pnpm 10.12.3 cargo cargo 1.95.0 (f2d3ce0bd 2026-03-21)
status-after:
?? scripts/clean-target.sh
```
Cargo.lock sha256（执行前）: bee04e64b26b2ff83a3857f29eba9153f54a3f6b8c1728fa0cdd5f57e69b2bbf  src-tauri/Cargo.lock
