// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
function skapaProv() {
  const prov = document.createElement('span');
  prov.setAttribute('aria-hidden', 'true');
  prov.style.position = 'absolute';
  prov.style.visibility = 'hidden';
  prov.style.pointerEvents = 'none';
  return prov;
}

export function tolkaTid(varde) {
  const tal = parseFloat(varde);
  if (!Number.isFinite(tal)) return 0;
  return varde.trim().endsWith('ms') ? tal : tal * 1000;
}

export function matLangd(token, rot = document.body) {
  const prov = skapaProv();
  prov.style.blockSize = `var(${token})`;
  rot.append(prov);
  const langd = prov.getBoundingClientRect().height;
  prov.remove();
  return langd;
}

export function matTid(token, rot = document.body) {
  const prov = skapaProv();
  prov.style.transitionDuration = `var(${token})`;
  rot.append(prov);
  const tid = tolkaTid(getComputedStyle(prov).transitionDuration);
  prov.remove();
  return tid;
}
