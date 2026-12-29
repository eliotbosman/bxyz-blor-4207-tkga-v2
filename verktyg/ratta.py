#!/usr/bin/env python3
# BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import argparse
import difflib
import re
import shutil
import subprocess
import sys
import textwrap
from dataclasses import dataclass
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from typing import Callable, Dict, List, Optional, Tuple

ROT = Path(__file__).resolve().parent.parent

STANDARD = {
    'primitiver': 'css/tokens/primitiver.css',
    'roller': 'css/tokens/roller.css',
    'css': ['css/**/*.css', 'dev/**/*.css'],
    'js': ['js/**/*.js', 'dev/**/*.js'],
    'mallar': ['**/*.html', '**/*.php'],
    'undantag_langd': ['css/index.css', 'css/tokens/primitiver.css'],
    'undantag_media': ['css/index.css', 'css/tokens/primitiver.css'],
    'undantag_important': ['css/bas/reset.css'],
    'undantag_matchmedia': ['js/karna/skarm.js', 'js/karna/rorelse.js'],
    'skarm_kalla': 'css/index.css',
    'brytpunkt_folj': ['js/karna/skarm.js', 'css/tokens/primitiver.css'],
    'komponent_js': 'js/komponenter/{namn}.js',
    'komponent_css': 'css/komponenter/{namn}.css',
    'komponent_uteslut': [],
    'huvud': 'js/huvud.js',
    'huvud_import': r"from '\./komponenter/([\w-]+)\.js'",
    'css_inkoppling': 'css/index.css',
}


def ladda_konfig():
    konfig = dict(STANDARD)
    fil = ROT / 'verktyg/bxyz.json'
    if fil.exists():
        import json
        konfig.update(json.loads(fil.read_text(encoding='utf-8')))
    return konfig


K = ladda_konfig()
FARG = sys.stdout.isatty()
MANADER = ('jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec')


def ton(kod, text):
    return f'\033[{kod}m{text}\033[0m' if FARG else text


ROD = lambda t: ton('31', t)
GUL = lambda t: ton('33', t)
GRON = lambda t: ton('32', t)
DOV = lambda t: ton('2', t)
FET = lambda t: ton('1', t)


@dataclass
class Fynd:
    regel: str
    niva: str
    fil: Path
    rad: int
    text: str
    fore: str = ''
    efter: Optional[str] = None
    forklaring: str = ''
    atgard: Optional[Callable[[], str]] = None
    visning: str = ''

    @property
    def kan_rattas(self):
        return self.efter is not None or self.atgard is not None

    @property
    def plats(self):
        relativ = self.fil.relative_to(ROT)
        return f'{relativ}:{self.rad}' if self.rad else str(relativ)

    @property
    def nyckel(self):
        return (self.regel, str(self.fil), self.fore.strip() or self.text)


def las(fil):
    return fil.read_text(encoding='utf-8')


def skriv(fil, text):
    fil.write_text(text, encoding='utf-8')


def rader(fil):
    return las(fil).split('\n')


def filer(monster_lista):
    sedda = set()
    for monster in monster_lista:
        for fil in sorted(ROT.glob(monster)):
            delar = fil.relative_to(ROT).parts
            if fil.is_file() and fil not in sedda and delar[0] not in {'ut', 'node_modules', '.git', '_original'}:
                sedda.add(fil)
                yield fil


def mallfiler():
    yield from filer(K['mallar'])


def komponentfiler():
    monster = K['komponent_js'].replace('{namn}', '*')
    prefix, suffix = K['komponent_js'].split('{namn}')
    ut = {}
    for fil in sorted(ROT.glob(monster)):
        relativ_ = str(fil.relative_to(ROT))
        namn = relativ_[len(prefix):len(relativ_) - len(suffix)]
        if any(fil.match(u) for u in K['komponent_uteslut']):
            continue
        ut[namn] = fil
    return ut


def relativ(fil):
    return str(fil.relative_to(ROT))


