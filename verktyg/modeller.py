#!/usr/bin/env python3
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import json
import math
import struct
import sys
from pathlib import Path

ROT = Path(__file__).resolve().parent.parent
GRA_SRGB = 0xC0
GYLLENE = (1 + math.sqrt(5)) / 2
TEXTURER = ('sten', 'fiber', 'cell')
UV_SKALA = 1.25


def linjar(kanal):
    k = kanal / 255
    return k / 12.92 if k <= 0.04045 else ((k + 0.055) / 1.055) ** 2.4


def enhet(v):
    langd = math.sqrt(sum(c * c for c in v)) or 1.0
    return [c / langd for c in v]


def kryss(u, w):
    return [u[1] * w[2] - u[2] * w[1],
            u[2] * w[0] - u[0] * w[2],
            u[0] * w[1] - u[1] * w[0]]


def utat(trianglar):
    vand = []
    for a, b, c in trianglar:
        n = kryss([b[i] - a[i] for i in range(3)], [c[i] - a[i] for i in range(3)])
        mitt = [(a[i] + b[i] + c[i]) / 3 for i in range(3)]
        vand.append((a, b, c) if sum(n[i] * mitt[i] for i in range(3)) > 0 else (a, c, b))
    return vand


def ruta(a, b, c, d):
    return [(a, b, c), (a, c, d)]


def ring(n, r, y, vrid=0.0):
    return [(r * math.cos(2 * math.pi * (i / n) + vrid), y, r * math.sin(2 * math.pi * (i / n) + vrid))
            for i in range(n)]


def lock(hornen, y):
    mitt = (0.0, y, 0.0)
    return [(hornen[i], hornen[(i + 1) % len(hornen)], mitt) for i in range(len(hornen))]


def projektion(n):
    axel = max(range(3), key=lambda i: abs(n[i]))
    return [i for i in range(3) if i != axel]


def fasett(trianglar):
    plats, riktning, uv, ordning = [], [], [], []
    for a, b, c in trianglar:
        n = enhet(kryss([b[i] - a[i] for i in range(3)], [c[i] - a[i] for i in range(3)]))
        u, v = projektion(n)
        for p in (a, b, c):
            ordning.append(len(plats))
            plats.append(list(p))
            riktning.append(n)
            uv.append([p[u] * UV_SKALA + 0.5, p[v] * UV_SKALA + 0.5])
    return plats, riktning, uv, ordning


def skal(trianglar, mal=0.6):
    horn = list(dict.fromkeys(p for t in trianglar for p in t))
    mitt = [sum(p[i] for p in horn) / len(horn) for i in range(3)]
    flyttad = [tuple(tuple(p[i] - mitt[i] for i in range(3)) for p in t) for t in trianglar]
    langst = max(math.sqrt(sum(c * c for c in p)) for t in flyttad for p in t)
    k = mal / langst
    return [tuple(tuple(c * k for c in p) for p in t) for t in flyttad]


def prisma(n, h=1.0, r=0.6):
    ovre, undre = ring(n, r, h / 2), ring(n, r, -h / 2)
    sidor = [t for i in range(n)
             for t in ruta(undre[i], undre[(i + 1) % n], ovre[(i + 1) % n], ovre[i])]
    return sidor + lock(ovre, h / 2) + lock(undre, -h / 2)


def antiprisma(n, h=1.0, r=0.6):
    ovre = ring(n, r, h / 2, math.pi / n)
    undre = ring(n, r, -h / 2)
    sidor = []
    for i in range(n):
        sidor.append((undre[i], undre[(i + 1) % n], ovre[i]))
        sidor.append((ovre[i], ovre[(i + 1) % n], undre[(i + 1) % n]))
    return sidor + lock(ovre, h / 2) + lock(undre, -h / 2)


def pyramid(n, h=1.0, r=0.6):
    bas = ring(n, r, -h / 2)
    topp = (0.0, h / 2, 0.0)
    return [(bas[i], bas[(i + 1) % n], topp) for i in range(n)] + lock(bas, -h / 2)


def bipyramid(n, h=1.2, r=0.6):
    mitten = ring(n, r, 0.0)
    topp, botten = (0.0, h / 2, 0.0), (0.0, -h / 2, 0.0)
    return ([(mitten[i], mitten[(i + 1) % n], topp) for i in range(n)]
            + [(mitten[i], mitten[(i + 1) % n], botten) for i in range(n)])


def kon(n=24, h=1.2, r=0.6):
    return pyramid(n, h, r)


def cylinder(n=24):
    return prisma(n)


