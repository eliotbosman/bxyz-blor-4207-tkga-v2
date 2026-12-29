#!/usr/bin/env python3
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROT = Path(__file__).resolve().parent.parent
SIDA = 512
KVALITET = 85
LJUS = (150, 214)
RELIEF = 3.0


def spektrum(slump, lutning, strack=(1.0, 1.0)):
    fy = np.fft.fftfreq(SIDA)[:, None] * strack[0]
    fx = np.fft.fftfreq(SIDA)[None, :] * strack[1]
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1.0
    falt = np.fft.ifft2(np.fft.fft2(slump.standard_normal((SIDA, SIDA))) / f ** lutning).real
    return normera(falt)


def normera(falt):
    return (falt - falt.min()) / (np.ptp(falt) or 1.0)


def celler(slump, antal):
    punkter = slump.random((antal, 2)) * SIDA
    y, x = np.mgrid[0:SIDA, 0:SIDA].astype(np.float32)
    narmast = np.full((SIDA, SIDA), np.inf, dtype=np.float32)
    for py, px in punkter:
        dy = np.abs(y - py)
        dx = np.abs(x - px)
        dy = np.minimum(dy, SIDA - dy)
        dx = np.minimum(dx, SIDA - dx)
        narmast = np.minimum(narmast, np.sqrt(dx * dx + dy * dy))
    return normera(narmast)


def sten(slump):
    return normera(0.7 * spektrum(slump, 1.6) + 0.3 * spektrum(slump, 0.9))


def fiber(slump):
    return normera(0.75 * spektrum(slump, 1.4, (1.0, 12.0)) + 0.25 * spektrum(slump, 1.0))


def cell(slump):
    return normera(0.6 * celler(slump, 48) + 0.4 * spektrum(slump, 1.2))


def normalkarta(hojd):
    dx = (np.roll(hojd, -1, 1) - np.roll(hojd, 1, 1)) * RELIEF
    dy = (np.roll(hojd, -1, 0) - np.roll(hojd, 1, 0)) * RELIEF
    n = np.dstack([-dx, -dy, np.ones_like(hojd)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).astype(np.uint8)


def spara(fil, data, lage):
    Image.fromarray(data, lage).save(fil, quality=KVALITET, optimize=True)
    return fil.stat().st_size


TEXTURER = {'sten': sten, 'fiber': fiber, 'cell': cell}

mal = Path(sys.argv[1]) if len(sys.argv) > 1 else ROT / 'assets/texturer'
mal.mkdir(parents=True, exist_ok=True)
for fro, (namn, form) in enumerate(TEXTURER.items()):
    hojd = form(np.random.default_rng(fro + 1))
    farg = (LJUS[0] + hojd * (LJUS[1] - LJUS[0])).astype(np.uint8)
    a = spara(mal / f'{namn}.jpg', farg, 'L')
    b = spara(mal / f'{namn}-normal.jpg', normalkarta(hojd), 'RGB')
    print(f'{namn:8} {a:7} B  normal {b:7} B')
