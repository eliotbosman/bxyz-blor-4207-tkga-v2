#!/usr/bin/env bash
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
set -euo pipefail

rot="$(cd "$(dirname "$0")/.." && pwd)"
port="${1:-8000}"
cd "$rot"

printf 'http://localhost:%s\n' "$port"
if command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server "$port" --bind 127.0.0.1
elif command -v php >/dev/null 2>&1; then
  exec php -S "127.0.0.1:$port"
else
  printf 'serve.sh: behöver python3 eller php\n' >&2
  exit 1
fi
