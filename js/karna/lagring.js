// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
const prefix = 'bxyz:bliseorr:';

export function lasVarde(nyckel) {
  try {
    return window.localStorage.getItem(prefix + nyckel);
  } catch {
    return null;
  }
}

export function skrivVarde(nyckel, varde) {
  try {
    window.localStorage.setItem(prefix + nyckel, varde);
    return true;
  } catch {
    return false;
  }
}

export function raderaVarde(nyckel) {
  try {
    window.localStorage.removeItem(prefix + nyckel);
  } catch {
    return;
  }
}

export function lasJson(nyckel) {
  const text = lasVarde(nyckel);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export const skrivJson = (nyckel, varde) => skrivVarde(nyckel, JSON.stringify(varde));
