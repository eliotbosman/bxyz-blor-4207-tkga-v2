// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { skapa } from '../karna/dom.js';
import { arVald, finnRader, lasFilter, lasVarden, skrivAdress, valj } from '../karna/filter.js';

const FASETTER = [
  { rubrik: 'what', nycklar: ['kategori', 'amne'], ton: '--palett-silver-ljus' },
  { rubrik: 'who', nycklar: ['klient', 'person'], ton: '--palett-silver-mellan' },
  { rubrik: 'material', nycklar: ['material'], ton: '--palett-silver-djup' },
  { rubrik: 'how', nycklar: ['teknik'], ton: '--palett-silver-ljus' },
  { rubrik: 'where', nycklar: ['plats'], ton: '--palett-silver-mellan' },
  { rubrik: 'when', nycklar: ['ar'], ton: '--palett-silver-djup' },
];
const ANDEL = 0.25;

function lasUppgifter(rader, nyckel) {
  const varden = [...new Set(rader.flatMap((rad) => lasVarden(rad, nyckel)))];
  const piller = varden.map((varde) => ({
    text: varde.replaceAll('-', ' '),
    val: [nyckel, varde],
    rader: rader.filter((rad) => lasVarden(rad, nyckel).includes(varde)),
  }));
  if (nyckel === 'ar') return piller.sort((a, b) => b.text.localeCompare(a.text));
  return piller.sort((a, b) => b.rader.length - a.rader.length || a.text.localeCompare(b.text));
}

function lasProjekt(rader) {
  return [{ text: 'all', rader }, ...rader.map((rad) => {
    const namn = rad.querySelector('.projektlista__namn');
    return { text: namn.textContent.trim(), href: namn.getAttribute('href'), rader: [rad] };
  })];
}

function lasBredd(lank) {
  const stil = getComputedStyle(lank);
  const delar = [...lank.children].map((del) => del.getBoundingClientRect().width).filter(Boolean);
  return delar.reduce((s, b) => s + b, 0) + (parseFloat(stil.columnGap) || 0) * (delar.length - 1) +
    parseFloat(stil.paddingInlineStart) + parseFloat(stil.paddingInlineEnd);
}

function lasRadantal(el, lank, mellan) {
  const stil = getComputedStyle(el);
  const hojd = parseFloat(stil.minBlockSize) - parseFloat(stil.paddingBlockStart) - parseFloat(stil.paddingBlockEnd);
  return Math.floor((hojd + mellan) / (lank.offsetHeight + mellan));
}

function delaRader(behov, spar, radantal) {
  const summa = behov.reduce((s, b) => s + b, 0);
  const rader = [[]];
  let fyllt = 0;
  let lagt = 0;
  behov.forEach((b, i) => {
    if (fyllt && (fyllt + b > spar || lagt >= (summa * rader.length) / radantal)) {
      rader.push([]);
      fyllt = 0;
    }
    rader.at(-1).push(i);
    fyllt += b;
    lagt += b;
  });
  return rader;
}

function delaHojd(grupper, spar, radantal) {
  const antal = grupper.map((behov) => delaRader(behov, spar, 1).length);
  const summor = grupper.map((behov) => behov.reduce((s, b) => s + b, 0));
  for (let kvar = radantal - antal.reduce((s, a) => s + a, 0); kvar > 0; kvar -= 1) {
    const tryck = summor.map((summa, i) => (antal[i] < grupper[i].length ? summa / antal[i] : 0));
    antal[tryck.indexOf(Math.max(...tryck))] += 1;
  }
  return antal;
}

function fyllRad(rad, behov, vikter, spar) {
  const spann = rad.map((i) => behov[i]);
  const tyngd = rad.some((i) => vikter[i] > 0) ? rad.map((i) => vikter[i]) : rad.map(() => 1);
  for (let kvar = spar - spann.reduce((s, b) => s + b, 0); kvar > 0; kvar -= 1) {
    const tryck = tyngd.map((vikt, n) => vikt / spann[n]);
    spann[tryck.indexOf(Math.max(...tryck))] += 1;
  }
  return spann;
}

function byggPiller(piller) {
  const antal = skapa('span', { className: 'natverk__antal' });
  const lank = skapa('a', { className: 'bildtext etikett' }, [skapa('span', { textContent: piller.text }), antal]);
  return { ...piller, lank, antal, post: skapa('li', { className: 'natverk__post' }, [lank]) };
}

