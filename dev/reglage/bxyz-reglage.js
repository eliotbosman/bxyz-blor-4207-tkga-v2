// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { lasJson, skrivJson, raderaVarde } from '../../js/karna/lagring.js';
import { teman } from '../../js/karna/tema.js';
import { matLangd, matTid } from '../../js/karna/tokens.js';
import { skapa } from '../../js/karna/dom.js';
import { laggTillVerktyg } from '../pill/bxyz-dev-pill.js';

const rot = document.documentElement;
const lagringsnyckel = 'dev:reglage';

const skjutreglage = Object.freeze([
  { egenskap: '--a', etikett: 'a', min: 0.125, max: 0.5, steg: 0.0625, enhet: 'rem' },
  { egenskap: '--cols', etikett: 'kolumner', min: 1, max: 12, steg: 1, enhet: '' },
  { egenskap: '--tau', etikett: 'tau', min: 0, max: 400, steg: 10, enhet: 'ms' },
]);

const verkningar = Object.freeze([
  { egenskap: '--glod-styrka', etikett: 'glöd', min: 0, max: 1, steg: 0.01, enhet: '' },
  { egenskap: '--korn-styrka', etikett: 'korn', min: 0, max: 0.5, steg: 0.01, enhet: '' },
]);

const palett = Object.freeze([
  { egenskap: '--yta', etikett: 'yta' },
  { egenskap: '--text', etikett: 'text' },
  { egenskap: '--accent', etikett: 'accent' },
  { egenskap: '--band-ett', etikett: 'band 1' },
  { egenskap: '--band-ett-text', etikett: 'text 1' },
  { egenskap: '--band-tva', etikett: 'band 2' },
  { egenskap: '--band-tva-text', etikett: 'text 2' },
  { egenskap: '--band-tre', etikett: 'band 3' },
  { egenskap: '--band-tre-text', etikett: 'text 3' },
]);

const val = Object.freeze([
  { attribut: 'data-tema', etikett: 'tema', varden: teman },
  { attribut: 'data-axel', etikett: 'axel', varden: ['fri', 'x', 'y'] },
  { attribut: 'data-a11y-krom', etikett: 'krom', varden: ['pa', 'av'] },
]);

const avlasning = Object.freeze([
  '--a',
  '--u',
  '--gutter',
  '--margin',
  '--baseline',
  '--col',
  '--stroke',
  '--typ-brod',
  '--typ-brod-hojd',
]);

const ursprung = new Map();
let andringar = {};
let panel = null;

const decimaler = (steg) => (String(steg).split('.')[1] ?? '').length;
const avrunda = (varde, steg) => Number((Math.round(varde / steg) * steg).toFixed(decimaler(steg)));
const remIPx = () => parseFloat(getComputedStyle(rot).fontSize);

function lasNu(post) {
  if (post.enhet === 'rem') return matLangd(post.egenskap) / remIPx();
  if (post.enhet === 'ms') return matTid(post.egenskap);
  return parseFloat(getComputedStyle(rot).getPropertyValue(post.egenskap));
}

function tillampa(nyckel, varde) {
  if (nyckel.startsWith('--')) rot.style.setProperty(nyckel, varde);
  else rot.setAttribute(nyckel, varde);
}

function aterstall() {
  Object.keys(andringar).forEach((nyckel) => {
    if (nyckel.startsWith('--')) rot.style.removeProperty(nyckel);
    else rot.setAttribute(nyckel, ursprung.get(nyckel) ?? '');
  });
  andringar = {};
  raderaVarde(lagringsnyckel);
  bygg();
}

function utdrag() {
  const egenskaper = Object.entries(andringar).filter(([nyckel]) => nyckel.startsWith('--'));
  const attribut = Object.entries(andringar).filter(([nyckel]) => !nyckel.startsWith('--'));
  const css = egenskaper.length
    ? `:root {\n${egenskaper.map(([nyckel, varde]) => `  ${nyckel}: ${varde};`).join('\n')}\n}`
    : '';
  const html = attribut.length
    ? `<html ${attribut.map(([nyckel, varde]) => `${nyckel}="${varde}"`).join(' ')}>`
    : '';
  return [css, html].filter(Boolean).join('\n\n') || 'inga ändringar';
}

function temaUtdrag() {
  const stil = getComputedStyle(rot);
  const namn = teman.includes(rot.dataset.tema) ? rot.dataset.tema : teman[0];
  const rader = [...palett, ...verkningar].map(({ egenskap }) => `  ${egenskap}: ${stil.getPropertyValue(egenskap).trim()};`);
  return `html[data-tema="${namn}"] {\n${rader.join('\n')}\n}`;
}

function visaPalett() {
  const stil = getComputedStyle(rot);
  panel?.querySelectorAll('input[type="color"]').forEach((inmatning) => {
    inmatning.value = stil.getPropertyValue(inmatning.dataset.egenskap).trim();
    const utdata = inmatning.parentElement?.querySelector('output');
    if (utdata) utdata.textContent = inmatning.value;
  });
  const valjare = panel?.querySelector('select[data-attribut="data-tema"]');
  if (valjare) valjare.value = rot.dataset.tema;
}

function skrivAvlasning() {
  if (!panel) return;
  const lista = panel.querySelector('.bxyz-reglage__avlasning');
  if (!lista) return;
  lista.replaceChildren(
    ...avlasning.flatMap((token) => [
      skapa('dt', { textContent: token }),
      skapa('dd', { textContent: `${matLangd(token).toFixed(2)}px` }),
    ]),
  );
  const pre = panel.querySelector('pre');
  if (pre) pre.textContent = utdrag();
}

