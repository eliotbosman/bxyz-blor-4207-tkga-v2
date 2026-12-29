#!/usr/bin/env bash
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
set -uo pipefail

rot="$(cd "$(dirname "$0")/.." && pwd)"
cd "$rot" || exit 1

fel=0
varningar=0
rapportera_fel() { printf 'FEL      %s\n' "$*"; fel=$((fel + 1)); }
rapportera_varning() { printf 'varning  %s\n' "$*"; varningar=$((varningar + 1)); }

css_filer() { find css dev -type f -name '*.css' 2>/dev/null | sort; }
js_filer() { find js dev -type f -name '*.js' 2>/dev/null | sort; }
mall_filer() {
  find . \( -path ./ut -o -path ./node_modules -o -path ./.git \) -prune -o \
    -type f \( -name '*.html' -o -name '*.php' \) -print | sort
}

langd='(^|[^a-zA-Z0-9_.#-])[0-9]*\.?[0-9]+(rem|em|vw|vh|dvw|dvh|svw|svh|lvw|lvh|vmin|vmax|ch|ex|cm|mm|ms|s)([^a-zA-Z0-9_-]|$)'

while IFS= read -r fil; do
  case "$fil" in
    css/index.css|css/tokens/primitiver.css) ;;
    *)
      while IFS= read -r rad; do
        rapportera_fel "$fil:${rad%%:*}  rå längd eller tid, härled från --u / --tau:${rad#*:}"
      done < <(sed -E 's/(^|[^0-9.])0+(\.0+)?(rem|em|vw|vh|dvw|dvh|svw|svh|lvw|lvh|vmin|vmax|ch|ex|cm|mm|ms|s)([^a-zA-Z0-9_-]|$)/\1\4/g' "$fil" \
        | grep -nE "$langd" | grep -vE '^[0-9]+:[[:space:]]*@(media|import)')
      ;;
  esac

  while IFS= read -r rad; do
    rapportera_fel "$fil:${rad%%:*}  px/pt är förbjudet:${rad#*:}"
  done < <(grep -nE '[0-9](px|pt)([^a-zA-Z0-9_-]|$)' "$fil")

  case "$fil" in
    css/tokens/roller.css) ;;
    *)
      while IFS= read -r rad; do
        rapportera_fel "$fil:${rad%%:*}  hex-färg utanför tokens/roller.css:${rad#*:}"
      done < <(grep -nE ':[^;{]*#[0-9a-fA-F]{3,8}([^0-9a-zA-Z_-]|$)' "$fil")
      ;;
  esac

  case "$fil" in
    css/index.css|css/tokens/primitiver.css) ;;
    *)
      while IFS= read -r rad; do
        rapportera_fel "$fil:${rad%%:*}  skärmfråga utanför index.css / primitiver.css, lägg regeln i css/skarm/:${rad#*:}"
      done < <(grep -nE '@media[^{]*(width|height|orientation)' "$fil")
      ;;
  esac

  case "$fil" in
    css/bas/reset.css) ;;
    *)
      while IFS= read -r rad; do
        rapportera_varning "$fil:${rad%%:*}  !important:${rad#*:}"
      done < <(grep -n '!important' "$fil")
      ;;
  esac

  while IFS= read -r rad; do
    rapportera_varning "$fil:${rad%%:*}  kommentar i kod, flytta förklaringen till docs/"
  done < <(awk 'NR > 1 && /\/\*/ { print NR ":" $0 }' "$fil")
done < <(css_filer)

while IFS= read -r fil; do
  case "$fil" in
    js/karna/skarm.js|js/karna/rorelse.js) ;;
    *)
      while IFS= read -r rad; do
        rapportera_fel "$fil:${rad%%:*}  matchMedia utanför karna/skarm.js, deklarera skarmar på komponenten:${rad#*:}"
      done < <(grep -n 'matchMedia' "$fil")
      ;;
  esac

  while IFS= read -r rad; do
    rapportera_fel "$fil:${rad%%:*}  längd i px skrivs från js, låt css äga måttet:${rad#*:}"
  done < <(grep -nE "['\"\`][^'\"\`]*[0-9]px" "$fil")

  while IFS= read -r rad; do
    rapportera_fel "$fil:${rad%%:*}  global på window:${rad#*:}"
  done < <(grep -nE 'window\.[A-Za-z_$][A-Za-z0-9_$]*[[:space:]]*=([^=]|$)' "$fil")

  while IFS= read -r rad; do
    rapportera_varning "$fil:${rad%%:*}  kommentar i kod, flytta förklaringen till docs/"
  done < <(awk 'NR > 1 && /^[[:space:]]*\/\// { print NR ":" $0 }' "$fil")

  while IFS= read -r rad; do
    rapportera_varning "$fil:${rad%%:*}  var, använd const eller let:${rad#*:}"
  done < <(grep -nE '(^|[^a-zA-Z0-9_.$-])var[[:space:]]+[A-Za-z_$]' "$fil")

  while IFS= read -r rad; do
    rapportera_varning "$fil:${rad%%:*}  console.log kvar"
  done < <(grep -n 'console\.log' "$fil")
done < <(js_filer)

komponenter_i_mallar="$(mall_filer | while IFS= read -r fil; do grep -oE 'data-komponent="[^"]*"' "$fil"; done \
  | sed -E 's/data-komponent="([^"]*)"/\1/' | tr ' ' '\n' | grep -v '^$' | sort -u)"

for namn in $komponenter_i_mallar; do
  [ -f "js/komponenter/$namn.js" ] || rapportera_fel "data-komponent=\"$namn\" saknar js/komponenter/$namn.js"
  grep -q "from './komponenter/$namn.js'" js/huvud.js || rapportera_fel "$namn används i markup men importeras inte i js/huvud.js"
done

for fil in js/komponenter/*.js; do
  [ -f "$fil" ] || continue
  namn="$(basename "$fil" .js)"
  [ -f "css/komponenter/$namn.css" ] || rapportera_varning "$namn har ingen css/komponenter/$namn.css"
  grep -q "komponenter/$namn.css" css/index.css || rapportera_varning "css/komponenter/$namn.css importeras inte i css/index.css"
  grep -q "from './komponenter/$namn.js'" js/huvud.js || rapportera_varning "$namn är vilande (importeras inte i js/huvud.js)"
done

atgarder_i_mallar="$(mall_filer | while IFS= read -r fil; do grep -oE 'data-atgard="[^"]*"' "$fil"; done \
  | sed -E 's/data-atgard="([^"]*)"/\1/' | sort -u)"

for nyckel in $atgarder_i_mallar; do
  grep -rqF "'$nyckel'" js/komponenter || rapportera_fel "data-atgard=\"$nyckel\" har ingen hanterare i js/komponenter/"
done

brytpunkter() { grep -oE 'min-width: [0-9.]+rem' "$@" 2>/dev/null | sed -E 's/.*: //' | sort -u | tr '\n' ' '; }
i_css="$(brytpunkter css/index.css)"
i_tokens="$(brytpunkter css/tokens/primitiver.css)"
i_js="$(brytpunkter js/karna/skarm.js)"
[ "$i_css" = "$i_js" ] || rapportera_fel "brytpunkter skiljer sig: css/index.css [$i_css] js/karna/skarm.js [$i_js]"
[ "$i_css" = "$i_tokens" ] || rapportera_fel "brytpunkter skiljer sig: css/index.css [$i_css] css/tokens/primitiver.css [$i_tokens]"

printf '\n%s fel, %s varningar\n' "$fel" "$varningar"
[ "$fel" -eq 0 ]
