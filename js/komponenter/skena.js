// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
function lasBehov(del) {
  const stil = getComputedStyle(del);
  if (del.classList.contains('etikett')) {
    const omfang = document.createRange();
    omfang.selectNodeContents(del);
    return Math.ceil(omfang.getBoundingClientRect().width) + parseFloat(stil.paddingInlineStart) + parseFloat(stil.paddingInlineEnd);
  }
  const barn = [...del.children].filter((el) => !el.hidden && el.getClientRects().length);
  if (!barn.length) return del.getBoundingClientRect().width;
  const mellan = parseFloat(stil.columnGap) || 0;
  return barn.reduce((summa, el) => summa + lasBehov(el), 0) + mellan * (barn.length - 1);
}

function raknaAndel(behovA, behovB, tillganglig) {
  const halva = tillganglig / 2;
  if (behovA > halva) return Math.min(behovA, Math.max(halva, tillganglig - behovB));
  if (behovB > halva) return tillganglig - Math.min(behovB, Math.max(halva, tillganglig - behovA));
  return halva;
}

function fordela(el) {
  const [vanster, hoger] = el.children;
  if (!vanster || !hoger) return;
  const tillganglig = el.clientWidth - (parseFloat(getComputedStyle(el).columnGap) || 0);
  if (tillganglig <= 0) return;
  const a = raknaAndel(lasBehov(vanster), lasBehov(hoger), tillganglig) / tillganglig;
  el.style.setProperty('--skena-vanster', `${a.toFixed(4)}fr`);
  el.style.setProperty('--skena-hoger', `${(1 - a).toFixed(4)}fr`);
}

function starta(el) {
  let ruta = 0;
  const schemalagg = () => {
    cancelAnimationFrame(ruta);
    ruta = requestAnimationFrame(() => fordela(el));
  };
  const storlek = new ResizeObserver(schemalagg);
  const innehall = new MutationObserver(schemalagg);
  storlek.observe(el);
  innehall.observe(el, { childList: true, characterData: true, subtree: true });
  document.fonts?.ready.then(schemalagg);

  return () => {
    cancelAnimationFrame(ruta);
    storlek.disconnect();
    innehall.disconnect();
    el.style.removeProperty('--skena-vanster');
    el.style.removeProperty('--skena-hoger');
  };
}

export default { namn: 'skena', starta };
