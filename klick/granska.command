#!/usr/bin/env bash
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
cd "$(dirname "$0")/.." || exit 1
printf '\033]0;granska · BliseOrr\007'
if command -v python3 >/dev/null 2>&1; then
  python3 verktyg/ratta.py
else
  printf 'python3 saknas. installera med: xcode-select --install\n'
  bash verktyg/granska.sh
fi
printf '\ntryck enter för att stänga '
read -r _
