#!/usr/bin/env bash
# 清理 Rust 构建缓存（磁盘），不动源码与 node_modules。
# 用法：scripts/clean-target.sh [all]
#   默认：删 debug 增量缓存（incremental + 旧 deps）
#   all：  连 debug/aarch64 全删（下次 cargo test/check 全量重编译）
set -euo pipefail
cd "$(dirname "$0")/.."
if [ "${1:-}" = "all" ]; then
  rm -rf src-tauri/target/debug src-tauri/target/aarch64-apple-darwin
  echo "cleaned: debug + aarch64"
else
  rm -rf src-tauri/target/debug/incremental
  echo "cleaned: debug/incremental"
fi
du -sh src-tauri/target 2>/dev/null || echo "target gone"
