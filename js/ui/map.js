// Full-screen pixel world map: drag to pan, wheel to zoom, WASD/arrows to move. City drawer on the right.
// Mercator (mercY in land.js): a cell is LAND_CELL degrees of longitude wide and as tall in projected space.
// U: map units per degree of longitude; the whole world is 1080 units wide.
const U = 3, CELL = LAND_CELL, LON0 = LAND_LON0, Y0 = mercY(LAND_N);
// rows are run lengths, water first: '3 2 1' = 3 water, 2 land, 1 water
const LAND = LAND_ROWS.flatMap(l => l.split('|')).map(row => row.split(' ').flatMap((n, i) => Array(+n).fill(i % 2 === 1)));
const COLS = LAND[0].length, ROWS = LAND.length, MW = COLS * CELL * U, MH = ROWS * CELL * U;
const cellOf = (lon, lat) => [Math.floor((lon - LON0) / CELL), Math.floor((Y0 - mercY(lat)) / CELL)];
const isLand = (c, r) => LAND[r]?.[c] ?? false;
const proj = (lon, lat) => [(lon - LON0) * U, (Y0 - mercY(lat)) * U];
let hudMin = false;
const ZMAX = 40;
const view = { cx: MW / 2, cy: MH / 2, z: 1 };
// the world loops east-west: everything is drawn at these offsets, so any view up to one world wide is covered
const COPIES = [-MW, 0, MW];

function applyView() {
  const svg = $('svg.map');
  if (!svg) return;
  const r = svg.getBoundingClientRect(), ar = r.height / r.width || .45;
  view.z = clamp(view.z, 1, ZMAX);
  // zoomed out the map covers the whole area (no empty ocean bands); east-west it loops, north-south it stops at the edge
  const w = Math.min(MW, MH / ar) / view.z, h = w * ar;
  view.cx = ((view.cx % MW) + MW) % MW; view.cy = h < MH ? clamp(view.cy, h / 2, MH - h / 2) : MH / 2;
  svg.setAttribute('viewBox', `${view.cx - w / 2} ${view.cy - h / 2} ${w} ${h}`);
  svg.classList.toggle('zoomed', view.z >= 2.2);
  // under one image pixel per screen pixel, nearest-neighbour drops random block seams (a shimmering grid): smooth it instead
  svg.classList.toggle('fine', r.width / w * MW / (COLS * LAND_SC) < 1);
  const k = w / (r.width || 1000); // map units per screen pixel: pins and labels keep the same screen size at any zoom
  svg.querySelectorAll('.pin').forEach(p => p.setAttribute('transform', `translate(${p.dataset.x},${p.dataset.y}) scale(${k})`));
  return { w, r };
}

function zoomAt(f, x = view.cx, y = view.cy) {
  const z = clamp(view.z * f, 1, ZMAX), k = view.z / z;
  view.cx = x + (view.cx - x) * k; view.cy = y + (view.cy - y) * k; view.z = z;
  applyView();
}

function svgPoint(svg, e) {
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}

let drag = null;
document.addEventListener('wheel', e => {
  const svg = e.target.closest('svg.map');
  if (!svg) return;
  e.preventDefault();
  const p = svgPoint(svg, e);
  zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, p.x, p.y);
}, { passive: false });
document.addEventListener('pointerdown', e => {
  const svg = e.target.closest('svg.map');
  if (!svg || e.button !== 0) return;
  const { w, r } = applyView();
  drag = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy, k: w / r.width, moved: false };
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; $('svg.map')?.classList.add('dragging'); }
  view.cx = drag.cx - dx * drag.k; view.cy = drag.cy - dy * drag.k;
  applyView();
});
document.addEventListener('pointerup', () => {
  if (!drag) return;
  // a drag that ends on a pin must not count as clicking it
  if (drag.moved) addEventListener('click', ev => ev.stopPropagation(), { capture: true, once: true });
  $('svg.map')?.classList.remove('dragging');
  drag = null;
});
document.addEventListener('keydown', e => {
  if (tab !== 'map' || dlg || e.target.matches('input, select')) return;
  const step = 60 / view.z;
  const move = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] }[e.key];
  if (move) { e.preventDefault(); view.cx += move[0] * step; view.cy += move[1] * step; applyView(); }
  if (e.key === '+' || e.key === '=') zoomAt(1.25);
  if (e.key === '-') zoomAt(.8);
});
addEventListener('resize', applyView);

Object.assign(A, {
  hud() { hudMin = !hudMin; },
  zoom(f) { if (+f) zoomAt(+f); else Object.assign(view, { cx: MW / 2, cy: MH / 2, z: 1 }); },
  fly(cid) { const [x, y] = proj(city(cid).lon, city(cid).lat); Object.assign(view, { cx: x, cy: y, z: Math.max(view.z, 3) }); S.sel = cid; },
});

function mapView() {
  const pins = COPIES.flatMap(dx => CITIES.map(c => {
    const [x0, y] = proj(c.lon, c.lat), x = x0 + dx, mine = locIn(c.id);
    const f = mine ? bwUsed(mine) / (bwCap(mine) + cableSpare(mine)) : 0, net = f >= 1 ? 'net2' : f >= NET_WARN ? 'net1' : ''; // live, not l.netWarn (daily)
    const [tx, ty, ta] = { up: [0, -10, 'middle'], down: [0, 18, 'middle'], left: [-10, 4, 'end'] }[c.lbl] ?? [10, 4, 'start'];
    return `<g class="pin ${mine ? 'own' : ''} ${laying !== null && mine ? 'tap' : ''} ${S.sel === c.id ? 'sel' : ''} ${net}" data-act="pin" data-arg="${c.id}" data-x="${x}" data-y="${y}">
      ${mine ? '<rect class="ring" x="-6" y="-6" width="12" height="12"/>' : ''}
      <rect class="hit" x="-12" y="-12" width="24" height="24"/><rect class="dot" x="-5" y="-5" width="10" height="10"/>
      <text x="${tx}" y="${ty}" text-anchor="${ta}">${c.name} <tspan class="t${costTier(c).length}">${costTier(c)}</tspan></text></g>`;
  })).join('');
  const regions = Object.entries(REGIONS).map(([r, [n]]) => `<div class="reg"><span>${n}</span>${bar(bestChance(r), false)}</div>`).join('');
  return `<div class="mapwrap">
    <svg class="map" preserveAspectRatio="xMidYMid meet"><g id="world">${land()}${cableLayer()}</g>${COPIES.filter(Boolean).map(dx => `<use href="#world" x="${dx}"/>`).join('')}${draftLine()}${pins}</svg>
    <div class="hud card ${hudMin ? 'min' : ''}"><h3>Network ${btn('hud', '', hudMin ? 'Show' : 'Hide', true, 'hudbtn')}</h3><div class="hudbody"><small class="muted">Cost level: <span class="t1">$ cheap</span> · <span class="t2">$$</span> · <span class="t3">$$$ pricey</span><br>Red pin: network over ${NET_WARN * 100}%, add IP transit</small><br>${S.locs.length} location(s) · coverage ${pct(coverage())}${regions}</div>
      <div class="mapctl">${btn('zoom', 1.4, '+')}${btn('zoom', .7, '-')}${btn('zoom', 0, 'Reset')}</div>
      <small class="muted">Drag or WASD to move · wheel to zoom</small>${cableHud()}</div>
    <aside class="drawer">${cityPanel()}</aside></div>`;
}