function radForSkjut(post) {
  const varde = avrunda(lasNu(post), post.steg);
  const inmatning = skapa('input', {
    type: 'range',
    min: String(post.min),
    max: String(post.max),
    step: String(post.steg),
    value: String(varde),
  });
  inmatning.dataset.egenskap = post.egenskap;
  return skapa('label', { className: 'bxyz-reglage__rad' }, [
    skapa('span', { textContent: post.etikett }),
    inmatning,
    skapa('output', { textContent: `${varde}${post.enhet}` }),
  ]);
}

function radForFarg(post) {
  const varde = getComputedStyle(rot).getPropertyValue(post.egenskap).trim();
  const inmatning = skapa('input', { type: 'color', value: varde });
  inmatning.dataset.egenskap = post.egenskap;
  return skapa('label', { className: 'bxyz-reglage__rad' }, [
    skapa('span', { textContent: post.etikett }),
    inmatning,
    skapa('output', { textContent: varde }),
  ]);
}

function radForVal(post) {
  const nu = rot.getAttribute(post.attribut) ?? post.varden[0];
  const valjare = skapa(
    'select',
    {},
    post.varden.map((varde) => skapa('option', { value: varde, textContent: varde, selected: varde === nu })),
  );
  valjare.dataset.attribut = post.attribut;
  return skapa('label', { className: 'bxyz-reglage__rad' }, [
    skapa('span', { textContent: post.etikett }),
    valjare,
    skapa('output', { textContent: '' }),
  ]);
}

function knapp(text, atgard) {
  const el = skapa('button', { type: 'button', textContent: text });
  el.dataset.reglageAtgard = atgard;
  return el;
}

function bygg() {
  if (!panel) return;
  panel.replaceChildren(
    skapa('h2', { textContent: 'reglage' }),
    ...skjutreglage.map(radForSkjut),
    ...val.map(radForVal),
    skapa('details', {}, [
      skapa('summary', { textContent: 'temaverkstad' }),
      ...palett.map(radForFarg),
      ...verkningar.map(radForSkjut),
      skapa('div', { className: 'bxyz-reglage__knappar' }, [knapp('kopiera tema', 'kopiera-tema')]),
    ]),
    skapa('div', { className: 'bxyz-reglage__knappar' }, [
      knapp('spara', 'spara'),
      knapp('kopiera', 'kopiera'),
      knapp('återställ', 'aterstall'),
    ]),
    skapa('p', { className: 'bxyz-reglage__not', textContent: 'sparade värden gäller alla skärmar tills du återställer.' }),
    skapa('pre', { textContent: utdrag() }),
    skapa('h3', { textContent: 'uppmätt' }),
    skapa('dl', { className: 'bxyz-reglage__avlasning' }),
  );
  skrivAvlasning();
}

function vidInmatning(handelse) {
  const mal = handelse.target;
  if (mal instanceof HTMLInputElement && mal.dataset.egenskap) {
    const post = [...skjutreglage, ...verkningar, ...palett].find(({ egenskap }) => egenskap === mal.dataset.egenskap);
    if (!post) return;
    const varde = `${mal.value}${post.enhet ?? ''}`;
    andringar[post.egenskap] = varde;
    tillampa(post.egenskap, varde);
    const utdata = mal.parentElement?.querySelector('output');
    if (utdata) utdata.textContent = varde;
  } else if (mal instanceof HTMLSelectElement && mal.dataset.attribut) {
    andringar[mal.dataset.attribut] = mal.value;
    tillampa(mal.dataset.attribut, mal.value);
  } else {
    return;
  }
  requestAnimationFrame(skrivAvlasning);
}

async function kopiera(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const pre = panel?.querySelector('pre');
    if (!pre) return;
    pre.textContent = text;
    const urval = window.getSelection();
    const omrade = document.createRange();
    omrade.selectNodeContents(pre);
    urval?.removeAllRanges();
    urval?.addRange(omrade);
  }
}

function vidKlick(handelse) {
  const mal = handelse.target instanceof Element ? handelse.target.closest('[data-reglage-atgard]') : null;
  if (!(mal instanceof HTMLElement)) return;
  const atgard = mal.dataset.reglageAtgard;
  if (atgard === 'spara') skrivJson(lagringsnyckel, andringar);
  else if (atgard === 'kopiera') kopiera(utdrag());
  else if (atgard === 'kopiera-tema') kopiera(temaUtdrag());
  else if (atgard === 'aterstall') aterstall();
}

export function startaReglage() {
  laggTillVerktyg({ namn: 'reglage', attribut: 'data-dev-reglage', tangent: 'R' });
  val.forEach(({ attribut }) => ursprung.set(attribut, rot.getAttribute(attribut)));
  andringar = lasJson(lagringsnyckel) ?? {};
  if (!teman.includes(andringar['data-tema'])) delete andringar['data-tema'];
  Object.entries(andringar).forEach(([nyckel, varde]) => tillampa(nyckel, varde));

  panel = skapa('aside', { className: 'bxyz-reglage' });
  panel.setAttribute('aria-label', 'reglage');
  panel.addEventListener('input', vidInmatning);
  panel.addEventListener('click', vidKlick);
  document.body.append(panel);

  new MutationObserver(visaPalett).observe(rot, { attributeFilter: ['data-tema'] });
  document.addEventListener('dev:vaxel', () => {
    if (rot.hasAttribute('data-dev-reglage')) bygg();
  });
  window.addEventListener('resize', () => requestAnimationFrame(skrivAvlasning));
}
