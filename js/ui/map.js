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

// land rasterised once into three paths (three grass shades)
let landSVG;
function land() {
  if (landSVG) return landSVG;
  const d = ['', '', ''], s = PX - 1;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const lon = LON0 + (c + .5) * CELL, lat = LAT0 - (r + .5) * CELL;
    if (LAND.some(p => inPoly(lon, lat, p))) d[(c * 7 + r * 13) % 3] += `M${c * PX} ${r * PX}h${s}v${s}h-${s}z`;
  }
  return landSVG = ['#3b7d27', '#4a9132', '#356f23'].map((f, i) => `<path fill="${f}" d="${d[i]}"/>`).join('');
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
  if (tab !== 'map' || e.target.matches('input')) return;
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
  const own = S.locs.map(l => proj(city(l.city).lon, city(l.city).lat));
  const links = own.slice(1).map(([x, y], i) => {
    const [x0, y0] = own[i];
    return `<path class="link" d="M${x0} ${y0} Q${(x0 + x) / 2} ${Math.min(y0, y) - 30} ${x} ${y}"/>`;
  }).join('');
  const pins = CITIES.map(c => {
    const [x, y] = proj(c.lon, c.lat), mine = locIn(c.id);
    const [tx, ty, ta] = { up: [0, -10, 'middle'], down: [0, 18, 'middle'], left: [-10, 4, 'end'] }[c.lbl] ?? [10, 4, 'start'];
    return `<g class="pin ${mine ? 'own' : ''} ${S.sel === c.id ? 'sel' : ''}" data-act="sel" data-arg="${c.id}" data-x="${x}" data-y="${y}">
      ${mine ? '<rect class="ring" x="-6" y="-6" width="12" height="12"/>' : ''}
      <rect class="hit" x="-12" y="-12" width="24" height="24"/><rect class="dot" x="-5" y="-5" width="10" height="10"/>
      <text x="${tx}" y="${ty}" text-anchor="${ta}">${c.name} <tspan class="t${costTier(c).length}">${costTier(c)}</tspan></text></g>`;
  }).join('');
  const regions = Object.entries(REGIONS).map(([r, [n]]) => `<div class="reg"><span>${n}</span>${bar(bestChance(r), false)}</div>`).join('');
  return `<div class="mapwrap">
    <svg class="map" preserveAspectRatio="xMidYMid meet">${land()}${links}${pins}</svg>
    <div class="hud card"><h3>Network</h3><small class="muted">Cost level: <span class="t1">$ cheap</span> · <span class="t2">$$</span> · <span class="t3">$$$ pricey</span></small><br>${S.locs.length} location(s) · coverage ${pct(coverage())}${regions}
      <div class="mapctl">${btn('zoom', 1.4, '+')}${btn('zoom', .7, '-')}${btn('zoom', 0, 'Reset')}</div>
      <small class="muted">Drag or WASD to move · wheel to zoom</small></div>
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
      <table class="kv"><tr><td>Move-in</td><td>${money(F.open * c.rent)}</td></tr><tr><td>Presence fee</td><td>${money(F.fee * c.rent)}/mo</td></tr>
      <tr><td>Rack</td><td>${money(F.rack * c.rent)}/mo · ${F.kw} kW</td></tr><tr><td>Power</td><td>$${(c.kwh * F.pue).toFixed(3)}/kWh (PUE ${F.pue})</td></tr><tr><td>Outage risk</td><td>${pct(F.risk)}/day</td></tr></table>
      <small class="muted">Carriers: ${cheapest(F.carriers, k => CARRIERS[k].mo).map(x => CARRIERS[x].name).join(', ')}</small><br><br>
      ${btn('open', k, `Open in ${c.name}`, S.money >= F.open * c.rent, 'primary')}</div>`).join('');
    return `${head}<h2>${S.locs.length ? 'Expand to' : 'Pick your first location:'} ${c.name}</h2>
      <p class="muted">${facilitiesIn(c.id).length - 1} datacenters in ${c.name}. Prices include the local space cost (×${c.rent}).</p>${facs}`;
  }
  const F = FAC[l.fac], use = bwUsed(l), capN = bwCap(l), ru = rackUse(l), rc = rackCap(l);
  const rows = ['house', ...cheapest(F.carriers, k => trMo(l, k))].map(k => {
    const K = CARRIERS[k], n = k === 'house' ? 1 : l.tr[k] || 0;
    return `<tr title="${K.desc ?? ''}"><td>${K.name}</td><td>${K.gbps} Gb</td><td>${money(trMo(l, k))}</td><td>${pct(K.down)}</td>
      <td class="${K.q >= 0 ? 'good' : 'bad'}">${K.q > 0 ? '+' : ''}${K.q}</td><td>${n}</td>
      <td class="nowrap">${k === 'house' ? '' : btn('tr', k + ',1', '+') + btn('tr', k + ',-1', '-', n > 0)}</td></tr>`;
  }).join('');
  return `${head}<div class="card"><h3>${F.name}</h3><span class="muted">${FAC_TYPES[F.type].label} · PUE ${F.pue} · ${F.kw} kW racks</span>${procon(F.pro, F.con)}<br>
    ${srvAt(l).length} servers · ${custAt(l).length} customers · ${money(FAC[l.fac].fee * c.rent)}/mo<br>
    Network ${use.toFixed(2)} / ${capN.toFixed(1)} Gbps ${bar(use / capN)}
    Racks ${l.racks} · ${ru.u}/${rc.u} U · ${(ru.w / 1000).toFixed(1)}/${(rc.w / 1000).toFixed(0)} kW ${bar(rc.u ? Math.max(ru.u / rc.u, ru.w / rc.w) : 0)}
    <span class="muted">Network quality ${quality(l).toFixed(1)}</span><br><br>
    ${btn('here', '', 'Manage servers here', true, 'primary')} ${btn('close', '', 'Close location', !srvAt(l).length)}</div>
    <h2>IP transit</h2><table class="tight"><tr><th>Carrier</th><th>Unit</th><th>$/mo</th><th>Down</th><th>Q</th><th>#</th><th></th></tr>${rows}</table>
    <p class="muted">1 GB of customer RAM uses ~${GBPS_PER_GB * 1000} Mbps. Transit here costs ×${c.tr} the base price. Two carriers keep you online when one fails.</p>`;
}
