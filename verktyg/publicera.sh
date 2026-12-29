#!/usr/bin/env bash
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
set -euo pipefail

rot="$(cd "$(dirname "$0")/.." && pwd)"
ut="$rot/ut"
cd "$rot"

if ! verktyg/granska.sh; then
  printf '\npublicera.sh: granskningen hittade fel, inget publicerades\n' >&2
  exit 1
fi

rm -rf "$ut"
mkdir -p "$ut"
for post in "$rot"/* "$rot/.htaccess"; do
  [ -e "$post" ] || continue
  case "$(basename "$post")" in
    ut|dev|verktyg|docs|cms|data|klick|jsconfig.json|*.md) continue ;;
  esac
  cp -R "$post" "$ut/"
done
rm -f "$ut/js/typer.d.ts"
rm -rf "$ut/assets/original"
find "$ut" -type f \( -name '*.md' -o -name '.DS_Store' -o -name '.gitkeep' \) -exec rm -f {} +

find "$ut" -type f -name '*.html' | while IFS= read -r sida; do
  sed '/<!-- dev -->/,/<!-- \/dev -->/d' "$sida" > "$sida.tmp"
  mv "$sida.tmp" "$sida"
done

printf 'publicerat till %s\n' "$ut"
