#!/usr/bin/env bash
set -euo pipefail
for gz in fixtures/*.dat.gz; do [[ -f "$gz" ]] || continue; dat="${gz%.gz}"; [[ -f "$dat" ]] || gunzip -k "$gz"; done
go build ./sherlock
go build ./web/server
echo "Setup complete"
