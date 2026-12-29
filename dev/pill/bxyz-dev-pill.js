// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { skapa } from '../../js/karna/dom.js';

const rot = document.documentElement;
const verktyg = [];

export function laggTillVerktyg({ namn, attribut, tangent }) {
  verktyg.push({ namn, attribut, tangent: tangent.toLowerCase() });
}

const arSkrivfalt = (mal) =>
  mal instanceof HTMLElement && (mal.isContentEditable || mal.matches('input, select, textarea'));

function vaxla(rad, attribut) {
  const pa = rot.toggleAttribute(attribut);
  rad.querySelector(`[data-dev-atgard="${attribut}"]`)?.setAttribute('aria-pressed', String(pa));
  document.dispatchEvent(new CustomEvent('dev:vaxel', { detail: { attribut, pa } }));
}

function dolj(rad) {
  verktyg.forEach(({ attribut }) => rot.removeAttribute(attribut));
  rad.hidden = true;
  document.dispatchEvent(new CustomEvent('dev:vaxel', { detail: { attribut: null, pa: false } }));
}

export function startaPill() {
  const knappar = verktyg.map(({ namn, attribut, tangent }) => {
    const knapp = skapa('button', { type: 'button', textContent: namn, title: `shift + ${tangent}` });
    knapp.dataset.devAtgard = attribut;
    knapp.setAttribute('aria-pressed', String(rot.hasAttribute(attribut)));
    return knapp;
  });
  const stang = skapa('button', { type: 'button', textContent: '×' });
  stang.dataset.devAtgard = 'dolj';
  stang.setAttribute('aria-label', 'dölj dev till nästa omladdning');

  const rad = skapa('div', { className: 'bxyz-dev-pill' }, [...knappar, stang]);
  rad.setAttribute('role', 'toolbar');
  rad.setAttribute('aria-label', 'dev');

  rad.addEventListener('click', (handelse) => {
    const knapp = handelse.target instanceof Element ? handelse.target.closest('[data-dev-atgard]') : null;
    if (!(knapp instanceof HTMLElement)) return;
    if (knapp.dataset.devAtgard === 'dolj') dolj(rad);
    else vaxla(rad, knapp.dataset.devAtgard ?? '');
  });

  document.addEventListener('keydown', (handelse) => {
    if (rad.hidden || !handelse.shiftKey || handelse.metaKey || handelse.ctrlKey || handelse.altKey) return;
    if (arSkrivfalt(handelse.target)) return;
    const post = verktyg.find(({ tangent }) => tangent === handelse.key.toLowerCase());
    if (!post) return;
    handelse.preventDefault();
    vaxla(rad, post.attribut);
  });

  document.body.append(rad);
}
