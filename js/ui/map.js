// Full-screen pixel world map: drag to pan, wheel to zoom, WASD/arrows to move. City drawer on the right.
const CELL = 2, PX = 6, LON0 = -170, LAT0 = 80, COLS = 180, ROWS = 69;
const MW = COLS * PX, MH = ROWS * PX;
const proj = (lon, lat) => [(lon - LON0) / CELL * PX, (LAT0 - lat) / CELL * PX];
const view = { cx: MW / 2, cy: MH / 2, z: 1 };

function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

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
  const at = (c, r) => LAND.some(p => inPoly(LON0 + (c + .5) * CELL, LAT0 - (r + .5) * CELL, p));
  const grid = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => at(c, r)));
  const isLand = (c, r) => grid[r]?.[c] ?? false, d = {}, s = PX - 1;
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
  view.z = clamp(view.z, 1, 10);
  view.cx = clamp(view.cx, 0, MW); view.cy = clamp(view.cy, 0, MH);
  const w = Math.max(MW, MH / ar) / view.z, h = w * ar;
  svg.setAttribute('viewBox', `${view.cx - w / 2} ${view.cy - h / 2} ${w} ${h}`);
  svg.classList.toggle('zoomed', view.z >= 2.2);
  const k = 1 / view.z; // pins and labels keep the same screen size at any zoom
  svg.querySelectorAll('.pin').forEach(p => p.setAttribute('transform', `translate(${p.dataset.x},${p.dataset.y}) scale(${k})`));
  return { w, r };
}

