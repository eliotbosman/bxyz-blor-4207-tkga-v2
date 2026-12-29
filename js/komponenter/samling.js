// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { alla } from '../karna/dom.js';
import { arMinskad } from '../karna/rorelse.js';

const post = '.samling__post';

const arVidgad = (el) => el.hasAttribute('data-vidgad');

function markera(el, vidgad) {
  el.toggleAttribute('data-vidgad', vidgad);
  el.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', String(vidgad));
}

function vidga(knapp) {
  const vald = knapp.closest(post);
  const lista = vald?.parentElement;
  if (!vald || !lista) return;
  const oppnar = !arVidgad(vald);

  const skriv = () => {
    alla(lista, post).forEach((el) => markera(el, oppnar && el === vald));
    vald.scrollIntoView({ block: 'nearest' });
  };

  if (arMinskad() || !document.startViewTransition) skriv();
  else document.startViewTransition(skriv);
}

function starta(el) {
  const poster = alla(el, post);
  poster.forEach((del, i) => del.style.setProperty('view-transition-name', `samling-${i}`));
  return () => poster.forEach((del) => del.style.removeProperty('view-transition-name'));
}

export default {
  namn: 'samling',
  atgarder: { 'samling/vidga': vidga },
  starta,
};
