#!/usr/bin/env bash
# 本地预览脚本（ES Module 不能直接 file:// 打开，必须经 HTTP 提供）
# 用法: ./serve.sh [端口，默认 8130]
set -e
cd "$(dirname "$0")"
PORT="${1:-8130}"
echo ""
echo "  🏠 风车面包坊 · 微缩模型"
echo "  ➜  http://localhost:${PORT}/"
echo "  (Ctrl+C 结束)"
echo ""
if command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server "${PORT}" --bind 0.0.0.0
else
  exec npx --yes serve -l "${PORT}" .
fi
