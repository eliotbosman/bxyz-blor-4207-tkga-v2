#!/usr/bin/env python3
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import json
import re
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROT = Path(__file__).resolve().parent.parent
PUNKT = 8
STYRKA = 0.5
STYRKA_GRANSER = (0.25, 0.75)

MAL = {'mattnad': 0.42, 'kontrast': 0.23, 'ljus': 0.31, 'celler': 159}
LJUS_ANDEL = 0.25
TON_GRANSER = {'mattnad': (1, 3), 'kontrast': (1, 2), 'ljus': (0.85, 1)}
TAGG = re.compile(
    r'(<\w+[^>]*?data-raster="beraknad"[^>]*?)(\s+style="[^"]*")?>'
    r'(\s*<(?:img|model-viewer)\b[^>]*?\bsrc="([^"]+)")'
)


def matning(bild):
    rgb = bild.convert('RGB')
    luma = np.asarray(rgb.convert('L'), dtype=np.float32) / 255
    mattnad = np.asarray(rgb.convert('HSV'), dtype=np.float32)[..., 1] / 255
    return {'kontrast': float(luma.std()), 'mattnad': float(mattnad.mean()), 'ljus': float(luma.mean())}


def rasterdelning(bild):
    luma = np.asarray(bild.convert('L'), dtype=np.float32) / 255
    spektrum = np.abs(np.fft.fftshift(np.fft.fft2(luma - luma.mean())))
    hojd, bredd = spektrum.shape
    yy, xx = np.mgrid[:hojd, :bredd]
    radie = np.hypot((yy - hojd // 2) / hojd, (xx - bredd // 2) / bredd)
    fy, fx = np.unravel_index(np.argmax(spektrum * ((radie > 1 / 16) & (radie < 0.45))), spektrum.shape)
    return 1 / np.hypot((fy - hojd // 2) / hojd, (fx - bredd // 2) / bredd)


def klamp(varde, granser):
    return min(max(varde, granser[0]), granser[1])


def ton(m):
    mattnad = klamp(MAL['mattnad'] / max(m['mattnad'], 1e-3), TON_GRANSER['mattnad'])
    kontrast = klamp(MAL['kontrast'] / max(m['kontrast'], 1e-3), TON_GRANSER['kontrast'])
    ljus = klamp((MAL['ljus'] / max(m['ljus'], 1e-3)) ** LJUS_ANDEL, TON_GRANSER['ljus'])
    return f'saturate({mattnad:.2f}) contrast({kontrast:.2f}) brightness({ljus:.2f})'


def styrka(k):
    return min(max(STYRKA * (1.5 - 2 * k), STYRKA_GRANSER[0]), STYRKA_GRANSER[1])


def glb_json(fil):
    data = fil.read_bytes()
    langd = struct.unpack_from('<I', data, 12)[0]
    return json.loads(data[20:20 + langd])


def bild(fil):
    with Image.open(fil) as b:
        bredd, hojd = b.size
        return {'ratio': round(bredd / hojd, 4), 'kallbredd': bredd, **matning(b)}


def modell(fil):
    gltf = glb_json(fil)
    primitiv = gltf['meshes'][0]['primitives'][0]
    uv = gltf['accessors'][primitiv['attributes']['TEXCOORD_0']]
    varv = max(uv['max'][i] - uv['min'][i] for i in range(2))
    textur = fil.parent / gltf['images'][0]['uri']
    with Image.open(textur) as b:
        return {'ratio': None, 'kallbredd': round(b.size[0] * varv), **matning(b)}


def matt(src):
    fil = ROT / src
    return modell(fil) if fil.suffix == '.glb' else bild(fil)


def stil(m):
    delar = []
    if m['ratio'] is not None:
        delar.append(f"--ratio: {m['ratio']}")
    delar.append(f"--raster-celler: {min(round(m['kallbredd'] / PUNKT), MAL['celler'])}")
    delar.append(f"--raster-styrka: {styrka(m['kontrast']):.2f}")
    delar.append(f"--raster-ton: {ton(m)}")
    return '; '.join(delar)


SIDOR = ('index.html', 'galleri.html', 'article.html', 'article-text.html')
rader = []


def ersatt(traff):
    src = traff.group(4)
    s = stil(matt(src))
    rader.append(f'{Path(src).name:28} {s}')
    return f'{traff.group(1)} style="{s}">{traff.group(3)}'


if sys.argv[1:2] == ['--referens']:
    for fil in sys.argv[2:]:
        with Image.open(fil) as b:
            m, delning = matning(b), rasterdelning(b)
            print(f"{Path(fil).name:16} mattnad {m['mattnad']:.3f}  kontrast {m['kontrast']:.3f}  "
                  f"ljus {m['ljus']:.3f}  celler {b.size[0] / delning:.0f}")
    sys.exit()

for sida in [Path(a) for a in sys.argv[1:]] or [ROT / namn for namn in SIDOR]:
    sida.write_text(TAGG.sub(ersatt, sida.read_text(encoding='utf-8')), encoding='utf-8')
print('\n'.join(rader) or 'raster.py: inga data-raster="beraknad"')