class System:
    def __init__(self):
        primitiver = las(ROT / K['primitiver'])
        self.u = self._u(primitiver)
        self.tau = self._tal(primitiver, r'--tau:\s*([\d.]+)ms', 120.0)
        self.ratio_type = self._tal(primitiver, r'--ratio-type:\s*([\d.]+)', 1.4)
        self.ratio_rubrik = self._tal(primitiver, r'--ratio-type-rubrik:\s*([\d.]+)', 1.1)
        self.ratio_space = self._tal(primitiver, r'--ratio-space:\s*([\d.]+)', 0.25)
        self.namngivna = {
            '--u': self.u,
            '--margin': self.u * self.ratio_space * 2,
            '--gutter': self.u * self.ratio_space,
            '--baseline': self.u / 4,
        }
        self.baslinje = self.u / 4
        self.stroke = self.u / 16
        self.palett = self._palett()
        hojder = {
            'fot': self.baslinje * 2,
            'brod': self.baslinje * 3,
            'rubrik': self.u,
            'display': self.u * 2,
        }
        self.typ_hojd = {f'--typ-{namn}-hojd': varde for namn, varde in hojder.items()}
        self.typ_storlek = {
            f'--typ-{namn}': varde / (self.ratio_type if namn in {'fot', 'brod'} else self.ratio_rubrik)
            for namn, varde in hojder.items()
        }

    @staticmethod
    def _tal(text, monster, standard):
        traff = re.search(monster, text)
        return float(traff.group(1)) if traff else standard

    @staticmethod
    def _u(text):
        traff = re.search(r'--u:\s*([^;]+);', text)
        if not traff:
            return 36.0
        varden = re.findall(r'([\d.]+)(rem|px)', traff.group(1))
        if not varden:
            return 36.0
        tal, enhet = varden[-1]
        return float(tal) * (16 if enhet == 'rem' else 1)

    @staticmethod
    def _palett():
        fil = ROT / K['roller']
        if not fil.exists():
            return {}
        return {
            normalisera_hex(hexkod): namn
            for namn, hexkod in re.findall(r'(--palett-[\w-]+):\s*(#[0-9a-fA-F]{3,8})\s*;', las(fil))
        }


def normalisera_hex(kod):
    kod = kod.lower().lstrip('#')
    if len(kod) in (3, 4):
        kod = ''.join(tecken * 2 for tecken in kod)
    return '#' + kod


def gange(token, antal):
    if antal == 1:
        return f'var({token})'
    text = f'{antal:g}'
    return f'calc(var({token}) * {text})'


LANGD = re.compile(r'(?<![\w.#$-])(-?\d*\.?\d+)(px|pt|rem|em)(?![\w-])')
TID = re.compile(r'(?<![\w.#$-])(\d*\.?\d+)(ms|s)(?![\w-])')
VIEWPORT = re.compile(r'(?<![\w.#$-])(\d*\.?\d+)(dvw|dvh|svw|svh|lvw|lvh|vw|vh|vmin|vmax)(?![\w-])')
HEX = re.compile(r'#[0-9a-fA-F]{3,8}(?![\w-])')


def egenskap_i(rad):
    traff = re.match(r'\s*(--?[\w-]+|[a-z-]+)\s*:', rad)
    return traff.group(1) if traff else ''


