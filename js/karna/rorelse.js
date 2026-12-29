// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { matTid, tolkaTid } from './tokens.js';

const minskad = window.matchMedia('(prefers-reduced-motion: reduce)');

export const arMinskad = () => minskad.matches;

function langstaOvergang(el) {
  const stil = getComputedStyle(el);
  const tider = stil.transitionDuration.split(',').map(tolkaTid);
  const fordrojningar = stil.transitionDelay.split(',').map(tolkaTid);
  return Math.max(0, ...tider.map((tid, i) => tid + (fordrojningar[i] ?? fordrojningar[0] ?? 0)));
}

export function vantaPaOvergang(el, egenskap, klar) {
  let aktiv = true;
  let timer = 0;

  const stad = () => {
    aktiv = false;
    el.removeEventListener('transitionend', vidSlut);
    window.clearTimeout(timer);
  };

  const avsluta = () => {
    if (!aktiv) return;
    stad();
    klar();
  };

  const vidSlut = (handelse) => {
    if (handelse.target === el && handelse.propertyName === egenskap) avsluta();
  };

  const tid = langstaOvergang(el);
  if (tid <= 0) {
    queueMicrotask(avsluta);
    return stad;
  }

  el.addEventListener('transitionend', vidSlut);
  timer = window.setTimeout(avsluta, tid + matTid('--tau'));
  return stad;
}
