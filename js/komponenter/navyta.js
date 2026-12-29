// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { skapa } from '../karna/dom.js';
import { skapaMeny } from './meny.js';

const remsor = {
  forst: ['lorem', 'ipsum dolor', 'sit amet', 'consectetur', 'sed do eiusmod', 'tempor', 'ut labore', 'magna aliqua', 'enim ad minim', 'veniam'],
  sist: ['amet', 'dolor sit', 'adipiscing elit', 'incididunt', 'ut et dolore', 'aliqua', 'quis nostrud', 'exercitation', 'ullamco laboris', 'nisi'],
  botten: ['elit', 'ut aliquip', 'ex ea commodo', 'consequat', 'duis aute', 'irure dolor in', 'reprehenderit', 'in voluptate', 'velit esse', 'cillum dolore', 'eu fugiat nulla', 'pariatur', 'excepteur sint', 'occaecat', 'cupidatat non', 'proident'],
  vanster: ['sit', 'sunt in culpa', 'qui officia', 'deserunt', 'mollit anim id', 'est laborum', 'sed ut', 'perspiciatis', 'unde omnis iste', 'natus error', 'sit voluptatem', 'accusantium'],
  hoger: ['ut', 'doloremque', 'laudantium', 'totam rem', 'aperiam eaque', 'ipsa quae ab', 'illo inventore', 'veritatis', 'et quasi', 'architecto beatae', 'vitae dicta sunt', 'explicabo'],
};

function skapaRemsa(namn) {
  const ord = remsor[namn];
  return skapa('div', { className: `navyta__remsa navyta__${namn}`, ariaHidden: 'true' },
    [...ord, ...ord].map((textContent) => skapa('span', { className: 'navyta__piller', textContent })));
}

function rymmer(ruta, x, y) {
  return x >= ruta.left && x < ruta.right && y >= ruta.top && y < ruta.bottom;
}

function finnPiller(remsor, x, y) {
  for (const remsa of remsor) {
    const kant = remsa.getBoundingClientRect();
    if (!rymmer(kant, x, y)) continue;
    for (const piller of remsa.children) {
      const ruta = piller.getBoundingClientRect();
      if (rymmer(ruta, x, y) && ruta.left >= kant.left && ruta.right <= kant.right &&
          ruta.top >= kant.top && ruta.bottom <= kant.bottom) return piller;
    }
  }
  return null;
}

function starta(el) {
  const hem = skapa('a', {
    className: 'navyta__piller navyta__lank navyta__hem',
    href: './',
    textContent: 'blise orr',
  });
  const meny = skapaMeny();
  const huvud = skapa('div', { className: 'navyta__huvud' }, [skapaRemsa('forst'), hem, skapaRemsa('sist'), meny.knapp]);
  el.replaceChildren(huvud, skapaRemsa('botten'), skapaRemsa('vanster'), skapaRemsa('hoger'), meny.dialog);
  const kanter = el.querySelectorAll('.navyta__remsa');
  const lyssning = new AbortController();
  let valt = null;
  const markera = (piller) => {
    if (valt === piller) return;
    valt?.removeAttribute('data-vaxer');
    piller?.setAttribute('data-vaxer', '');
    valt = piller;
  };

  document.addEventListener('pointermove', ({ pointerType, clientX, clientY }) => {
    markera(pointerType === 'touch' ? null : finnPiller(kanter, clientX, clientY));
  }, { signal: lyssning.signal });
  document.addEventListener('pointerout', ({ relatedTarget }) => {
    if (!relatedTarget) markera(null);
  }, { signal: lyssning.signal });

  return () => {
    lyssning.abort();
    meny.dialog.close();
    el.replaceChildren();
  };
}

export default { namn: 'navyta', starta };
