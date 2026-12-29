// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
export function skapaMaskin(overgangar) {
  const tabell = Object.freeze(
    Object.fromEntries(
      Object.entries(overgangar).map(([fran, till]) => [fran, Object.freeze({ ...till })]),
    ),
  );

  return Object.freeze({
    tillstand: Object.freeze(Object.keys(tabell)),
    skicka(el, handelse) {
      const fran = el.dataset.tillstand ?? '';
      const till = tabell[fran]?.[handelse];
      if (!till) return null;
      el.dataset.tillstand = till;
      el.dispatchEvent(
        new CustomEvent('tillstand:byte', { bubbles: true, detail: { fran, till, handelse } }),
      );
      return till;
    },
  });
}
