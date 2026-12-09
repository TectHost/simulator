// Private cables on the map: you lay them yourself. "Lay cable" in the map HUD, click one of your locations,
// then another; a dashed line follows the pointer until you confirm the quote. Nothing is linked by default.
let laying = null; // null: off, 0: pick the first end, a location id: first end picked

function cableLayer() {
  const at = l => proj(city(l.city).lon, city(l.city).lat);
  const lit = S.cables.map(k => {
    const [x0, y0] = at(loc(k.a)), [x1, y] = at(loc(k.b)), x = x1 + Math.round((x0 - x1) / MW) * MW; // the short way round the loop
    return `<path class="cable${k.lit ? '' : ' wip'}" d="M${x0} ${y0} Q${(x0 + x) / 2} ${Math.max(y0, y) + 20} ${x} ${y}"/>`;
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
    const label = p => `${CABLE.kinds[p.kind].name} ${CABLE.caps[p.tier]} Gbps · ${money(p.up)} + ${money(p.mo)}/mo · ${p.days} days`;
    modal({ title: `Lay cable ${route}?`, body: `${q.options[0].km.toLocaleString()} km ${q.options[0].sea ? 'subsea' : 'over land'}. The cable is its own pipe: it never uses your IP transit, and each end can borrow the other's spare transit up to its capacity.`,
      fields: [{ name: 'plan', label: 'Cable', value: '', options: q.options.map(p => [`${p.kind},${p.tier}`, label(p)]) }], ok: 'Order cable', onOk(v) {
        const p = q.options.find(o => `${o.kind},${o.tier}` === v.plan) || q.options[0];
        if (S.money < p.up) return `Not enough money: it costs ${money(p.up)}.`;
        S.sel = a.city; A.cable(`${l.id},${p.kind},${p.tier}`); laying = null;
      } });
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

// the drawer lists the cables of the open location, building ones included
function cablePanel(l) {
  if (S.stage < 3) return `<h2>Private cables</h2>${locked('Private cables', 3)}`;
  const mine = S.cables.filter(k => k.a === l.id || k.b === l.id).map(k => {
    const u = cableUpgrade(k), p = cablePeer(k, l), left = d => Math.max(1, Math.ceil((d - S.hour) / 24));
    const state = !k.lit ? `Ready in ${left(k.ready)} days` : k.next ? `${CABLE.caps[k.next.tier]} Gbps in ${left(k.next.ready)} days` : '';
    return `<tr><td>${city(p.city).name}</td><td>${CABLE.kinds[k.kind].name} ${k.km.toLocaleString()} km ${cableSea(k) ? 'subsea' : 'land'}</td><td>${CABLE.caps[k.tier]} Gbps${state ? `<br><small class="muted">${state}</small>` : ''}</td>
      <td>${k.lit ? money(cableMo(k)) + '/mo' : '-'}</td><td>${u ? btn('cableUp', k.a + ',' + k.b, `${CABLE.caps[u.tier]} Gbps: ${money(u.up)}`, S.money >= u.up) : ''} ${btn('cutCable', k.a + ',' + k.b, 'Cut')}</td></tr>`;
  }).join('');
  return `<h2>Private cables</h2><p class="muted">A cable is its own pipe between two of your locations: it never uses your IP transit. Each end borrows the other's spare transit up to the cable's Gbps
    when its own fails or is attacked, and serves the other end's region at ${pct(CABLE.reach)} reach. One end must be your own facility. Use <b>Lay cable</b> on the map to order one:
    ${Object.values(CABLE.kinds).map(K => `<b>${K.name}</b> (${K.note})`).join(', ')}.</p>
    ${mine ? `<table class="tight"><tr><th>Linked to</th><th>Kind</th><th>Capacity</th><th>Cost</th><th></th></tr>${mine}</table>` : '<p class="muted">No cables here yet.</p>'}`;
}
