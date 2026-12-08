// Full-screen pixel world map: drag to pan, wheel to zoom, WASD/arrows to move. City drawer on the right.
const CELL = LAND_CELL, PX = 3, LON0 = LAND_LON0, LAT0 = LAND_LAT0, COLS = LAND_COLS, ROWS = LAND_ROWS.length;
const MW = COLS * PX, MH = ROWS * PX;
const proj = (lon, lat) => [(lon - LON0) / CELL * PX, (LAT0 - lat) / CELL * PX];
const view = { cx: MW / 2, cy: MH / 2, z: 1 };

// Terrain colours, three shades each so blocks read as voxels; picked by a fixed hash so they never flicker.
const TERRAIN = {
  grass: ['#3b7d27', '#4a9132', '#356f23'], taiga: ['#2c5e24', '#336b29', '#28541f'],
  sand: ['#b89b55', '#c4a862', '#a98d4b'], ice: ['#d4dedc', '#e4ebe8', '#c3cfcc'], shallow: ['#1b3a55', '#1d3f5c', '#193650'],
};
const biome = (lon, lat) => Math.abs(lat) > ICE_LAT || (lon > -60 && lon < -15 && lat > 60) ? 'ice' // Greenland
  : DESERTS.some(([a, b, c, d]) => lon >= a && lon <= c && lat >= b && lat <= d) ? 'sand' : lat > TAIGA_LAT ? 'taiga' : 'grass';

// land rasterised once into one path per colour
let landSVG;
function land() {
  if (landSVG) return landSVG;
  // rows are run lengths, water first: '3 2 1' = 3 water, 2 land, 1 water
  const grid = LAND_ROWS.map(row => row.split(' ').flatMap((n, i) => Array(+n).fill(i % 2 === 1)));
  const isLand = (c, r) => grid[r]?.[c] ?? false, d = {}, s = PX - .5;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const lon = LON0 + (c + .5) * CELL, lat = LAT0 - (r + .5) * CELL;
    const kind = isLand(c, r) ? biome(lon, lat) : [-1, 0, 1].some(i => [-1, 0, 1].some(j => isLand(c + i, r + j))) ? 'shallow' : null;
    if (!kind) continue;
    const key = TERRAIN[kind][(c * 7 + r * 13) % 3];
    d[key] = (d[key] || '') + `M${c * PX} ${r * PX}h${s}v${s}h-${s}z`;
  }
  return landSVG = Object.entries(d).map(([f, p]) => `<path fill="${f}" d="${p}"/>`).join('');
}

function applyView() {
  const svg = $('svg.map');
  if (!svg) return;
  const r = svg.getBoundingClientRect(), ar = r.height / r.width || .45;
  view.z = clamp(view.z, 1, 20);
  view.cx = clamp(view.cx, 0, MW); view.cy = clamp(view.cy, 0, MH);
  const w = Math.max(MW, MH / ar) / view.z, h = w * ar;
  svg.setAttribute('viewBox', `${view.cx - w / 2} ${view.cy - h / 2} ${w} ${h}`);
  svg.classList.toggle('zoomed', view.z >= 2.2);
  const k = 1 / view.z; // pins and labels keep the same screen size at any zoom
  svg.querySelectorAll('.pin').forEach(p => p.setAttribute('transform', `translate(${p.dataset.x},${p.dataset.y}) scale(${k})`));
  return { w, r };
}

function zoomAt(f, x = view.cx, y = view.cy) {
  const z = clamp(view.z * f, 1, 20), k = view.z / z;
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
  zoom(f) { if (+f) zoomAt(+f); else Object.assign(view, { cx: MW / 2, cy: MH / 2, z: 1 }); },
  fly(cid) { const [x, y] = proj(city(cid).lon, city(cid).lat); Object.assign(view, { cx: x, cy: y, z: Math.max(view.z, 3) }); S.sel = cid; },
});

function mapView() {
  const pins = CITIES.map(c => {
    const [x, y] = proj(c.lon, c.lat), mine = locIn(c.id);
    const f = mine ? bwUsed(mine) / (bwCap(mine) + cableSpare(mine)) : 0, net = f >= 1 ? 'net2' : f >= NET_WARN ? 'net1' : ''; // live, not l.netWarn (daily)
    const [tx, ty, ta] = { up: [0, -10, 'middle'], down: [0, 18, 'middle'], left: [-10, 4, 'end'] }[c.lbl] ?? [10, 4, 'start'];
    return `<g class="pin ${mine ? 'own' : ''} ${laying !== null && mine ? 'tap' : ''} ${S.sel === c.id ? 'sel' : ''} ${net}" data-act="pin" data-arg="${c.id}" data-x="${x}" data-y="${y}">
      ${mine ? '<rect class="ring" x="-6" y="-6" width="12" height="12"/>' : ''}
      <rect class="hit" x="-12" y="-12" width="24" height="24"/><rect class="dot" x="-5" y="-5" width="10" height="10"/>
      <text x="${tx}" y="${ty}" text-anchor="${ta}">${c.name} <tspan class="t${costTier(c).length}">${costTier(c)}</tspan></text></g>`;
  }).join('');
  const regions = Object.entries(REGIONS).map(([r, [n]]) => `<div class="reg"><span>${n}</span>${bar(bestChance(r), false)}</div>`).join('');
  return `<div class="mapwrap">
    <svg class="map" preserveAspectRatio="xMidYMid meet">${land()}${cableLayer()}${pins}</svg>
    <div class="hud card"><h3>Network</h3><small class="muted">Cost level: <span class="t1">$ cheap</span> · <span class="t2">$$</span> · <span class="t3">$$$ pricey</span><br>Red pin: network over ${NET_WARN * 100}%, add IP transit</small><br>${S.locs.length} location(s) · coverage ${pct(coverage())}${regions}
      <div class="mapctl">${btn('zoom', 1.4, '+')}${btn('zoom', .7, '-')}${btn('zoom', 0, 'Reset')}</div>
      <small class="muted">Drag or WASD to move · wheel to zoom</small>${cableHud()}</div>
    <aside class="drawer">${cityPanel()}</aside></div>`;
}
