#!/usr/bin/env python3
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROT = Path(__file__).resolve().parent.parent
MB = 1024 * 1024
RASTER = {'.png', '.jpg', '.jpeg', '.tif', '.tiff'}
VEKTOR = {'.svg'}
KVALITETER = (85, 75, 65)
KVALITET_VID_SKALNING = 72
MINSTA_SIDA = 1200
SKALSTEG = 0.85


def mb(byte):
    return f'{byte / MB:.2f} MB'


def har(program):
    return shutil.which(program) is not None


def kor(*argument):
    resultat = subprocess.run([str(a) for a in argument], capture_output=True, text=True)
    if resultat.returncode not in (0, 99):
        raise RuntimeError((resultat.stderr or resultat.stdout).strip() or f'{argument[0]} misslyckades')
    return resultat.stdout


def langsta_sida(fil):
    utdata = kor('sips', '-g', 'pixelWidth', '-g', 'pixelHeight', fil)
    tal = [int(rad.split(':')[1]) for rad in utdata.splitlines() if 'pixel' in rad and ':' in rad]
    return max(tal) if tal else 0


def som_jpeg(kalla, mal, kvalitet, sida=None):
    argument = ['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', kvalitet]
    if sida:
        argument += ['-Z', sida]
    kor(*argument, kalla, '--out', mal)


def skala(kalla, mal, sida):
    kor('sips', '-Z', sida, kalla, '--out', mal)


def sidor_nedat(fil):
    sida = langsta_sida(fil)
    while sida > MINSTA_SIDA:
        sida = max(MINSTA_SIDA, int(sida * SKALSTEG))
        yield sida


def krymp_jpeg(kalla, mal, grans):
    for kvalitet in KVALITETER:
        som_jpeg(kalla, mal, kvalitet)
        if mal.stat().st_size <= grans:
            return f'kvalitet {kvalitet}'
    for sida in sidor_nedat(kalla):
        som_jpeg(kalla, mal, KVALITET_VID_SKALNING, sida)
        if mal.stat().st_size <= grans:
            return f'kvalitet {KVALITET_VID_SKALNING}, längsta sida {sida} px'
    return 'når inte gränsen vid minsta sida'


def krymp_png(kalla, mal, grans):
    bas = kalla
    if har('pngquant'):
        kor('pngquant', '--quality=60-90', '--force', '--output', mal, kalla)
        if mal.exists() and mal.stat().st_size <= grans:
            return 'pngquant'
        if mal.exists():
            bas = mal.with_name(mal.stem + '-kvant.png')
            mal.replace(bas)
    for sida in sidor_nedat(kalla):
        skala(bas, mal, sida)
        if mal.stat().st_size <= grans:
            return f'längsta sida {sida} px'
    return 'når inte gränsen vid minsta sida'


def krymp_svg(kalla, mal, grans):
    kor('svgo', '--multipass', '-i', kalla, '-o', mal)
    return 'svgo' if mal.stat().st_size <= grans else 'svgo, når inte gränsen'


def spara_original(fil, assets, original):
    kopia = original / fil.relative_to(assets)
    if not kopia.exists():
        kopia.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(fil, kopia)
    return kopia


def ledigt_namn(fil, andelse):
    kandidat = fil.with_suffix(andelse)
    if not kandidat.exists():
        return kandidat
    return fil.with_name(f'{fil.stem}-fran-tiff{andelse}')


def hitta(assets, original):
    for fil in sorted(assets.rglob('*')):
        if not fil.is_file() or original in fil.parents:
            continue
        if fil.suffix.lower() in RASTER | VEKTOR:
            yield fil


def behandla(fil, assets, original, grans, torr):
    fore = fil.stat().st_size
    andelse = fil.suffix.lower()
    relativ = fil.relative_to(ROT)
    if fore <= grans:
        return None
    if torr:
        return (relativ, fore, None, 'skulle krympas')
    if andelse in RASTER and not har('sips'):
        return (relativ, fore, None, 'sips saknas (finns bara på macOS)')
    if andelse in VEKTOR and not har('svgo'):
        return (relativ, fore, None, 'svgo saknas, installera med: npm i -g svgo')

    spara_original(fil, assets, original)
    with tempfile.TemporaryDirectory() as tmp:
        tillfallig = Path(tmp) / ('ut.jpg' if andelse in {'.jpg', '.jpeg', '.tif', '.tiff'} else 'ut' + andelse)
        if andelse in {'.jpg', '.jpeg', '.tif', '.tiff'}:
            atgard = krymp_jpeg(fil, tillfallig, grans)
        elif andelse == '.png':
            atgard = krymp_png(fil, tillfallig, grans)
        else:
            atgard = krymp_svg(fil, tillfallig, grans)

        if andelse in {'.tif', '.tiff'}:
            mal = ledigt_namn(fil, '.jpg')
            shutil.move(str(tillfallig), mal)
            fil.unlink()
            return (mal.relative_to(ROT), fore, mal.stat().st_size, f'tiff → jpg, {atgard}')

        shutil.move(str(tillfallig), fil)
        return (relativ, fore, fil.stat().st_size, atgard)


def main():
    tolk = argparse.ArgumentParser(description='krymper bilder över gränsen i assets/. originalen sparas i assets/original/.')
    tolk.add_argument('--max', type=float, default=2.0, help='gräns i MB (standard 2)')
    tolk.add_argument('--mapp', default='assets', help='mapp att söka i (standard assets)')
    tolk.add_argument('--original', default='assets/original', help='var originalen sparas (standard assets/original)')
    tolk.add_argument('--torr', action='store_true', help='visa bara vad som skulle göras')
    val = tolk.parse_args()

    assets = (ROT / val.mapp).resolve()
    if not assets.is_dir():
        print(f'hittar inte {assets}')
        return 1
    grans = int(val.max * MB)
    original = (ROT / val.original).resolve()

    filer = list(hitta(assets, original))
    print(f'{len(filer)} bilder i {assets.relative_to(ROT)}, gräns {val.max:g} MB\n')
    rader = []
    for fil in filer:
        try:
            rad = behandla(fil, assets, original, grans, val.torr)
        except RuntimeError as fel:
            rad = (fil.relative_to(ROT), fil.stat().st_size, None, f'fel: {fel}')
        if rad:
            rader.append(rad)
            relativ, fore, efter, atgard = rad
            print(f'  {relativ}\n    {mb(fore)} → {mb(efter) if efter else "—"}   {atgard}')

    if not rader:
        print('inget över gränsen.')
        return 0
    sparat = sum(fore - efter for _, fore, efter, _ in rader if efter)
    print(f'\n{len(rader)} över gränsen, {mb(sparat)} sparat.')
    if not val.torr:
        print(f'originalen ligger i {original.relative_to(ROT)}/ (publiceras inte).')
    return 0


if __name__ == '__main__':
    sys.exit(main())