def klot(n=24, m=12, r=0.6):
    trianglar = []
    topp, botten = (0.0, r, 0.0), (0.0, -r, 0.0)
    band = [ring(n, math.sin(math.pi * j / m) * r, math.cos(math.pi * j / m) * r)
            for j in range(1, m)]
    for i in range(n):
        trianglar.append((band[0][i], band[0][(i + 1) % n], topp))
        trianglar.append((band[-1][(i + 1) % n], band[-1][i], botten))
    for ovre, undre in zip(band, band[1:]):
        for i in range(n):
            trianglar += ruta(ovre[i], ovre[(i + 1) % n], undre[(i + 1) % n], undre[i])
    return trianglar


def lada(x, y, z):
    horn = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    g = lambda a, b, c: horn[a * 4 + b * 2 + c]
    return (ruta(g(0, 0, 0), g(1, 0, 0), g(1, 1, 0), g(0, 1, 0))
            + ruta(g(0, 0, 1), g(1, 0, 1), g(1, 1, 1), g(0, 1, 1))
            + ruta(g(0, 0, 0), g(0, 0, 1), g(0, 1, 1), g(0, 1, 0))
            + ruta(g(1, 0, 0), g(1, 0, 1), g(1, 1, 1), g(1, 1, 0))
            + ruta(g(0, 1, 0), g(1, 1, 0), g(1, 1, 1), g(0, 1, 1))
            + ruta(g(0, 0, 0), g(1, 0, 0), g(1, 0, 1), g(0, 0, 1)))


def kil(x=0.5, y=0.5, z=0.5):
    snitt = ((-y, -z), (-y, z), (y, -z))
    bak = [(-x, a, b) for a, b in snitt]
    fram = [(x, a, b) for a, b in snitt]
    trianglar = [tuple(bak), tuple(fram)]
    for i in range(3):
        trianglar += ruta(bak[i], bak[(i + 1) % 3], fram[(i + 1) % 3], fram[i])
    return trianglar


def tetraeder():
    h = [(1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)]
    return [(h[0], h[1], h[2]), (h[0], h[1], h[3]), (h[0], h[2], h[3]), (h[1], h[2], h[3])]


def ytor(horn):
    horn = list(dict.fromkeys(tuple(round(c, 9) for c in p) for p in horn))
    plan = {}
    for i, a in enumerate(horn):
        for j, b in enumerate(horn[i + 1:], i + 1):
            for c in horn[j + 1:]:
                n = kryss([b[t] - a[t] for t in range(3)], [c[t] - a[t] for t in range(3)])
                langd = math.sqrt(sum(x * x for x in n))
                if langd < 1e-9:
                    continue
                n = [x / langd for x in n]
                d = sum(n[t] * a[t] for t in range(3))
                if d < 0:
                    n, d = [-x for x in n], -d
                if any(sum(n[t] * p[t] for t in range(3)) > d + 1e-6 for p in horn):
                    continue
                plan.setdefault(tuple(round(x, 5) for x in n) + (round(d, 5),), set()).update(
                    p for p in horn if abs(sum(n[t] * p[t] for t in range(3)) - d) < 1e-6)
    trianglar = []
    for nyckel, punkter in plan.items():
        n = list(nyckel[:3])
        punkter = list(punkter)
        mitt = [sum(p[t] for p in punkter) / len(punkter) for t in range(3)]
        u = enhet([punkter[0][t] - mitt[t] for t in range(3)])
        w = kryss(n, u)
        punkter.sort(key=lambda p: math.atan2(
            sum((p[t] - mitt[t]) * w[t] for t in range(3)),
            sum((p[t] - mitt[t]) * u[t] for t in range(3))))
        for i in range(1, len(punkter) - 1):
            trianglar.append((punkter[0], punkter[i], punkter[i + 1]))
    return trianglar


def ikosaeder():
    horn = []
    for a in (-1, 1):
        for b in (-GYLLENE, GYLLENE):
            horn += [(0, a, b), (a, b, 0), (b, 0, a)]
    return ytor(horn)


