// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { lasVarde, skrivVarde } from './lagring.js';

export const teman = Object.freeze(['syra', 'korall', 'violett', 'eko', 'raster', 'mossa', 'koppar', 'ornament', 'svall', 'interferens', 'iris', 'fosfor']);

export function startaTema() {
  const rot = document.documentElement;
  const sparat = lasVarde('tema');
  if (teman.includes(sparat)) rot.dataset.tema = sparat;

  const val = document.querySelector('#tema');
  if (!val) return;
  function visa() {
    val.value = rot.dataset.tema;
  }
  visa();
  new MutationObserver(visa).observe(rot, { attributeFilter: ['data-tema'] });
  val.addEventListener('change', () => {
    rot.dataset.tema = val.value;
    skrivVarde('tema', val.value);
  });
}
