// Private cables on the map: you lay them yourself. "Lay cable" in the map HUD, click one of your locations,
// then another; a dashed line follows the pointer until you confirm the quote. Nothing is linked by default.
let laying = null; // null: off, 0: pick the first end, a location id: first end picked

function cableLayer() {
  const at = l => proj(city(l.city).lon, city(l.city).lat);
  const lit = S.cables.map(k => {
    const [x0, y0] = at(loc(k.a)), [x1, y] = at(loc(k.b)), x = x1 + Math.round((x0 - x1) / MW) * MW; // the short way round the loop
    return `<path class="cable" d="M${x0} ${y0} Q${(x0 + x) / 2} ${Math.max(y0, y) + 20} ${x} ${y}"/>`;
  }).join('');
  return lit;
}
// outside the looped world group: one dashed line, from the copy of the first end nearest the pointer
const draftLine = () => laying ? '<path class="draft" id="draft"/>' : '';

function cableHud() {
  if (S.stage < 3) return `<small class="muted">Private cables unlock at ${STAGES[3].name}.</small>`;
  const hint = laying === null ? '' : laying ? `From <b>${city(loc(laying).city).name}</b>: click the other end · Esc cancels` : 'Click the first of your locations';
  return `<div class="mapctl">${btn('layCable', '', laying === null ? 'Lay cable' : 'Cancel', S.locs.length > 1, laying === null ? '' : 'on')}</div>
    ${hint ? `<small class="good">${hint}</small>` : ''}`;
}

Object.assign(A, {
  layCable() { laying = laying === null ? 0 : null; },
  // map pins: normally select the city; while laying a cable they pick its ends
  pin(cid) {
    if (laying === null) return void (S.sel = cid);
    const l = locIn(cid);
    if (!l) return sfx('deny'); // cables only run between your own locations
    if (!laying || laying === l.id) { laying = l.id; S.sel = cid; return; }
    const a = loc(laying), q = cableQuote(a, l), route = `${city(a.city).name} - ${city(l.city).name}`;
    if (q.why) return notice(`Can't lay ${route}`, q.why);
    ask(`Lay cable ${route}?`, `${q.km.toLocaleString()} km ${q.sea ? 'subsea' : 'over land'}: <b>${money(q.up)}</b> to build, then ${money(q.mo)}/mo.
      ${CABLE.gbps} Gbps between both sites.`, 'Build cable', () => {
      if (S.money < q.up) return `Not enough money: it costs ${money(q.up)}.`;
      S.sel = a.city; A.cable(l.id); laying = null;
    });
  },
});

// the draft line follows the pointer from the first end
document.addEventListener('pointermove', e => {
  const d = laying && $('#draft'), svg = d && e.target.closest?.('svg.map');
  if (!svg) return;
  const [x, y0] = proj(city(loc(laying).city).lon, city(loc(laying).city).lat), p = svgPoint(svg, e), x0 = x + Math.round((p.x - x) / MW) * MW;
  d.setAttribute('d', `M${x0} ${y0} L${p.x} ${p.y}`);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && laying !== null && !dlg) { laying = null; render(); } });

// the drawer lists the cables of the open location
function cablePanel(l) {
  if (S.stage < 3) return `<h2>Private cables</h2>${locked('Private cables', 3)}`;
  const mine = cablesAt(l).map(k => `<tr><td>${city(cablePeer(k, l).city).name}</td><td>${k.km.toLocaleString()} km ${cableKind(k) === CABLE.sea ? 'subsea' : 'land'}</td>
    <td>${money(cableMo(k))}/mo</td><td>${btn('cutCable', k.a + ',' + k.b, 'Cut')}</td></tr>`).join('');
  return `<h2>Private cables</h2><p class="muted">${CABLE.gbps} Gbps between two of your locations. Each end borrows the other's spare transit when its own fails or is attacked,
    and serves the other end's region at ${pct(CABLE.reach)} reach. One end must be your own facility. Use <b>Lay cable</b> on the map to draw one.</p>
    ${mine ? `<table class="tight"><tr><th>Linked to</th><th>Route</th><th>Cost</th><th></th></tr>${mine}</table>` : '<p class="muted">No cables here yet.</p>'}`;
}
