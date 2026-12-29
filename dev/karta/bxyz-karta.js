// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { lasKarta, arRegistrerad, lasAtgard } from '../../js/karna/register.js';
import { lasSkarm, lasPekare } from '../../js/karna/skarm.js';
import { alla, skapa } from '../../js/karna/dom.js';
import { laggTillVerktyg } from '../pill/bxyz-dev-pill.js';

const rot = document.documentElement;
let panel = null;
let schemalagd = false;

const ord = (text) => (text ?? '').split(/\s+/).filter(Boolean);

function rakna(varden) {
  const antal = new Map();
  varden.forEach((varde) => antal.set(varde, (antal.get(varde) ?? 0) + 1));
  return [...antal.entries()].map(([varde, n]) => `${varde} ${n}`).join(' · ') || '—';
}

function tillstandI(instanser) {
  return instanser.flatMap((el) =>
    [el, ...alla(el, '[data-tillstand]')]
      .map((nod) => nod.dataset.tillstand)
      .filter(Boolean),
  );
}

function avvikelser(karta) {
  const lista = [];
  const okandaKomponenter = new Set(
    alla(document, '[data-komponent]')
      .flatMap((el) => ord(el.dataset.komponent))
      .filter((namn) => !arRegistrerad(namn)),
  );
  okandaKomponenter.forEach((namn) => lista.push(`data-komponent="${namn}" har ingen registrerad komponent`));

  const okandaAtgarder = new Set(
    alla(document, '[data-atgard]')
      .map((el) => el.dataset.atgard ?? '')
      .filter((nyckel) => !lasAtgard(nyckel, { oavsettSkarm: true })),
  );
  okandaAtgarder.forEach((nyckel) => lista.push(`data-atgard="${nyckel}" har ingen hanterare`));

  karta.forEach((post) => {
    if (!post.instanser.length) lista.push(`${post.namn} är registrerad men har inga instanser här`);
    post.atgarder
      .filter((nyckel) => !document.querySelector(`[data-atgard="${CSS.escape(nyckel)}"]`))
      .forEach((nyckel) => lista.push(`${nyckel} används inte på sidan`));
  });
  return lista;
}

function cell(tagg, text) {
  return skapa(tagg, { textContent: text });
}

function rita() {
  schemalagd = false;
  if (!panel || !rot.hasAttribute('data-dev-karta')) return;
  const karta = lasKarta();
  const rader = karta.map((post) => {
    const rad = skapa('tr', {}, [
      cell('td', post.namn),
      cell('td', post.skarmar.length ? post.skarmar.join(' ') : 'alla'),
      cell('td', `${post.monterade} / ${post.instanser.length}`),
      cell('td', rakna(tillstandI(post.instanser))),
      cell('td', post.atgarder.join(' ') || '—'),
    ]);
    rad.dataset.namn = post.namn;
    rad.dataset.aktiv = post.aktiv ? 'ja' : 'nej';
    return rad;
  });
  const fel = avvikelser(karta);
  panel.replaceChildren(
    skapa('h2', { textContent: 'karta' }),
    skapa('p', { textContent: `skärm ${lasSkarm()} · pekare ${lasPekare()}` }),
    skapa('table', {}, [
      skapa('thead', {}, [
        skapa('tr', {}, ['komponent', 'skärmar', 'monterad', 'tillstånd', 'åtgärder'].map((text) => cell('th', text))),
      ]),
      skapa('tbody', {}, rader),
    ]),
    skapa('h3', { textContent: `avvikelser ${fel.length}` }),
    fel.length ? skapa('ul', {}, fel.map((text) => cell('li', text))) : skapa('p', { textContent: 'inga' }),
  );
}

function schemalagg() {
  if (schemalagd) return;
  schemalagd = true;
  requestAnimationFrame(rita);
}

function lyft(namn) {
  alla(document, '[data-dev-lyft]').forEach((el) => el.removeAttribute('data-dev-lyft'));
  if (!namn) return;
  alla(document, `[data-komponent~="${namn}"]`).forEach((el) => el.setAttribute('data-dev-lyft', ''));
}

export function startaKarta() {
  laggTillVerktyg({ namn: 'karta', attribut: 'data-dev-karta', tangent: 'K' });
  panel = skapa('aside', { className: 'bxyz-karta' });
  panel.setAttribute('aria-label', 'karta');
  panel.addEventListener('pointerover', (handelse) => {
    const rad = handelse.target instanceof Element ? handelse.target.closest('tr[data-namn]') : null;
    lyft(rad instanceof HTMLElement ? rad.dataset.namn : null);
  });
  panel.addEventListener('pointerleave', () => lyft(null));
  document.body.append(panel);

  document.addEventListener('dev:vaxel', schemalagg);
  document.addEventListener('skarm:byte', schemalagg);
  new MutationObserver((poster) => {
    if (poster.every((post) => panel?.contains(post.target))) return;
    schemalagg();
  }).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-tillstand', 'data-monterad', 'data-komponent', 'data-atgard'],
  });
}
