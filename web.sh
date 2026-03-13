#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-3000}"

cd web/ui
if [[ ! -d node_modules ]]; then
  npm install
fi
npm run build
cd ../..

echo "http://127.0.0.1:${PORT}"
PORT="${PORT}" go run ./sherlock/cmd/webserver