// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
import { arVald, finnRader, lasFilter, skrivAdress, valj } from '../karna/filter.js';

const overgang = (andra) => (document.startViewTransition ? document.startViewTransition(andra) : andra());

const arFilterLank = (lank) => lank instanceof HTMLAnchorElement &&
  new URL(lank.href).pathname === location.pathname && lank.hash === '#projekt';

function starta(el) {
  const rader = [...el.querySelectorAll('.projektlista__lista > .projektlista__rad')];
  const antal = el.querySelector('.projektlista__antal');
  const rensa = el.querySelector('.projektlista__rensa');
  const val = [...el.querySelectorAll('a[href^="?"]')].map((lank) => [lank, lasFilter(lank.href)[0]]);
  const lyssning = new AbortController();

  const filtrera = () => {
    const filter = lasFilter(location.href);
    const synliga = finnRader(rader, filter);
    rader.forEach((rad) => { rad.hidden = !synliga.includes(rad); });
    val.forEach(([lank, varde]) => {
      const vald = arVald(filter, varde);
      lank.href = skrivAdress(valj(rader, filter, varde));
      lank.toggleAttribute('data-vald', vald);
      if (vald) lank.setAttribute('aria-current', 'true');
      else lank.removeAttribute('aria-current');
    });
    const valda = filter.map(([, varde]) => varde.replaceAll('-', ' ')).join(', ');
    antal.textContent = filter.length ? `${synliga.length} of ${rader.length} projects, ${valda}` : `${rader.length} projects`;
    rensa.toggleAttribute('data-vald', filter.length === 0);
    document.dispatchEvent(new Event('projektlista:filtrerad'));
  };

  document.addEventListener('click', (handelse) => {
    const lank = handelse.target.closest('a');
    if (!arFilterLank(lank)) return;
    if (handelse.metaKey || handelse.ctrlKey || handelse.shiftKey || handelse.button !== 0) return;
    handelse.preventDefault();
    history.pushState(null, '', lank.href);
    overgang(filtrera);
    if (!lank.closest('.natverk')) el.scrollIntoView({ block: 'start' });
  }, { signal: lyssning.signal });
  addEventListener('popstate', () => overgang(filtrera), { signal: lyssning.signal });
  filtrera();

  return () => lyssning.abort();
}

export default { namn: 'projektlista', starta };
