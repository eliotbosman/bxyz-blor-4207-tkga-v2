// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
function starta(el) {
  const linje = el.querySelector('.navigator__linje');
  const uppslag = Array.from(linje.children);

  function bladdra(riktning) {
    const nu = uppslag.findLastIndex((blad) => blad.offsetTop <= linje.scrollTop + 1);
    const nasta = uppslag[Math.max(0, Math.min(uppslag.length - 1, nu + riktning))];
    linje.scrollTo({ top: nasta.offsetTop, behavior: 'instant' });
  }

  function klick(handelse) {
    const knapp = handelse.target.closest('button');
    const riktning = Number(knapp?.dataset.riktning);
    if (riktning) bladdra(riktning);
    const bildriktning = Number(knapp?.dataset.bildriktning);
    if (!bildriktning) return;
    const bilder = knapp.closest('.navigator__galleri').querySelector('.navigator__bilder');
    const bredd = bilder.clientWidth;
    if (!bredd) return;
    const nu = Math.round(bilder.scrollLeft / bredd);
    const nasta = Math.max(0, Math.min(bilder.children.length - 1, nu + bildriktning));
    bilder.scrollTo({ left: bredd * nasta, behavior: 'instant' });
  }

  el.addEventListener('click', klick);
  return () => el.removeEventListener('click', klick);
}

export default { namn: 'navigator', starta };
