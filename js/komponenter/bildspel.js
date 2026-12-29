// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { alla } from '../karna/dom.js';
import { arMinskad } from '../karna/rorelse.js';
import { matTid } from '../karna/tokens.js';

const bild = '.bildspel__bild';
const index = '.bildspel__reglage > button[data-nr]';
const spelningar = new WeakMap();

const lasSpel = (knapp) => knapp.closest('[data-komponent~="bildspel"]');

const lasVald = (bilder) => bilder.findIndex((el) => el.hasAttribute('data-vald'));

function visa(spel, nr) {
  const bilder = alla(spel, bild);
  const vald = (nr + bilder.length) % bilder.length;
  bilder.forEach((el, i) => el.toggleAttribute('data-vald', i === vald));
  alla(spel, index).forEach((el, i) => el.setAttribute('aria-current', String(i === vald)));
}

function ga(knapp) {
  const spel = lasSpel(knapp);
  if (!spel) return;
  spelningar.get(spel)?.();
  visa(spel, Number(knapp.dataset.nr) - 1);
}

function bladdra(knapp, steg) {
  const spel = lasSpel(knapp);
  if (!spel) return;
  spelningar.get(spel)?.();
  visa(spel, lasVald(alla(spel, bild)) + steg);
}

async function spela(spel) {
  const bilder = alla(spel, bild);
  const takt = arMinskad() ? 0 : matTid('--tau');
  if (!takt || bilder.length < 2 || spel.closest('details:not([open])')) return;
  spelningar.get(spel)?.();
  let timer = 0;
  let steg = 0;
  function stoppa() {
    clearInterval(timer);
    spelningar.delete(spel);
  }
  spelningar.set(spel, stoppa);
  await Promise.allSettled(bilder.map((ram) => ram.querySelector('img').decode()));
  if (spelningar.get(spel) !== stoppa) return;
  if (arMinskad() || spel.closest('details:not([open])')) {
    stoppa();
    return;
  }
  visa(spel, steg);
  timer = setInterval(() => {
    if (arMinskad() || spel.closest('details:not([open])') || ++steg >= bilder.length) {
      stoppa();
      return;
    }
    visa(spel, steg);
  }, takt);
}

function starta(spel) {
  const vakt = new IntersectionObserver((poster) => {
    if (!poster.some((post) => post.isIntersecting) || spel.closest('details:not([open])')) return;
    vakt.disconnect();
    spela(spel);
  });
  vakt.observe(spel);
  return () => {
    vakt.disconnect();
    spelningar.get(spel)?.();
  };
}

export default {
  namn: 'bildspel',
  atgarder: {
    'bildspel/ga': ga,
    'bildspel/spela': (knapp) => {
      const spel = lasSpel(knapp);
      if (!spel) return;
      if (arMinskad() || !matTid('--tau')) bladdra(knapp, 1);
      else spela(spel);
    },
    'bildspel/forra': (knapp) => bladdra(knapp, -1),
    'bildspel/nasta': (knapp) => bladdra(knapp, 1),
  },
  starta,
};
