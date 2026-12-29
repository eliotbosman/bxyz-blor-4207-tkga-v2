#!/usr/bin/env bash
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
cd "$(dirname "$0")/.." || exit 1
printf '\033]0;bilder · BliseOrr\007'
if command -v python3 >/dev/null 2>&1; then
  python3 verktyg/bilder.py
else
  printf 'python3 saknas. installera med: xcode-select --install\n'
fi
printf '\ntryck enter för att stänga '
read -r _
