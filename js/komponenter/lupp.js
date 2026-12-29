// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
const ytor = '[data-slag], .bildspel';

function vaxla(handelse) {
  const yta = handelse.target.closest(ytor);
  if (!yta || !handelse.target.closest('[data-raster]')) return;
  handelse.preventDefault();
  yta.toggleAttribute('data-lupp');
}

function startaDialog(el, dialog) {
  const raster = dialog.querySelector('[data-raster]');
  let knapp;

  function oppna(handelse) {
    const mal = handelse.target.closest('button[data-raster]');
    if (!mal || dialog.open) return;
    knapp = mal;
    const bild = knapp.querySelector('img').cloneNode();
    bild.loading = 'eager';
    raster.style.setProperty('--ratio', knapp.style.getPropertyValue('--ratio'));
    raster.replaceChildren(bild);
    dialog.showModal();
  }

  function aterstall() {
    raster.replaceChildren();
    knapp?.focus({ preventScroll: true });
    knapp = null;
  }

  el.addEventListener('click', oppna);
  dialog.addEventListener('close', aterstall);
  return () => {
    el.removeEventListener('click', oppna);
    dialog.removeEventListener('close', aterstall);
    if (dialog.open) dialog.close();
    raster.replaceChildren();
  };
}

function starta(el) {
  const dialog = el.querySelector(':scope > .navigator__lupp');
  if (dialog) return startaDialog(el, dialog);
  el.addEventListener('dblclick', vaxla);
  return () => el.removeEventListener('dblclick', vaxla);
}

export default {
  namn: 'lupp',
  starta,
};
