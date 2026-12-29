#!/usr/bin/env bash
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
set -euo pipefail

rot="$(cd "$(dirname "$0")/.." && pwd)"
cd "$rot"

anvandning() {
  printf 'användning:\n'
  printf '  verktyg/komponent.sh ny <namn> [telefon,platta,skrivbord]\n'
  printf '  verktyg/komponent.sh av <namn>     kopplar ur, filerna ligger kvar\n'
  printf '  verktyg/komponent.sh pa <namn>     kopplar in en vilande komponent\n'
  exit 1
}

[ $# -ge 2 ] || anvandning
handling="$1"
namn="$2"
skarmar="${3:-}"

case "$namn" in
  [a-z]*) ;;
  *) printf 'namnet ska börja med en gemen bokstav\n' >&2; exit 1 ;;
esac
case "$namn" in
  *[!a-z0-9-]*) printf 'namnet får bara innehålla a–z, 0–9 och -\n' >&2; exit 1 ;;
esac

id="$(printf '%s' "$namn" | awk -F- '{ s = $1; for (i = 2; i <= NF; i++) s = s toupper(substr($i, 1, 1)) substr($i, 2); print s }')"
js_rad="import $id from './komponenter/$namn.js';"
css_rad="@import url(\"komponenter/$namn.css\") layer(komponenter);"

skriv_om() {
  local fil="$1"
  local tmp
  tmp="$(mktemp)"
  cat > "$tmp"
  mv "$tmp" "$fil"
}

koppla_in() {
  grep -qF "$js_rad" js/huvud.js && { printf '%s är redan inkopplad\n' "$namn"; return; }
  awk -v rad="$js_rad" -v id="$id" '
    { rader[NR] = $0 }
    /^import .* from .\.\/komponenter\// { sista = NR }
    /^import / { sista_import = NR }
    END {
      if (!sista) sista = sista_import
      for (i = 1; i <= NR; i++) {
        r = rader[i]
        if (r ~ /^registrera\(\[/) {
          if (r ~ /^registrera\(\[\]\);/) sub(/\[\]/, "[" id "]", r)
          else sub(/\]\);/, ", " id "]);", r)
        }
        print r
        if (i == sista) print rad
      }
    }' js/huvud.js | skriv_om js/huvud.js

  grep -qF "$css_rad" css/index.css || awk -v rad="$css_rad" '
    { rader[NR] = $0 }
    /layer\(komponenter\);/ { sista = NR }
    /layer\(layout\);/ { if (!sista) reserv = NR }
    END {
      if (!sista) sista = reserv
      for (i = 1; i <= NR; i++) { print rader[i]; if (i == sista) print rad }
    }' css/index.css | skriv_om css/index.css
}

koppla_ur() {
  grep -vF "$js_rad" js/huvud.js | awk -v id="$id" '
    /^registrera\(\[/ {
      sub("\\[" id ", ", "[")
      sub(", " id "\\]", "]")
      sub(", " id ",", ",")
      sub("\\[" id "\\]", "[]")
    }
    { print }' | skriv_om js/huvud.js
  grep -vF "$css_rad" css/index.css | skriv_om css/index.css
}

case "$handling" in
  ny)
    [ ! -e "js/komponenter/$namn.js" ] || { printf 'js/komponenter/%s.js finns redan\n' "$namn" >&2; exit 1; }
    skarmrad=''
    if [ -n "$skarmar" ]; then
      lista=''
      for skarm in $(printf '%s' "$skarmar" | tr ',' ' '); do
        case "$skarm" in telefon|platta|skrivbord) ;; *) printf 'okänd skärm: %s\n' "$skarm" >&2; exit 1 ;; esac
        lista="$lista${lista:+, }'$skarm'"
      done
      skarmrad="  skarmar: [$lista],"
    fi

    mkdir -p js/komponenter css/komponenter
    {
      printf '%s\n' "// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz"
      printf '%s\n' "import { narmast } from '../karna/dom.js';"
      printf '\n'
      printf '%s\n' "function vaxla(mal) {"
      printf '%s\n' "  const instans = narmast(mal, '[data-komponent~=\"$namn\"]');"
      printf '%s\n' "  if (!instans) return;"
      printf '%s\n' "  instans.dataset.tillstand = instans.dataset.tillstand === 'pa' ? 'av' : 'pa';"
      printf '%s\n' "}"
      printf '\n'
      printf '%s\n' "/** @type {import('../typer').Komponent} */"
      printf '%s\n' "export default {"
      printf '%s\n' "  namn: '$namn',"
      [ -z "$skarmrad" ] || printf '%s\n' "$skarmrad"
      printf '%s\n' "  atgarder: { '$namn/vaxla': vaxla },"
      printf '%s\n' "  starta(rot) {"
      printf '%s\n' "    rot.dataset.tillstand = 'av';"
      printf '%s\n' "    return () => {"
      printf '%s\n' "      delete rot.dataset.tillstand;"
      printf '%s\n' "    };"
      printf '%s\n' "  },"
      printf '%s\n' "};"
    } > "js/komponenter/$namn.js"
    {
      printf '%s\n' "/* BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz */"
      printf '%s\n' "[data-komponent~=\"$namn\"][data-tillstand=\"pa\"] {"
      printf '%s\n' "  outline: var(--stroke) solid var(--accent);"
      printf '%s\n' "}"
    } > "css/komponenter/$namn.css"
    koppla_in
    printf 'skapade js/komponenter/%s.js och css/komponenter/%s.css och kopplade in dem\n' "$namn" "$namn"
    printf 'markup: <div data-komponent="%s"><button type="button" data-atgard="%s/vaxla">%s</button></div>\n' "$namn" "$namn" "$namn"
    ;;
  pa)
    [ -f "js/komponenter/$namn.js" ] || { printf 'js/komponenter/%s.js finns inte\n' "$namn" >&2; exit 1; }
    koppla_in
    printf 'kopplade in %s\n' "$namn"
    ;;
  av)
    koppla_ur
    printf 'kopplade ur %s, filerna ligger kvar i js/komponenter och css/komponenter\n' "$namn"
    ;;
  *) anvandning ;;
esac
