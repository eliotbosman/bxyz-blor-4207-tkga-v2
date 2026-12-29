#!/usr/bin/env bash
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
set -euo pipefail

rot="$(cd "$(dirname "$0")/.." && pwd)"
cd "$rot"
sida='index.html'
kannetecken='data-projekt="blise-orr-omtag"'

oppna() {
  if [ "$(uname)" = 'Darwin' ] && open "$1" 2>/dev/null; then return 0; fi
  if command -v xdg-open >/dev/null 2>&1 && xdg-open "$1" >/dev/null 2>&1; then return 0; fi
  printf 'öppna %s i webbläsaren\n' "$1"
}

svarar() { curl -fsS --max-time 1 "http://localhost:$1/$sida" 2>/dev/null; }

for port in 8000 8001 8002 8003 8004 8005 8006 8007 8008 8009; do
  if innehall="$(svarar "$port")"; then
    case "$innehall" in
      *"$kannetecken"*)
        oppna "http://localhost:$port/$sida"
        printf 'servern körde redan på port %s\n' "$port"
        exit 0
        ;;
    esac
    continue
  fi
  if curl -s --max-time 1 -o /dev/null "http://localhost:$port/" 2>/dev/null; then
    continue
  fi

  if command -v python3 >/dev/null 2>&1; then
    python3 -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1 &
  elif command -v php >/dev/null 2>&1; then
    php -S "127.0.0.1:$port" >/dev/null 2>&1 &
  else
    printf 'skarmar.sh: behöver python3 eller php\n' >&2
    exit 1
  fi
  server=$!
  trap 'kill "$server" 2>/dev/null || true' EXIT INT TERM HUP

  for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
    svarar "$port" >/dev/null && break
    sleep 0.2
  done
  oppna "http://localhost:$port/$sida"
  printf 'visar http://localhost:%s/%s\nservern stängs när du stänger fönstret eller trycker ctrl+c\n' "$port" "$sida"
  wait "$server"
  exit 0
done

printf 'skarmar.sh: hittade ingen ledig port mellan 8000 och 8009\n' >&2
exit 1
