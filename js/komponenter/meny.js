// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { skapa } from '../karna/dom.js';

const LANKAR = [
  ['home', './'],
  ['article', 'article.html'],
  ['text article', 'article-text.html'],
  ['gallery', 'galleri.html'],
  ['images', './#bilder'],
  ['models', './#modeller'],
];

const arAktuell = (href) => new URL(href, location.href).pathname === location.pathname && !href.includes('#');

export function skapaMeny() {
  const kryss = skapa('button', { type: 'button', className: 'meny__stang', textContent: '×', ariaLabel: 'Close menu' });
  const lista = skapa('ul', { className: 'meny__lista' },
    LANKAR.map(([textContent, href]) => {
      const lank = skapa('a', { className: 'meny__lank', href, textContent });
      if (arAktuell(href)) lank.setAttribute('aria-current', 'page');
      return skapa('li', {}, [lank]);
    }));
  const dialog = skapa('dialog', { className: 'meny', id: 'meny', ariaLabel: 'Menu' }, [kryss, skapa('nav', { ariaLabel: 'Pages' }, [lista])]);
  const knapp = skapa('button', {
    type: 'button',
    className: 'navyta__piller navyta__lank navyta__meny',
    textContent: '≡',
    ariaLabel: 'Menu',
  });
  knapp.setAttribute('aria-controls', 'meny');
  knapp.setAttribute('aria-expanded', 'false');

  const oppna = () => {
    dialog.showModal();
    knapp.setAttribute('aria-expanded', 'true');
  };
  const stang = () => dialog.close();

  knapp.addEventListener('click', oppna);
  kryss.addEventListener('click', stang);
  dialog.addEventListener('close', () => knapp.setAttribute('aria-expanded', 'false'));
  dialog.addEventListener('click', (handelse) => {
    if (handelse.target === dialog || handelse.target.closest('.meny__lank')) stang();
  });

  return { knapp, dialog };
}
