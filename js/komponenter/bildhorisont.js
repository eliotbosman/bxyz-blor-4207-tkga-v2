function starta(horisont) {
  const remsa = horisont.querySelector('.bildhorisont__remsa');
  const blad = [...remsa.children];
  const reglage = horisont.querySelector('.bladderreglage');
  const texter = [...horisont.querySelectorAll('.bildhorisont__text')];
  const forra = reglage?.querySelector('[data-steg="-1"]');
  const nasta = reglage?.querySelector('[data-steg="1"]');
  const raknare = reglage?.querySelector('[role="status"]');
  const index = reglage?.querySelector('.bladderreglage__index');
  if (blad.length < 2) return;

  let valt = -1;
  const lasBlad = () => Math.max(0, Math.min(blad.length - 1, Math.round(remsa.scrollLeft / remsa.clientWidth)));

  function markera() {
    const nr = lasBlad();
    if (valt === nr) return;
    blad.forEach((el, i) => el.setAttribute('aria-hidden', String(i !== nr)));
    if (raknare) raknare.textContent = `image ${nr + 1} of ${blad.length}`;
    if (index) index.textContent = `${nr + 1} of ${blad.length}`;
    const bildtexter = [...blad[nr].querySelectorAll('figcaption')];
    texter.forEach((text, i) => { text.textContent = bildtexter[i]?.textContent.trim() ?? ''; });
    forra?.setAttribute('aria-disabled', String(nr === 0));
    nasta?.setAttribute('aria-disabled', String(nr === blad.length - 1));
    valt = nr;
  }

  function bladdra(steg) {
    const nr = lasBlad() + steg;
    if (nr < 0 || nr >= blad.length) return;
    remsa.scrollTo({ left: nr * remsa.clientWidth });
  }

  remsa.addEventListener('scroll', markera, { passive: true });
  remsa.addEventListener('keydown', (handelse) => {
    if (handelse.altKey || handelse.ctrlKey || handelse.metaKey || handelse.shiftKey) return;
    if (handelse.key !== 'ArrowLeft' && handelse.key !== 'ArrowRight') return;
    handelse.preventDefault();
    bladdra(handelse.key === 'ArrowLeft' ? -1 : 1);
  });
  forra?.addEventListener('click', () => bladdra(-1));
  nasta?.addEventListener('click', () => bladdra(1));
  if (reglage) reglage.hidden = false;
  markera();
}

document.querySelectorAll('.bildhorisont').forEach(starta);
