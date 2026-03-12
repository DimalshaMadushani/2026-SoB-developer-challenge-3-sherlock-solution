#!/usr/bin/env bash
set -euo pipefail
printf_error(){ printf '{"ok":false,"error":{"code":"%s","message":"%s"}}\n' "$1" "$2"; }
[[ "${1:-}" == "--block" && $# -eq 4 ]] || { printf_error INVALID_ARGS "Usage: cli.sh --block <blk.dat> <rev.dat> <xor.dat>"; exit 1; }
mkdir -p out
exec go run ./sherlock/cmd/sherlock --block "$2" "$3" "$4" >/dev/null
