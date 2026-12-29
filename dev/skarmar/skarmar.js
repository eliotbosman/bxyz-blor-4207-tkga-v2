// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { alla, en } from '../../js/karna/dom.js';

const formular = document.querySelector('[data-skarmar-reglage]');
const skarmar = alla(document, '.skarm');
let synkar = false;

const falt = (namn) => {
  const element = formular instanceof HTMLFormElement ? formular.elements.namedItem(namn) : null;
  return element instanceof HTMLInputElement ? element : null;
};

const ramFor = (skarm) => skarm.querySelector('iframe');
const fonsterFor = (skarm) => ramFor(skarm)?.contentWindow ?? null;
const dokumentFor = (skarm) => ramFor(skarm)?.contentDocument ?? null;

function anpassa(skarm) {
  const ram = ramFor(skarm);
  const yta = en(skarm, '.skarm__yta');
  if (!ram || !yta) return;
  const bredd = Number(skarm.dataset.bredd);
  const hojd = Number(skarm.dataset.hojd);
  ram.width = String(bredd);
  ram.height = String(hojd);
  skarm.style.setProperty('--andel', String(bredd));
  const skala = Math.min(yta.clientWidth / bredd, yta.clientHeight / hojd, 1);
  skarm.style.setProperty('--skala', String(skala));
}

function visaGrid() {
  const pa = falt('grid')?.checked ?? false;
  skarmar.forEach((skarm) => dokumentFor(skarm)?.documentElement?.toggleAttribute('data-dev-grid', pa));
}

function vidRullning(kalla) {
  const synka = falt('synka')?.checked ?? false;
  if (!synka || synkar) return;
  const fonster = fonsterFor(kalla);
  const dokument = dokumentFor(kalla);
  if (!fonster || !dokument) return;
  const marginal = dokument.documentElement.scrollHeight - fonster.innerHeight;
  const andel = marginal > 0 ? fonster.scrollY / marginal : 0;
  synkar = true;
  skarmar
    .filter((skarm) => skarm !== kalla)
    .forEach((skarm) => {
      const annat = fonsterFor(skarm);
      const annatDokument = dokumentFor(skarm);
      if (!annat || !annatDokument) return;
      annat.scrollTo(0, andel * (annatDokument.documentElement.scrollHeight - annat.innerHeight));
    });
  requestAnimationFrame(() => {
    synkar = false;
  });
}

function vidLaddning(skarm) {
  const dokument = dokumentFor(skarm);
  if (!dokument) return;
  fonsterFor(skarm)?.addEventListener('scroll', () => vidRullning(skarm), { passive: true });
  dokument.documentElement?.setAttribute('data-i-ram', '');
  visaGrid();
}

function ladda() {
  const sida = falt('sida')?.value.trim() || '/';
  const adress = new URL(sida, window.location.origin).href;
  skarmar.forEach((skarm) => {
    const ram = ramFor(skarm);
    if (ram) ram.src = adress;
  });
}

skarmar.forEach((skarm) => {
  anpassa(skarm);
  ramFor(skarm)?.addEventListener('load', () => vidLaddning(skarm));
});
new ResizeObserver(() => skarmar.forEach(anpassa)).observe(document.body);
formular?.addEventListener('submit', (handelse) => {
  handelse.preventDefault();
  ladda();
});
formular?.addEventListener('change', visaGrid);
ladda();
