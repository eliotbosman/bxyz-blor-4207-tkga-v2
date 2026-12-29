// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
export const NYCKLAR = ['kategori', 'amne', 'klient', 'person', 'material', 'teknik', 'plats', 'ar'];

export const lasFilter = (adress) =>
  [...new URL(adress, location.href).searchParams].filter(([nyckel, varde]) => NYCKLAR.includes(nyckel) && varde);

export const lasVarden = (rad, nyckel) => (rad.dataset[nyckel] ?? '').split(' ').filter(Boolean);

export const arVald = (filter, [nyckel, varde]) => filter.some(([n, v]) => n === nyckel && v === varde);

export const finnRader = (rader, filter) =>
  rader.filter((rad) => filter.every(([nyckel, varde]) => lasVarden(rad, nyckel).includes(varde)));

export function valj(rader, filter, val) {
  if (arVald(filter, val)) return filter.filter(([nyckel]) => nyckel !== val[0]);
  const nytt = [...filter.filter(([nyckel]) => nyckel !== val[0]), val];
  while (nytt.length > 1 && !finnRader(rader, nytt).length) nytt.shift();
  return nytt;
}

export const skrivAdress = (filter) =>
  `${location.pathname}${filter.length ? `?${new URLSearchParams(filter)}` : ''}#projekt`;