def harled_langd(system, px, egenskap):
    tecken = -1 if px < 0 else 1
    px = abs(px)
    if egenskap == 'font-size':
        token, varde = min(system.typ_storlek.items(), key=lambda par: abs(par[1] - px))
        return f'var({token})', varde, 'närmaste typstorlek'
    if egenskap == 'line-height':
        token, varde = min(system.typ_hojd.items(), key=lambda par: abs(par[1] - px))
        return f'var({token})', varde, 'närmaste radhöjd'
    streckig = any(del_ in egenskap for del_ in ('border', 'outline', 'stroke', 'shadow')) or px < system.baslinje / 2
    if streckig:
        antal = max(1, round(px / system.stroke))
        uttryck, varde, grund = gange('--stroke', antal * tecken), antal * system.stroke, f'{antal} × stroke'
    else:
        antal = max(1, int(px // system.baslinje))
        varde = antal * system.baslinje
        namn = next((n for n, v in system.namngivna.items() if abs(v - varde) < 0.01), None)
        if namn:
            return gange(namn, tecken), varde * tecken, f'= {namn}, snappat nedåt'
        if antal % 4 == 0:
            uttryck = gange('--u', (antal // 4) * tecken)
            grund = f'{antal // 4} × u'
        else:
            uttryck = gange('--baseline', antal * tecken)
            grund = f'{antal} × baslinje, snappat nedåt'
        varde = antal * system.baslinje
    return uttryck, varde * tecken, grund


def harled_tid(system, ms):
    antal = ms / system.tau
    halvor = max(0.5, round(antal * 2) / 2)
    namngivna = {0.5: 'var(--dur-half)', 1: 'var(--dur-1)', 2: 'var(--dur-2)', 3: 'var(--dur-3)', 4: 'var(--dur-4)'}
    uttryck = namngivna.get(halvor, f'calc(var(--tau) * {halvor:g})')
    return uttryck, halvor * system.tau, f'{halvor:g} × tau'


def till_px(tal, enhet):
    return {'px': tal, 'pt': tal * 4 / 3, 'rem': tal * 16, 'em': tal * 16}[enhet]


PRINCIP_LANGD = (
    'principerna §1–2: det finns en atom, --u. varje mått är en funktion av den, '
    'så att hela kompositionen skalas när --u ändras. en rå längd står utanför systemet '
    'och följer inte med vid omskalning, och den syns inte i överlägget.'
)
PRINCIP_TID = (
    'principerna §5: att flytta en --u tar en --tau. varje varaktighet är ett helt tal '
    'eller en ren bråkdel av --tau, så att rörelsen följer avståndet och minskad rörelse '
    '(--tau: 0ms) stoppar allt med en rad.'
)


def granska_css(system, fynd):
    for fil in filer(K['css']):
        namn = relativ(fil)
        undantag_langd = namn in K['undantag_langd']
        lista = rader(fil)
        for nr, rad in enumerate(lista, 1):
            if nr == 1 and '/*' in rad:
                continue
            kod = rad.split('/*')[0]
            ar_regel = kod.lstrip().startswith(('@media', '@import'))
            egenskap = egenskap_i(kod)

            if not undantag_langd and not ar_regel:
                ny = kod
                delar = []
                for traff in LANGD.finditer(kod):
                    tal, enhet = float(traff.group(1)), traff.group(2)
                    if tal == 0:
                        continue
                    px = till_px(tal, enhet)
                    uttryck, varde, grund = harled_langd(system, px, egenskap)
                    delar.append((traff.group(0), uttryck, px, varde, grund, 'px'))
                for traff in TID.finditer(kod):
                    tal, enhet = float(traff.group(1)), traff.group(2)
                    if tal == 0:
                        continue
                    ms = tal if enhet == 'ms' else tal * 1000
                    uttryck, varde, grund = harled_tid(system, ms)
                    delar.append((traff.group(0), uttryck, ms, varde, grund, 'ms'))
                if delar:
                    for gammal, uttryck, *_ in delar:
                        ny = re.sub(r'(?<![\w.#$-])' + re.escape(gammal) + r'(?![\w-])', uttryck, ny, count=1)
                    rapport = '\n'.join(
                        f'    {gammal} → {uttryck}   {grund}: {varde:.2f}{enhet} (var {fore:.2f}{enhet})'
                        for gammal, uttryck, fore, varde, grund, enhet in delar
                    )
                    rapport += f'\n    räknat vid --u {system.u:g}px (största värdet), --tau {system.tau:g}ms'
                    alternativ = alternativ_for(system, delar)
                    fynd.append(Fynd(
                        'rå-längd', 'fel', fil, nr,
                        'rå längd eller tid, härled från --u / --tau',
                        rad, ny + rad[len(kod):],
                        ('\n'.join(sorted({PRINCIP_LANGD if d[5] == 'px' else PRINCIP_TID for d in delar})) + '\n')
                        + f'härledning:\n{rapport}\n'
                        f'mellanrum snappas nedåt (hellre tätare än överflöd), typ till närmaste baslinje.\n'
                        f'{alternativ}'
                        f'n lämnar värdet och skriver det som eskalering i rapporten.',
                    ))

            if namn == K['primitiver']:
                for traff in re.finditer(r'(?<![\w.#$-])(\d*\.?\d+)(px|pt)(?![\w-])', kod):
                    rem = till_px(float(traff.group(1)), traff.group(2)) / 16
                    ny = kod.replace(traff.group(0), f'{rem:g}rem', 1)
                    fynd.append(Fynd(
                        'px-primitiv', 'fel', fil, nr, 'px/pt i primitiv, skriv rem',
                        rad, ny + rad[len(kod):],
                        'principerna §0: primitiver skrivs i rem, %, dvw eller dvh. px följer inte '
                        'användarens textstorlek. 16px = 1rem.',
                    ))

            if not undantag_langd and not ar_regel and VIEWPORT.search(kod):
                fynd.append(Fynd(
                    'viewport-enhet', 'fel', fil, nr, 'viewport-enhet utanför primitiver',
                    rad, None,
                    'fältet är viewporten, men det definieras en gång: --falt-inline (100dvw) och '
                    '--falt-block (100dvh). använd dem, t.ex. calc(var(--falt-block) - var(--u)).',
                ))

            if namn != K['roller'] and ':' in kod:
                for traff in HEX.finditer(kod.split(':', 1)[1]):
                    fynd.append(hex_fynd(system, fil, nr, rad, traff.group(0)))

            if namn not in K['undantag_media'] and re.search(r'@media[^{]*(width|height|orientation)', kod):
                fynd.append(media_fynd(fil, nr, rad))

            if namn not in K['undantag_important'] and '!important' in kod:
                fynd.append(Fynd(
                    'important', 'varning', fil, nr, '!important', rad, None,
                    'lagerordningen (reset, tokens, bas, layout, komponenter, skarm, verktyg, dev) avgör '
                    'redan vem som vinner. !important vänder ordningen för lager och gör det svårt '
                    'att se varför en regel gäller. flytta regeln till ett senare lager i stället.',
                ))

            if nr > 1 and '/*' in rad:
                fynd.append(kommentar_fynd(fil, nr, rad, rad.strip().startswith('/*') and rad.rstrip().endswith('*/')))

        balans = las(fil).count('{') - las(fil).count('}')
        if balans:
            fynd.append(Fynd(
                'klamrar', 'fel', fil, 0, f'{abs(balans)} {"{ för mycket" if balans > 0 else "} för mycket"}',
                '', None, 'filen har inte lika många { som }. allt efter felet tolkas fel av webbläsaren.',
            ))


def alternativ_for(system, delar):
    rader_ = []
    for _gammal, _uttryck, fore, _varde, grund, enhet in delar:
        if enhet == 'px' and 'baslinje' in grund:
            upp = int(abs(fore) // system.baslinje) + 1
            rader_.append(f'    uppåt i stället: {gange("--baseline", upp)} = {upp * system.baslinje:.2f}px')
    return ('alternativ:\n' + '\n'.join(rader_) + '\n') if rader_ else ''


def hex_fynd(system, fil, nr, rad, kod):
    normal = normalisera_hex(kod)
    roller = ROT / K['roller']
    if normal in system.palett:
        token = system.palett[normal]
        return Fynd(
            'hex', 'fel', fil, nr, f'hex-färg, {token} har samma värde', rad, rad.replace(kod, f'var({token})', 1),
            'färg bor i tokens/roller.css (03 §4: rå palett → roller → per projekt). '
            f'{kod} finns redan som {token}.',
        )
    befintliga = [int(n) for n in re.findall(r'--palett-ny-(\d+)', las(roller))] if roller.exists() else []
    token = f'--palett-ny-{max(befintliga, default=0) + 1}'

    def lagg_till():
        text = las(roller)
        sista = [m.end() for m in re.finditer(r'\n\s*--palett-[\w-]+:[^;]*;', text)]
        if not sista:
            return 'hittade ingen --palett- i roller.css'
        skriv(roller, text[:sista[-1]] + f'\n  {token}: {normal};' + text[sista[-1]:])
        lista = rader(fil)
        lista[nr - 1] = lista[nr - 1].replace(kod, f'var({token})', 1)
        skriv(fil, '\n'.join(lista))
        return f'{token}: {normal} i roller.css, raden använder var({token})'

    return Fynd(
        'hex', 'fel', fil, nr, 'hex-färg utanför tokens/roller.css', rad, None,
        'färg bor i tokens/roller.css, det enda stället med hex. y lägger till '
        f'{token}: {normal} i paletten och byter raden till var({token}). döp gärna om token efteråt.',
        lagg_till, f'    + roller.css  {token}: {normal};\n    - {rad.strip()}\n    + {rad.replace(kod, f"var({token})", 1).strip()}',
    )


def skarmfiler():
    kalla = ROT / K['skarm_kalla']
    if not kalla.exists():
        return {}
    text = las(kalla)
    karta = {}
    for fil_, fraga in re.findall(r'@import\s+url\("(skarm/[\w-]+\.css)"\)\s*layer\(skarm\)\s*([^;]+);', text):
        karta[normalisera_fraga(fraga)] = kalla.parent / fil_
    for fil_, fraga in re.findall(r"\{\{\s*'(bxyz-skarm-[\w-]+\.css)'\s*\|\s*asset_url\s*\}\}\"\s+media=\"([^\"]+)\"", text):
        karta[normalisera_fraga(fraga)] = ROT / 'assets' / fil_
    return karta


def normalisera_fraga(fraga):
    return re.sub(r'\s+', ' ', fraga.strip().lower()).replace('( ', '(').replace(' )', ')')


def media_fynd(fil, nr, rad):
    text = las(fil)
    lista = text.split('\n')
    start = sum(len(r) + 1 for r in lista[:nr - 1])
    oppna = text.find('{', start)
    traff = re.search(r'@media\s+([^{]+)\{', text[start:oppna + 1])
    fraga = normalisera_fraga(traff.group(1)) if traff else ''
    djup, slut = 0, -1
    for i in range(oppna, len(text)):
        if text[i] == '{':
            djup += 1
        elif text[i] == '}':
            djup -= 1
            if djup == 0:
                slut = i
                break
    mal = skarmfiler().get(fraga)
    tabell = ' · '.join(f'{f} → {relativ(m)}' for f, m in skarmfiler().items())
    if not mal or slut < 0:
        return Fynd(
            'skarmfraga', 'fel', fil, nr, 'skärmfråga i komponentfil', rad, None,
            f'skärmregler bor i egna skärmfiler, frågan står där de laddas ({K["skarm_kalla"]}). {tabell}.\n'
            f'frågan "{fraga}" motsvarar ingen av de fyra skärmfilerna, så den kan inte flyttas automatiskt. '
            'skriv om den som en av dem, eller lägg den i tokens om den bara byter --u / --cols.',
        )
    inre = text[oppna + 1:slut]
    flytt = textwrap.dedent(inre.strip('\n')).strip('\n')

    def flytta():
        kalla = las(fil)
        ny_kalla = kalla[:start] + kalla[slut + 1:].lstrip('\n')
        ny_kalla = re.sub(r'\n{3,}', '\n\n', ny_kalla)
        skriv(fil, re.sub(r'\n\s*\n(\}\s*)$', r'\n\1', ny_kalla))
        befintligt = las(mal).rstrip('\n')
        if re.match(r'\s*(/\*.*?\*/\s*)?@layer\s+[\w-]+\s*\{', befintligt, re.S) and befintligt.endswith('}'):
            inre_text = textwrap.indent(flytt, '  ')
            skriv(mal, befintligt[:-1].rstrip('\n') + '\n\n' + inre_text + '\n}\n')
        else:
            skriv(mal, befintligt + '\n\n' + flytt + '\n')
        return f'flyttade blocket till {relativ(mal)}'

    return Fynd(
        'skarmfraga', 'fel', fil, nr, f'skärmfråga i komponentfil, hör hemma i {relativ(mal)}', rad, None,
        f'skärmregler bor i egna skärmfiler ({tabell}). y flyttar innehållet i blocket utan @media-raden '
        f'till {relativ(mal)}. obs: skarm-lagret ligger efter komponenter, så regeln väger tyngre där än förut.',
        flytta, f'    - {relativ(fil)} rad {nr}–{text[:slut].count(chr(10)) + 1}\n    + {relativ(mal)}:\n'
        + textwrap.indent(flytt, '      '),
    )


def kommentar_fynd(fil, nr, rad, hel_rad):
    if not hel_rad:
        return Fynd(
            'kommentar', 'varning', fil, nr, 'kommentar i kod', rad, None,
            'FR03: koden bär betydelsen genom namn, förklaringar bor i docs/. '
            'den här kommentaren delar rad med kod eller spänner flera rader, flytta den för hand.',
        )
    docs = ROT / 'docs/kommentarer.md'

    def flytta():
        text = rad.strip().removeprefix('//').removeprefix('/*').removesuffix('*/').strip()
        docs.parent.mkdir(parents=True, exist_ok=True)
        befintligt = las(docs) if docs.exists() else '# kommentarer flyttade ur koden\n\n'
        skriv(docs, befintligt + f'- `{relativ(fil)}:{nr}` {text}\n')
        lista = rader(fil)
        del lista[nr - 1]
        skriv(fil, '\n'.join(lista))
        return 'flyttade kommentaren till docs/kommentarer.md'

    return Fynd(
        'kommentar', 'varning', fil, nr, 'kommentar i kod', rad, None,
        'FR03: koden bär betydelsen genom namn, förklaringar bor i docs/. '
        'y flyttar texten till docs/kommentarer.md med fil och rad, och tar bort raden.',
        flytta, f'    - {rad.strip()}\n    + docs/kommentarer.md',
    )


def granska_js(fynd):
    nod = shutil.which('node')
    for fil in filer(K['js']):
        namn = relativ(fil)
        lista = rader(fil)
        for nr, rad in enumerate(lista, 1):
            if nr == 1:
                continue
            if 'matchMedia' in rad and namn not in K['undantag_matchmedia']:
                fynd.append(Fynd(
                    'matchmedia', 'fel', fil, nr, 'matchMedia utanför karna/skarm.js', rad, None,
                    'skärmen bestäms på ett ställe. en komponent som bara ska gälla vissa skärmar '
                    "deklarerar skarmar: ['skrivbord'] och registret startar och stoppar den. "
                    'behöver koden veta skärmen just nu: import { lasSkarm } från ../karna/skarm.js.',
                ))
            if re.search(r"['\"`][^'\"`]*\dpx", rad):
                fynd.append(Fynd(
                    'px-i-js', 'fel', fil, nr, 'px skrivs från js', rad, None,
                    'AM01: js äger beteende, css äger mått. sätt ett tillstånd (dataset) eller ett '
                    'enhetslöst tal (--rader: 3) och låt css räkna längden.',
                ))
            if re.search(r'window\.[A-Za-z_$][\w$]*\s*=(?!=)', rad):
                fynd.append(Fynd(
                    'global', 'fel', fil, nr, 'global på window', rad, None,
                    'AM05: tydlig ägare, inga läckande globaler. exportera från en modul och importera där det behövs.',
                ))
            if re.match(r'\s*//', rad):
                fynd.append(kommentar_fynd(fil, nr, rad, True))
            if re.search(r'(^|[^\w.$-])var\s+[A-Za-z_$]', rad):
                fynd.append(Fynd(
                    'var', 'varning', fil, nr, 'var', rad, re.sub(r'\bvar\b', 'let', rad, count=1),
                    'var har funktionsomfång och lyfts, let och const har blockomfång. '
                    'y byter till let. blir värdet aldrig omtilldelat, skriv const.',
                ))
            if 'console.log' in rad:
                hel = re.match(r'\s*console\.log\(.*\);?\s*$', rad)
                fynd.append(Fynd(
                    'console', 'varning', fil, nr, 'console.log kvar', rad, '' if hel else None,
                    'loggning från felsökning. y tar bort raden.' if hel else 'loggningen delar rad med annan kod, ta bort den för hand.',
                ))
        if nod and namn.endswith('.js'):
            resultat = subprocess.run(
                [nod, '--input-type=module', '--check'], input=las(fil), capture_output=True, text=True,
            )
            if resultat.returncode != 0:
                felrad = next((r for r in resultat.stderr.splitlines() if 'Error' in r), resultat.stderr.strip())
                radnr = re.search(r'\[stdin\]:(\d+)', resultat.stderr)
                fynd.append(Fynd(
                    'syntax', 'fel', fil, int(radnr.group(1)) if radnr else 0, f'syntaxfel: {felrad}', '', None,
                    'node kan inte tolka filen. modulen laddas inte alls och allt som importerar den slutar fungera.\n'
                    + resultat.stderr.strip(),
                ))


class Mall(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.taggar = []

    def handle_starttag(self, tagg, attribut):
        self.taggar.append((tagg, dict(attribut), self.getpos()[0]))

    handle_startendtag = handle_starttag


def lagg_till_attribut(rad, tagg, attribut):
    return re.sub(rf'<{tagg}(?=[\s>/])', f'<{tagg} {attribut}', rad, count=1)


def granska_mallar(fynd):
    for fil in mallfiler():
        if fil.suffix != '.html':
            continue
        tolk = Mall()
        tolk.feed(las(fil))
        lista = rader(fil)
        idn = {}
        for tagg, attribut, nr in tolk.taggar:
            if 'id' in attribut:
                idn.setdefault(attribut['id'], []).append(nr)
        for id_, platser in idn.items():
            if len(platser) > 1:
                fynd.append(Fynd(
                    'dubbelt-id', 'fel', fil, platser[1], f'id="{id_}" finns {len(platser)} gånger (rad {", ".join(map(str, platser))})',
                    lista[platser[1] - 1], None,
                    'ett id får bara finnas en gång per sida. aria-controls, aria-labelledby och #länkar '
                    'pekar annars på fel element. byt namn på det ena.',
                ))
        for tagg, attribut, nr in tolk.taggar:
            rad = lista[nr - 1]
            if tagg == 'img' and 'alt' not in attribut:
                fynd.append(Fynd(
                    'alt', 'fel', fil, nr, '<img> utan alt', rad, lagg_till_attribut(rad, 'img', 'alt=""'),
                    'utan alt läser skärmläsare upp filnamnet. alt="" betyder dekorativ bild. '
                    'bär bilden innehåll, skriv vad den visar i stället.',
                ))
            if tagg == 'button' and 'type' not in attribut:
                fynd.append(Fynd(
                    'button-type', 'fel', fil, nr, '<button> utan type', rad, lagg_till_attribut(rad, 'button', 'type="button"'),
                    'en knapp utan type är type="submit" och skickar närmaste formulär. y lägger till type="button".',
                ))
            for namn in ('aria-controls', 'aria-labelledby', 'aria-describedby'):
                for mal in (attribut.get(namn) or '').split():
                    if mal not in idn:
                        fynd.append(Fynd(
                            'aria-mal', 'fel', fil, nr, f'{namn}="{mal}" pekar på ett id som inte finns', rad, None,
                            'aria-relationen är bruten, så hjälpmedel kan inte koppla ihop elementen. '
                            f'ge målet id="{mal}" eller rätta värdet.',
                        ))


def importerade():
    huvud = ROT / K['huvud']
    return set(re.findall(K['huvud_import'], las(huvud))) if huvud.exists() else set()


def kor_komponent(handling, namn):
    resultat = subprocess.run(
        ['bash', str(ROT / 'verktyg/komponent.sh'), handling, namn], capture_output=True, text=True, cwd=ROT,
    )
    return (resultat.stdout or resultat.stderr).strip().splitlines()[0]


def granska_kontrakt(fynd):
    inkopplade = importerade()
    komponenter = komponentfiler()
    hanterare = {}
    for namn, fil in komponenter.items():
        for nyckel in re.findall(r"'([\w-]+/[\w-]+)'\s*:", las(fil)):
            hanterare[nyckel] = namn

    sedda = set()
    for fil in mallfiler():
        for nr, rad in enumerate(rader(fil), 1):
            for lista_ in re.findall(r'data-komponent="([^"]*)"', rad):
                for namn in lista_.split():
                    if namn in sedda:
                        continue
                    sedda.add(namn)
                    if namn not in komponenter:
                        fynd.append(Fynd(
                            'okand-komponent', 'fel', fil, nr, f'data-komponent="{namn}" har ingen {K["komponent_js"].format(namn=namn)}', rad, None,
                            f'markupen ber om en komponent som inte finns. y skapar {K["komponent_js"].format(namn=namn)} och '
                            f'{K["komponent_css"].format(namn=namn)} från mallen och kopplar in dem.',
                            lambda n=namn: kor_komponent('ny', n),
                        ))
                    elif namn not in inkopplade:
                        fynd.append(Fynd(
                            'urkopplad', 'fel', fil, nr, f'{namn} används i markup men är urkopplad', rad, None,
                            f'filen finns men importeras inte i {K["huvud"]}. y kör komponent.sh pa {namn}.',
                            lambda n=namn: kor_komponent('pa', n),
                        ))
            for nyckel in re.findall(r'data-atgard="([^"]*)"', rad):
                if nyckel in hanterare:
                    continue
                nara = difflib.get_close_matches(nyckel, list(hanterare), n=1, cutoff=0.6)
                fynd.append(Fynd(
                    'okand-atgard', 'fel', fil, nr, f'data-atgard="{nyckel}" har ingen hanterare', rad,
                    rad.replace(f'data-atgard="{nyckel}"', f'data-atgard="{nara[0]}"', 1) if nara else None,
                    'åtgärder heter komponent/verb och måste finnas i komponentens atgarder.\n'
                    + (f'närmast är {nara[0]}. y byter till den.\n' if nara else '')
                    + 'kända: ' + (', '.join(sorted(hanterare)) or 'inga'),
                ))

    for namn in sorted(set(komponenter) - inkopplade):
        fynd.append(Fynd(
            'vilande', 'varning', komponenter[namn], 0, f'{namn} är vilande (inte inkopplad)', '', None,
            f'filerna finns men komponenten är urkopplad. det kan vara meningen. y kopplar in den med komponent.sh pa {namn}.',
            lambda n=namn: kor_komponent('pa', n),
        ))
    for namn in sorted(komponenter):
        css = ROT / K['komponent_css'].format(namn=namn)
        if not css.exists():
            def skapa(n=namn, c=css):
                c.write_text(f'/* BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz */\n', encoding='utf-8')
                return kor_komponent('pa', n) + f', skapade {relativ(c)}'
            fynd.append(Fynd(
                'saknar-css', 'varning', komponenter[namn], 0, f'{namn} har ingen {relativ(css)}', '', None,
                'varje komponent har en js- och en css-fil med samma namn, så att den går att hitta och koppla ur som en del. '
                'y skapar en tom css-fil och kopplar in den.', skapa,
            ))


def brytpunkter(fil):
    return sorted({float(v) for v in re.findall(r'min-width:\s*([\d.]+)rem', las(fil))}) if fil.exists() else []


def granska_brytpunkter(fynd):
    kalla = brytpunkter(ROT / K['skarm_kalla'])
    for namn in K['brytpunkt_folj']:
        fil = ROT / namn
        varden = brytpunkter(fil)
        if not fil.exists() or varden == kalla:
            continue
        rattbar = len(varden) == len(kalla)

        def ratta(f=fil, fran=varden, till=kalla):
            text = las(f)
            for gammal, ny in zip(fran, till):
                text = re.sub(rf'(min-width:\s*){gammal:g}rem', rf'\g<1>{ny:g}rem', text)
            skriv(f, text)
            return f'{relativ(f)} använder nu {", ".join(f"{v:g}rem" for v in till)}'

        fynd.append(Fynd(
            'brytpunkter', 'fel', fil, 0,
            f'brytpunkter {", ".join(f"{v:g}" for v in varden)} skiljer sig från {K["skarm_kalla"]} ({", ".join(f"{v:g}" for v in kalla)})',
            '', None,
            'snitten skrivs på tre ställen och måste vara lika, annars säger js en skärm och css en annan. '
            f'{K["skarm_kalla"]} är källan.' + (' y skriver källans värden hit.' if rattbar else ' antalet skiljer sig, rätta för hand.'),
            ratta if rattbar else None,
        ))


def granska_allt():
    system = System()
    fynd = []
    granska_css(system, fynd)
    granska_js(fynd)
    granska_mallar(fynd)
    granska_kontrakt(fynd)
    granska_brytpunkter(fynd)
    return fynd


def tillampa(fynd):
    if fynd.atgard:
        return fynd.atgard()
    lista = rader(fynd.fil)
    if lista[fynd.rad - 1] != fynd.fore:
        return None
    if fynd.efter == '':
        del lista[fynd.rad - 1]
    else:
        lista[fynd.rad - 1] = fynd.efter
    skriv(fynd.fil, '\n'.join(lista))
    if fynd.efter == '':
        return f'tog bort `{fynd.fore.strip()}`'
    return f'`{fynd.fore.strip()}` → `{fynd.efter.strip()}`'


def visa(fynd, index, totalt):
    niva = ROD('FEL') if fynd.niva == 'fel' else GUL('varning')
    print(f'\n{DOV(f"[{index}/{totalt}]")} {niva}  {FET(fynd.plats)}  {fynd.text}')
    if fynd.visning:
        print(fynd.visning)
    elif fynd.efter is not None:
        print(ROD(f'    - {fynd.fore.strip()}'))
        print(GRON(f'    + {fynd.efter.strip()}') if fynd.efter else GRON('    + (raden tas bort)'))
    elif fynd.fore:
        print(DOV(f'      {fynd.fore.strip()}'))
    if fynd.atgard and not fynd.visning:
        print(GRON('    → går att rätta, ? visar hur'))


def fraga(fynd):
    val = '[y/n/?/q]' if fynd.kan_rattas else '[n/?/q]'
    while True:
        try:
            svar = input(f'  {"rätta" if fynd.kan_rattas else "lämna"}? {val} ').strip().lower()
        except EOFError:
            return 'q'
        if svar == '?':
            print(textwrap.indent(fynd.forklaring.strip(), '  │ '))
            continue
        if svar in {'y', 'j', 'ja'} and fynd.kan_rattas:
            return 'y'
        if svar in {'n', 'nej', ''}:
            return 'n'
        if svar == 'q':
            return 'q'


def cell(text):
    return text.replace('|', '\\|').replace('\n', ' ')


def skriv_rapport(rattade, lamnade, oppna):
    idag = date.today()
    mapp = ROT / 'dev/audit'
    mapp.mkdir(parents=True, exist_ok=True)
    bas = f'audit-{idag.day:02d}{MANADER[idag.month - 1]}'
    fil = mapp / f'{bas}.md'
    nummer = 2
    while fil.exists():
        fil = mapp / f'{bas}-{nummer}.md'
        nummer += 1
    del_ = [
        '<!-- BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz -->', '',
        f'# granskning — {idag.isoformat()}', '',
        f'- rättat: {len(rattade)}', f'- lämnat (eskalerat): {len(lamnade)}', f'- ej genomgånget: {len(oppna)}', '',
    ]
    if rattade:
        del_ += ['## rättat', '', '| plats | regel | åtgärd |', '|---|---|---|']
        del_ += [f'| {f.plats} | {f.regel} | {cell(beskrivning)} |' for f, beskrivning in rattade] + ['']
    if lamnade or oppna:
        del_ += ['## eskalerat', '', '| plats | nivå | regel | vad |', '|---|---|---|---|']
        del_ += [f'| {f.plats} | {f.niva} | {f.regel} | {cell(f.text)} |' for f in lamnade + oppna] + ['']
    skriv(fil, '\n'.join(del_))
    return fil


def main():
    tolk = argparse.ArgumentParser(description='granskar projektet mot BXYZ-reglerna. y rättar, n lämnar, ? förklarar.')
    tolk.add_argument('--rapport', action='store_true', help='rätta inget, lista fynden och skriv rapporten')
    tolk.add_argument('--ingen-fil', action='store_true', help='skriv ingen rapportfil i dev/audit/')
    val = tolk.parse_args()

    if not (ROT / K['primitiver']).exists():
        print(f'hittar inte {K["primitiver"]}. kör från ett bxyz-projekt.')
        return 1

    beslutade = set()
    rattade: List[Tuple[Fynd, str]] = []
    lamnade: List[Fynd] = []
    fynd = granska_allt()
    interaktiv = sys.stdin.isatty() and not val.rapport
    fel = sum(1 for f in fynd if f.niva == 'fel')
    print(FET(f'granska · {len(fynd)} fynd, {fel} fel, {sum(1 for f in fynd if f.kan_rattas)} kan rättas'))

    if not interaktiv:
        for i, f in enumerate(fynd, 1):
            visa(f, i, len(fynd))
        if not val.ingen_fil:
            rapport = skriv_rapport([], [], fynd)
            print(f'\nrapport: {relativ(rapport)}')
        return 1 if fel else 0

    avbrutet = False
    while not avbrutet:
        kvar = [f for f in fynd if f.nyckel not in beslutade]
        if not kvar:
            break
        f = kvar[0]
        visa(f, len(beslutade) + 1, len(beslutade) + len(kvar))
        svar = fraga(f)
        if svar == 'q':
            avbrutet = True
            break
        beslutade.add(f.nyckel)
        if svar == 'y':
            beskrivning = tillampa(f)
            if beskrivning is None:
                print(GUL('  raden har ändrats sedan granskningen, hoppar över'))
                lamnade.append(f)
            else:
                print(GRON(f'  ✓ {beskrivning}'))
                rattade.append((f, beskrivning))
            fynd = granska_allt()
        else:
            lamnade.append(f)

    oppna = [f for f in fynd if f.nyckel not in beslutade]
    rapport = skriv_rapport(rattade, lamnade, oppna)
    print(FET(f'\n{len(rattade)} rättade, {len(lamnade)} lämnade, {len(oppna)} ej genomgångna'))
    print(f'rapport: {relativ(rapport)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
