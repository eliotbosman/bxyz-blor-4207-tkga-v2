// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { skapa } from '../../js/karna/dom.js';
import { laggTillVerktyg } from '../pill/bxyz-dev-pill.js';

export function startaGrid() {
  laggTillVerktyg({ namn: 'grid', attribut: 'data-dev-grid', tangent: 'G' });
  const lager = skapa('div', { className: 'bxyz-dev-grid' }, [
    skapa('div', { className: 'bxyz-dev-grid__baslinjer' }),
    skapa('div', { className: 'bxyz-dev-grid__rader' }),
    skapa('div', { className: 'bxyz-dev-grid__kolumner' }),
  ]);
  lager.setAttribute('aria-hidden', 'true');
  document.body.append(lager);
}
