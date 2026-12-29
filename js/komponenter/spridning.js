// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { skapa } from '../karna/dom.js';

const slump = (...delar) => {
  let x = 2166136261;
  delar.join('|').split('').forEach((t) => { x = Math.imul(x ^ t.charCodeAt(0), 16777619); });
  x ^= x >>> 15;
  x = Math.imul(x, 2246822507);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
};

const ledig = (upptagna, rad, hojd) => upptagna.every(([a, b]) => rad + hojd <= a || rad >= b);

const valjSpann = (i, cols) => {
  const val = slump('spann', i);
  const storst = Math.max(2, Math.ceil(cols * 3 / 8));
  if (val < 0.3) return 1;
  return val < 0.7 ? 2 : storst;
};

function placera(poster, cols, steg, matHojd, hojdTak) {
  const spar = Array.from({ length: cols }, () => []);
  const vandrare = Math.max(1, Math.round(cols / 3));
  const lagen = Array.from({ length: vandrare }, (_, v) => ({
    spalt: Math.floor(slump('spalt', v) * cols),
    rad: Math.floor(slump('rad', v) * 4) * steg,
    hojd: 0,
    spann: 1,
  }));
  poster.forEach((el, i) => {
    const stall = (spalt, spann) => {
      el.style.setProperty('--spalt', String(spalt + 1));
      el.style.setProperty('--spann', String(spann));
      return matHojd(el);
    };
    let spann = valjSpann(i, cols);
    while (spann > 1 && stall(0, spann) > hojdTak) spann -= 1;
    const lage = lagen[i % vandrare];
    if (lage.hojd) {
      const val = slump('riktning', i);
      const riktning = val < 0.45 ? 1 : val < 0.75 ? -1 : 0;
      const flytt = (hall) => lage.spalt + (hall > 0 ? lage.spann : hall * spann);
      const nasta = flytt(riktning);
      const studs = nasta < 0 || nasta + spann > cols ? -riktning : riktning;
      lage.spalt = flytt(studs);
      const andel = studs === 0 ? 1 : 0.35 + slump('andel', i) * 0.3;
      lage.rad += Math.max(1, Math.round((lage.hojd * andel) / steg)) * steg;
    }
    lage.spalt = Math.min(cols - spann, Math.max(0, lage.spalt));
    const hojd = stall(lage.spalt, spann);
    const luft = hojd + steg / 2;
    const tackta = spar.slice(lage.spalt, lage.spalt + spann);
    while (!tackta.every((upptagna) => ledig(upptagna, lage.rad, luft))) lage.rad += steg;
    tackta.forEach((upptagna) => upptagna.push([lage.rad, lage.rad + luft]));
    Object.assign(lage, { hojd, spann });
    el.style.setProperty('--rad', String(lage.rad + 1));
    el.style.setProperty('--hojd', String(hojd));
  });
}

function starta(el) {
  const falt = el.querySelector('.spridning__falt');
  const poster = [...falt.children];
  if (!poster.length) return () => {};
  const matt = skapa('span', { className: 'spridning__matt' });
  el.append(matt);
  const langd = (varde) => {
    matt.style.inlineSize = varde;
    return matt.getBoundingClientRect().width;
  };

  let bredd = 0;
  let ruta = 0;
  const uppdatera = () => {
    cancelAnimationFrame(ruta);
    ruta = requestAnimationFrame(() => {
      if (falt.clientWidth === bredd) return;
      bredd = falt.clientWidth;
      const cols = Number(getComputedStyle(document.documentElement).getPropertyValue('--cols')) || 1;
      const baslinje = langd('var(--baseline)');
      const steg = Math.round(langd('var(--u)') / baslinje);
      falt.dataset.spridd = '';
      const matHojd = (post) => Math.ceil(post.firstElementChild.getBoundingClientRect().height / baslinje);
      placera(poster, cols, steg, matHojd, langd('var(--kant-hojd)') / baslinje);
    });
  };
  const storlek = new ResizeObserver(uppdatera);
  storlek.observe(falt);
  poster.forEach((post) => post.querySelector('img')?.addEventListener('load', () => { bredd = 0; uppdatera(); }, { once: true }));
  document.fonts?.ready.then(() => { bredd = 0; uppdatera(); });
  uppdatera();

  return () => {
    cancelAnimationFrame(ruta);
    storlek.disconnect();
    matt.remove();
    delete falt.dataset.spridd;
    poster.forEach((post) => ['--spalt', '--spann', '--rad', '--hojd'].forEach((namn) => post.style.removeProperty(namn)));
  };
}

export default { namn: 'spridning', starta };
