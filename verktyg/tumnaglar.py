#!/usr/bin/env python3
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
"""Small copies of the feed images: assets/bilder/tumnagel/, BREDD px wide."""
import sys
from pathlib import Path

from PIL import Image

ROT = Path(__file__).resolve().parent.parent
BREDD = 960
KVALITET = 82
MAL = ROT / 'assets' / 'bilder' / 'tumnagel'

MAL.mkdir(exist_ok=True)
for namn in sys.argv[1:]:
    kalla = ROT / 'assets' / 'bilder' / namn
    with Image.open(kalla) as bild:
        bild = bild.convert('RGB')
        bild.thumbnail((BREDD, BREDD * 4))
        bild.save(MAL / kalla.name, quality=KVALITET, optimize=True, progressive=True)
    print(f'{kalla.name:24} {(MAL / kalla.name).stat().st_size // 1024} KB')