def dodekaeder():
    inv = 1 / GYLLENE
    horn = [(sx, sy, sz) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    for a in (-inv, inv):
        for b in (-GYLLENE, GYLLENE):
            horn += [(0, a, b), (a, b, 0), (b, 0, a)]
    return ytor(horn)


FORMER = {
    'tetraeder': tetraeder,
    'kub': lambda: lada(0.5, 0.5, 0.5),
    'oktaeder': lambda: bipyramid(4, 1.2, 0.6),
    'dodekaeder': dodekaeder,
    'ikosaeder': ikosaeder,
    'pyramid4': lambda: pyramid(4),
    'pyramid6': lambda: pyramid(6),
    'prisma3': lambda: prisma(3),
    'prisma5': lambda: prisma(5),
    'prisma6': lambda: prisma(6),
    'prisma8': lambda: prisma(8),
    'prisma12': lambda: prisma(12),
    'antiprisma4': lambda: antiprisma(4),
    'antiprisma5': lambda: antiprisma(5),
    'antiprisma6': lambda: antiprisma(6),
    'bipyramid6': lambda: bipyramid(6),
    'bipyramid8': lambda: bipyramid(8),
    'kon': kon,
    'cylinder': cylinder,
    'klot': klot,
    'kil': kil,
}


def skriv(fil, trianglar, namn, textur):
    plats, riktning, uv, ordning = fasett(utat(skal(trianglar)))
    gra = round(linjar(GRA_SRGB), 4)
    ob = b''.join(struct.pack('<H', i) for i in ordning)
    ob += b'\x00' * (-len(ob) % 4)
    pb = b''.join(struct.pack('<3f', *p) for p in plats)
    rb = b''.join(struct.pack('<3f', *n) for n in riktning)
    ub = b''.join(struct.pack('<2f', *t) for t in uv)
    binar = ob + pb + rb + ub
    gltf = {
        'asset': {'version': '2.0', 'generator': 'bxyz verktyg/modeller.py'},
        'scene': 0,
        'scenes': [{'nodes': [0]}],
        'nodes': [{'mesh': 0, 'name': namn}],
        'meshes': [{'name': namn, 'primitives': [{
            'attributes': {'POSITION': 1, 'NORMAL': 2, 'TEXCOORD_0': 3},
            'indices': 0,
            'material': 0,
        }]}],
        'materials': [{
            'name': f'organisk-{textur}',
            'pbrMetallicRoughness': {
                'baseColorFactor': [gra, gra, gra, 1.0],
                'baseColorTexture': {'index': 0},
                'metallicFactor': 0.0,
                'roughnessFactor': 0.85,
            },
            'normalTexture': {'index': 1},
            'doubleSided': False,
        }],
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
        'images': [{'uri': f'../texturer/{textur}.jpg'}, {'uri': f'../texturer/{textur}-normal.jpg'}],
        'textures': [{'sampler': 0, 'source': 0}, {'sampler': 0, 'source': 1}],
        'accessors': [
            {'bufferView': 0, 'componentType': 5123, 'count': len(ordning), 'type': 'SCALAR'},
            {'bufferView': 1, 'componentType': 5126, 'count': len(plats), 'type': 'VEC3',
             'min': [min(p[i] for p in plats) for i in range(3)],
             'max': [max(p[i] for p in plats) for i in range(3)]},
            {'bufferView': 2, 'componentType': 5126, 'count': len(riktning), 'type': 'VEC3'},
            {'bufferView': 3, 'componentType': 5126, 'count': len(uv), 'type': 'VEC2',
             'min': [min(t[i] for t in uv) for i in range(2)],
             'max': [max(t[i] for t in uv) for i in range(2)]},
        ],
        'bufferViews': [
            {'buffer': 0, 'byteOffset': 0, 'byteLength': len(ob), 'target': 34963},
            {'buffer': 0, 'byteOffset': len(ob), 'byteLength': len(pb), 'target': 34962},
            {'buffer': 0, 'byteOffset': len(ob) + len(pb), 'byteLength': len(rb), 'target': 34962},
            {'buffer': 0, 'byteOffset': len(ob) + len(pb) + len(rb), 'byteLength': len(ub), 'target': 34962},
        ],
        'buffers': [{'byteLength': len(binar)}],
    }
    jb = json.dumps(gltf, separators=(',', ':')).encode('utf-8')
    jb += b' ' * (-len(jb) % 4)
    ut = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(jb) + 8 + len(binar))
    ut += struct.pack('<II', len(jb), 0x4E4F534A) + jb
    ut += struct.pack('<II', len(binar), 0x004E4942) + binar
    Path(fil).write_bytes(ut)
    return len(ordning) // 3, len(ut)


mal = Path(sys.argv[1]) if len(sys.argv) > 1 else ROT / 'assets/modeller'
mal.mkdir(parents=True, exist_ok=True)
for nummer, (namn, form) in enumerate(FORMER.items()):
    textur = TEXTURER[nummer % len(TEXTURER)]
    trianglar, byte = skriv(mal / f'{namn}.glb', form(), namn, textur)
    print(f'{namn:14} {trianglar:5} trianglar  {byte:6} B  {textur}')
