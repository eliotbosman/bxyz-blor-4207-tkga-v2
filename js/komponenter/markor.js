// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { skapa } from '../karna/dom.js';

const YTOR = '.artikel__sida';
const UNDANTAG = 'a, button';

function starta(el) {
  if (document.documentElement.dataset.pekare !== 'fin') return () => {};
  const markor = skapa('div', { className: 'markor', hidden: true, ariaHidden: 'true' },
    [skapa('span', { className: 'bildtext etikett', textContent: 'scroll' })]);
  document.body.append(markor);
  el.dataset.markor = 'pa';
  const lyssning = new AbortController();

  el.addEventListener('pointermove', ({ target, clientX, clientY, pointerType }) => {
    const over = pointerType !== 'touch' && target.closest(YTOR) && !target.closest(UNDANTAG);
    markor.hidden = !over;
    if (!over) return;
    markor.style.setProperty('--markor-x', `${clientX}px`);
    markor.style.setProperty('--markor-y', `${clientY}px`);
  }, { signal: lyssning.signal });
  el.addEventListener('pointerleave', () => { markor.hidden = true; }, { signal: lyssning.signal });

  return () => {
    lyssning.abort();
    markor.remove();
    delete el.dataset.markor;
  };
}

export default { namn: 'markor', starta };