function zoomAt(f, x = view.cx, y = view.cy) {
  const z = clamp(view.z * f, 1, 10), k = view.z / z;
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

function cityPanel() {
  const c = city(S.sel), l = locIn(c.id);
  const jump = S.locs.length ? `<div class="jump">${S.locs.map(x => btn('fly', x.city, city(x.city).name, true, x.city === c.id ? 'on' : '')).join('')}</div>` : '';
  const head = `${jump}<div class="card"><h3>${c.name} <span class="muted">· ${REGIONS[c.reg][0]}</span></h3>${procon(c.pro, c.con)}<br>
    <table class="kv"><tr><td>Cost level</td><td class="t${costTier(c).length}">${costTier(c)} (index ${costIndex(c).toFixed(2)})</td></tr>
    <tr><td>Power</td><td>$${c.kwh.toFixed(2)}/kWh</td></tr><tr><td>Space cost</td><td>×${c.rent}</td></tr><tr><td>Transit price</td><td>×${c.tr}</td></tr>
    <tr><td>Hardware import</td><td>×${c.imp ?? 1}</td></tr><tr><td>Disaster risk</td><td>${pct(c.risk)}/day</td></tr>
    ${c.bridge ? `<tr><td>Cable reach</td><td>${Object.entries(c.bridge).map(([r, v]) => `${REGIONS[r][0]} ${pct(v)}`).join(', ')}</td></tr>` : ''}</table></div>`;
  if (!l) {
    const facs = facilitiesIn(c.id).map(([k, F]) => (F.stage ?? 0) > S.stage ? locked(F.name, F.stage) : `<div class="card"><h3>${F.name}</h3>
      <span class="muted">${FAC_TYPES[F.type].label} · ${F.key === 'local' ? 'independent' : 'operated by ' + F.op}</span>${procon(F.pro, F.con)}<br>
      <table class="kv"><tr><td>Move-in</td><td>${money(openCost(F, c))}${expandMult(F) > 1 ? ` <small class="muted">(×${expandMult(F)} for location #${S.locs.length + 1})</small>` : ''}</td></tr><tr><td>Presence fee</td><td>${money(F.fee * c.rent)}/mo</td></tr>
      <tr><td>Rack</td><td>${money(F.rack * c.rent)}/mo · ${F.kw} kW</td></tr><tr><td>Power</td><td>$${(c.kwh * F.pue).toFixed(3)}/kWh (PUE ${F.pue})</td></tr><tr><td>Outage risk</td><td>${pct(F.risk)}/day</td></tr>
      <tr><td>Servers here</td><td>${(n => `reseller from $${Math.min(...n.map(x => x.perGb)).toFixed(2)}/GB (${n.length} nodes)`)(resellNodesAt({ fac: k, city: c.id }))}, ${rentedAt({ fac: k, city: c.id }).length} dedicated models</td></tr></table>
      <small class="muted" title="${cheapest(F.carriers, k => CARRIERS[k].mo).map(x => CARRIERS[x].name).join(', ')}">${F.carriers.length} carriers on site${F.carriers.includes('ix') ? ' + IX' : ''}: ${cheapest(F.carriers, k => CARRIERS[k].mo).filter(k => k !== 'ix').slice(0, 4).map(x => CARRIERS[x].name).join(', ')}${F.carriers.length > 5 ? ', ...' : ''}</small><br><br>
      ${btn('open', k, `Open in ${c.name}`, S.money >= openCost(F, c), 'primary')}</div>`).join('');
    return `${head}<h2>${S.locs.length ? 'Expand to' : 'Pick your first location:'} ${c.name}</h2>
      <p class="muted">${facilitiesIn(c.id).length - 1} datacenters in ${c.name}. Prices include the local space cost (×${c.rent}).</p>${facs}`;
  }
  const F = FAC[l.fac], use = bwUsed(l), capN = bwCap(l), ru = rackUse(l), rc = rackCap(l);
  const sold = [...new Set([...F.carriers, ...Object.keys(l.tr).filter(k => l.tr[k] > 0)])]; // old saves may hold carriers no longer on site
  const rows = ['house', ...cheapest(sold, k => trMo(l, k))].map(k => {
    const K = CARRIERS[k], n = k === 'house' ? 1 : l.tr[k] || 0, lock = (K.stage ?? 0) > S.stage;
    return `<tr title="${K.desc ?? ''}"><td>${K.tier}</td><td>${K.name}<br><small class="muted">${K.gbps} Gbps · ${pct(K.down)} down/day${lock ? ` · ${STAGES[K.stage].name}` : ''}</small></td><td>${money(trMo(l, k))}</td>
      <td class="${K.q >= 0 ? 'good' : 'bad'}">${K.q > 0 ? '+' : ''}${K.q}</td><td>${n}</td>
      <td class="nowrap">${k === 'house' ? '' : btn('tr', k + ',1', '+', !lock && F.carriers.includes(k)) + btn('tr', k + ',-1', '-', n > 0)}</td></tr>`;
  }).join('');
  return `${head}<div class="card"><h3>${F.name}</h3><span class="muted">${FAC_TYPES[F.type].label} · PUE ${F.pue} · ${F.kw} kW racks</span>${procon(F.pro, F.con)}<br>
    ${srvAt(l).length} servers · ${custAt(l).length} customers · ${money(FAC[l.fac].fee * c.rent)}/mo<br>
    Network ${use.toFixed(2)} / ${capN.toFixed(1)} Gbps ${bar(use / capN)}
    Racks ${l.racks} · ${ru.u}/${rc.u} U · ${(ru.w / 1000).toFixed(1)}/${(rc.w / 1000).toFixed(0)} kW ${bar(rc.u ? Math.max(ru.u / rc.u, ru.w / rc.w) : 0)}
    <span class="muted">Network quality ${quality(l).toFixed(1)}</span><br><br>
    ${btn('here', '', 'Manage servers here', true, 'primary')} ${btn('close', '', 'Close location', !srvAt(l).length)}</div>
    <h2>IP transit</h2><table class="tight"><tr><th>Tier</th><th>Carrier</th><th>$/mo</th><th>Q</th><th>#</th><th></th></tr>${rows}</table>
    <p class="muted">1 GB of customer RAM uses ~${GBPS_PER_GB * 1000} Mbps. Transit here costs ×${c.tr} the base price. Tier 1 reaches the whole internet on its own; tier 2 is cheaper or regional. Hover a carrier for details. Two carriers keep you online when one fails. Spare capacity also soaks up DDoS traffic your protection lets through.</p>
    <h2>DDoS protection</h2><div class="card">${DDOS.map((t, i) => {
      const lock = (t.stage ?? 0) > S.stage;
      return `<div class="tier ${i === l.ddos ? 'cur' : ''}"><b>${t.name}</b> <span class="muted">${money(t.mo)}/mo · absorbs ${t.gbps} Gbps</span><br>
        ${i === l.ddos ? tag('Active', 'ok') : btn('ddos', i, lock ? `Needs ${STAGES[t.stage].name}` : 'Switch', !lock)}</div>`;
    }).join('')}<b>Filtering here: ${ddosCap(l)} Gbps</b> (tier + DDoS-filtered transit).<br><span class="muted">Attacks bigger than this spill into your spare transit; if that is full, ${c.name} goes offline.</span></div>
    ${cablePanel(l)}${relocatePanel(l)}`;
}
