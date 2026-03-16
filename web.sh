# #!/usr/bin/env bash
# set -euo pipefail

# PORT="${PORT:-3000}"

# cd web/ui
# if [[ ! -d node_modules ]]; then
#   npm install
# fi
# npm run build
# cd ../..

# echo "http://127.0.0.1:${PORT}"
# PORT="${PORT}" go run ./sherlock/cmd/webserver


#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-3000}"
API_PORT="${API_PORT:-8000}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONT_DIR="${ROOT_DIR}/web/ui"

if ! command -v go >/dev/null 2>&1; then
  echo "Error: Go is not installed or not in PATH" >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Error: npm is not installed or not in PATH" >&2
  exit 1
fi

if [[ ! -d "${FRONT_DIR}" ]]; then
  echo "Error: Frontend directory not found: ${FRONT_DIR}" >&2
  exit 1
fi

cleanup() {
  if [[ -n "${API_PID:-}" ]]; then
    kill "${API_PID}" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT INT TERM

# Download Go modules
(
  cd "${ROOT_DIR}"
  go mod download
)

# Install frontend dependencies if needed
(
  cd "${FRONT_DIR}"
  if [[ ! -d node_modules ]]; then
    npm install
  fi
)

# Start Go backend
(
  cd "${ROOT_DIR}"
  PORT="${API_PORT}" exec go run ./sherlock/cmd/webserver
) &
API_PID=$!

echo "http://127.0.0.1:${PORT}"

# Start Vite frontend
cd "${FRONT_DIR}"
exec npm run dev -- --host 127.0.0.1 --port "${PORT}"