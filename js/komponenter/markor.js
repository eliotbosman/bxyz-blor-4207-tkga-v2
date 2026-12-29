// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { alla, skapa } from '../karna/dom.js';

const MODELL = 'model-viewer';
const TEXTER = { '.artikel__sida': 'scroll', [MODELL]: 'click + hold' };
const UNDANTAG = 'a, button';

const textFor = (mal) => Object.entries(TEXTER).find(([yta]) => mal.closest(yta))?.[1];

function doljPekare(el) {
  const modeller = alla(el, MODELL);
  if (!modeller.length) return () => {};
  const stil = new CSSStyleSheet();
  stil.replaceSync('* { cursor: none !important; }');
  let aktiv = true;
  customElements.whenDefined(MODELL).then(() => {
    if (aktiv) modeller.forEach(({ shadowRoot }) => shadowRoot?.adoptedStyleSheets.push(stil));
  });
  return () => {
    aktiv = false;
    stil.replaceSync('');
  };
}

function starta(el) {
  if (document.documentElement.dataset.pekare !== 'fin') return () => {};
  const text = skapa('span', { className: 'bildtext etikett' });
  const markor = skapa('div', { className: 'markor', hidden: true, ariaHidden: 'true' }, [text]);
  document.body.append(markor);
  el.dataset.markor = 'pa';
  const visaPekare = doljPekare(el);
  const lyssning = new AbortController();

  const folj = ({ target, clientX, clientY, pointerType }) => {
    const ord = pointerType !== 'touch' && !target.closest(UNDANTAG) && textFor(target);
    markor.hidden = !ord;
    if (!ord) return;
    text.textContent = ord;
    markor.style.setProperty('--markor-x', `${clientX}px`);
    markor.style.setProperty('--markor-y', `${clientY}px`);
  };
  ['pointermove', 'pointerover'].forEach((namn) => el.addEventListener(namn, folj, { signal: lyssning.signal }));
  el.addEventListener('pointerleave', () => { markor.hidden = true; }, { signal: lyssning.signal });

  return () => {
    lyssning.abort();
    visaPekare();
    markor.remove();
    delete el.dataset.markor;
  };
}

export default { namn: 'markor', starta };
