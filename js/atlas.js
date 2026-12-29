// BXYZ:..:eliot@bosmanxyz.xyz:..:.www.bosmanxyz.xyz
async function startaAtlas(atlas) {
  const karta = atlas.querySelector('.atlas__karta');
  const status = atlas.querySelector('[role="status"]');
  const lankar = [...atlas.querySelectorAll('[data-plats]')];
  const kartstod = window.L;
  if (!kartstod) return;

  let vy;
  try {
    const svar = await fetch(karta.dataset.geojson);
    if (!svar.ok) throw new Error(svar.statusText);
    const data = await svar.json();
    karta.hidden = false;
    vy = kartstod.map(karta, { scrollWheelZoom: false });
    const plattor = kartstod.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    });
    const marken = new Map();
    const lager = kartstod.geoJSON(data, {
      pointToLayer: (_, plats) => kartstod.circleMarker(plats, { className: 'atlas__marke' }),
      onEachFeature: (objekt, marke) => {
        const namn = document.createElement('span');
        namn.textContent = objekt.properties?.name ?? '';
        marke.bindPopup(namn);
        if (objekt.id != null) marken.set(String(objekt.id), marke);
      },
    }).addTo(vy);
    vy.fitBounds(lager.getBounds(), { animate: false, maxZoom: 13 });
    plattor.once('tileload', () => { status.hidden = true; });
    plattor.addTo(vy);

    for (const lank of lankar) {
      const marke = marken.get(lank.dataset.plats);
      if (!marke) continue;
      lank.addEventListener('click', (handelse) => {
        if (handelse.metaKey || handelse.ctrlKey || handelse.shiftKey || handelse.altKey) return;
        handelse.preventDefault();
        if (marke.getLatLng) vy.setView(marke.getLatLng(), 13, { animate: false });
        else vy.fitBounds(marke.getBounds(), { animate: false, maxZoom: 13 });
        marke.openPopup();
        for (const annan of lankar) annan.removeAttribute('aria-current');
        lank.setAttribute('aria-current', 'location');
        karta.scrollIntoView({ block: 'nearest' });
      });
    }
  } catch {
    vy?.remove();
    karta.hidden = true;
  }
}

for (const atlas of document.querySelectorAll('.atlas')) startaAtlas(atlas);