function byggFasett({ rubrik, ton }, piller) {
  const lista = piller.map(byggPiller);
  const flode = skapa('ul', { className: 'natverk__flode', ariaLabel: rubrik }, lista.map(({ post }) => post));
  const ruta = skapa('div', { className: 'natverk__fasett' },
    [skapa('h2', { className: 'bildtext natverk__rubrik', textContent: rubrik }), flode]);
  ruta.style.setProperty('--farg', `var(${ton})`);
  return { piller: lista, flode, ruta };
}

function starta(el) {
  const rader = [...document.querySelectorAll('.projektlista__lista > .projektlista__rad')];
  if (!rader.length) return () => {};
  const fasetter = [
    ...FASETTER.map((fasett) => byggFasett(fasett, fasett.nycklar.flatMap((nyckel) => lasUppgifter(rader, nyckel)))),
    byggFasett({ rubrik: 'project', ton: '--palett-silver' }, lasProjekt(rader)),
  ];
  const falt = el.querySelector('.natverk__falt');
  falt.replaceChildren(...fasetter.map(({ ruta }) => ruta));
  el.hidden = false;

  let matt = [];
  const mat = () => {
    const mellan = parseFloat(getComputedStyle(falt).rowGap) || 0;
    const kolumner = Number(getComputedStyle(document.documentElement).getPropertyValue('--cols')) * 4;
    const steg = (falt.clientWidth + mellan) / kolumner;
    const spar = Math.round((fasetter[0].flode.clientWidth + mellan) / steg);
    const grupper = fasetter.map(({ piller }) =>
      piller.map(({ lank }) => Math.min(spar, Math.ceil((lasBredd(lank) + mellan) / steg))));
    const hojder = delaHojd(grupper, spar, lasRadantal(el, fasetter[0].piller[0].lank, mellan));
    matt = grupper.map((behov, f) => ({ behov, spar, delning: delaRader(behov, spar, hojder[f]) }));
  };

  const fyll = () => {
    let nr = 0;
    fasetter.forEach(({ piller, flode }, f) => {
      const { behov, spar, delning } = matt[f];
      flode.style.setProperty('--delar', String(spar));
      const vikter = piller.map(({ tand, val, href, rader: traffar }, i) => (tand && (val || href) ? behov[i] * Math.sqrt(traffar.length) : 0));
      delning.forEach((rad) => {
        fyllRad(rad, behov, vikter, spar).forEach((spann, n) => {
          const { style } = piller[rad[n]].post;
          style.setProperty('--spann', String(spann));
          style.setProperty('--rad', String(nr));
        });
        nr += 1;
      });
    });
  };

  const tand = () => {
    const filter = lasFilter(location.href);
    const synliga = finnRader(rader, filter);
    fasetter.flatMap(({ piller }) => piller).forEach((piller) => {
      const { val, href, lank, antal, post } = piller;
      const vald = val ? arVald(filter, val) : !href && !filter.length;
      const nytt = val ? valj(rader, filter, val) : [];
      piller.tand = piller.rader.some((rad) => synliga.includes(rad));
      lank.href = href ?? skrivAdress(nytt);
      antal.textContent = href ? '' : String((vald ? synliga : finnRader(rader, nytt)).length);
      post.toggleAttribute('data-slackt', !piller.tand);
      lank.toggleAttribute('data-vald', vald);
      if (vald) lank.setAttribute('aria-current', 'true');
      else lank.removeAttribute('aria-current');
    });
    if (!matt.length) mat();
    fyll();
  };

  let ruta = 0;
  const schemalagg = () => {
    cancelAnimationFrame(ruta);
    ruta = requestAnimationFrame(() => {
      mat();
      fyll();
    });
  };
  const lyssning = new AbortController();
  document.addEventListener('projektlista:filtrerad', tand, { signal: lyssning.signal });
  addEventListener('resize', schemalagg, { signal: lyssning.signal });
  const storlek = new ResizeObserver(schemalagg);
  storlek.observe(falt);
  const vakt = new IntersectionObserver(([post]) => {
    if (!post.isIntersecting) return;
    el.dataset.framkallad = '';
    vakt.disconnect();
  }, { threshold: ANDEL });
  vakt.observe(el);
  document.fonts?.ready.then(schemalagg);
  tand();

  return () => {
    lyssning.abort();
    cancelAnimationFrame(ruta);
    storlek.disconnect();
    vakt.disconnect();
    delete el.dataset.framkallad;
    falt.replaceChildren();
    el.hidden = true;
  };
}

export default { namn: 'natverk', starta };
