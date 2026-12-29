#!/usr/bin/env bash
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
set -euo pipefail

rot="$(cd "$(dirname "$0")/.." && pwd)"

if [ "$(uname)" != 'Darwin' ] || ! command -v osascript >/dev/null 2>&1; then
  printf 'ikoner.sh: ikoner kan bara sättas på macOS\n'
  exit 0
fi

for knapp in "$rot"/klick/*.command; do
  namn="$(basename "$knapp" .command)"
  bild="$rot/verktyg/ikoner/$namn.png"
  [ -f "$bild" ] || continue
  if osascript -l JavaScript "$rot/verktyg/ikoner/satt.js" "$bild" "$knapp" >/dev/null 2>&1; then
    printf 'ikon: klick/%s.command\n' "$namn"
  else
    printf 'ikoner.sh: kunde inte sätta ikon på %s\n' "$knapp" >&2
  fi
done
