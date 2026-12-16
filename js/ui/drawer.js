// City drawer on the right of the map: a short city header, then tabs so only one topic shows at a time.
// Your location: Status, Transit, Protect, Backups, Cables, Move. Any other city: Datacenters, City.
let dtab = 'status';
// the tab strip scrolls by itself when the tabs do not fit: keep its position across renders and the open tab in view
function keepTabs(left) {
  const s = $('.dtabs'), on = s?.querySelector('.on');
  if (!s) return;
  s.scrollLeft = left;
  if (on && (on.offsetLeft < s.scrollLeft || on.offsetLeft + on.offsetWidth > s.scrollLeft + s.clientWidth)) s.scrollLeft = on.offsetLeft - 24;
}

function cityPanel() {
  const c = city(S.sel), l = locIn(c.id);
  const jump = S.locs.length ? `<div class="jump">${S.locs.map(x => btn('fly', x.city, city(x.city).name, true, x.city === c.id ? 'on' : '')).join('')}</div>` : '';
  const head = `${jump}<div class="dhead"><h3>${c.name} <span class="muted">· ${REGIONS[c.reg][0]}</span> <span class="t${costTier(c).length}">${costTier(c)}</span></h3>${procon(c.pro, c.con)}</div>`;
  const tabs = l ? { status: ['Status', () => statusPane(l)], transit: ['Transit', () => transitPane(l)], protect: ['Protect', () => protectPane(l)], backups: ['Backups', () => bkPanel(l)],
    cables: ['Cables', () => cablePanel(l)], sell: ['Sell', () => sellPane(l)], move: ['Move', () => relocatePanel(l)] }
    : { dcs: ['Datacenters', () => dcsPane(c)], city: ['City', () => cityPane(c)] };
  const cur = tabs[dtab] ? dtab : Object.keys(tabs)[0], hot = l && bwUsed(l) >= NET_WARN * (bwCap(l) + cableSpare(l));
  const nav = Object.entries(tabs).map(([k, [name]]) => btn('dtab', k, name, true, `${k === cur ? 'on' : ''} ${k === 'transit' && hot ? 'warn' : ''}`)).join('');
  return `${head}<div class="dtabs">${nav}</div><div class="dpane">${tabs[cur][1]()}</div>`;
}

const cityPane = c => `<div class="card"><h3>City</h3><table class="kv"><tr><td>Cost level</td><td class="t${costTier(c).length}">${costTier(c)} (index ${costIndex(c).toFixed(2)})</td></tr>
  <tr><td>Power</td><td>$${c.kwh.toFixed(2)}/kWh</td></tr><tr><td>Space cost</td><td>×${c.rent}</td></tr><tr><td>Transit price</td><td>×${c.tr}</td></tr>
  <tr><td>Hardware import</td><td>×${c.imp ?? 1}</td></tr><tr><td>Currency</td><td>${c.reg === 'NA' ? 'US dollar' : `×${fxOf(c.reg).toFixed(2)} of its start value`}</td></tr><tr><td>Corporate tax</td><td class="t${taxTier(c)}">${pct(TAX.rate[c.reg])} (${'$'.repeat(taxTier(c))})</td></tr><tr><td>Disaster risk</td><td>${pct(c.risk)}/day</td></tr>
  ${c.bridge ? `<tr><td>Cable reach</td><td>${Object.entries(c.bridge).map(([r, v]) => `${REGIONS[r][0]} ${pct(v)}`).join(', ')}</td></tr>` : ''}</table></div>`;

function dcsPane(c) {
  const facs = facilitiesIn(c.id).map(([k, F]) => (F.stage ?? 0) > S.stage ? locked(F.name, F.stage) : `<div class="card"><h3>${F.name}</h3>
    <span class="muted">${FAC_TYPES[F.type].label} · ${F.key === 'local' ? 'independent' : 'operated by ' + F.op}</span>${procon(F.pro, F.con)}<br>
    <table class="kv"><tr><td>Move-in</td><td>${money(openCost(F, c))}${expandMult(F) > 1 ? ` <small class="muted">(×${expandMult(F)} for location #${S.locs.length + 1})</small>` : ''}</td></tr><tr><td>Presence fee</td><td>${money(F.fee * c.rent)}/mo</td></tr>
    <tr><td>Rack</td><td>${money(F.rack * c.rent)}/mo · ${F.kw} kW</td></tr><tr><td>${term('PUE', 'Power')}</td><td>$${(c.kwh * F.pue).toFixed(3)}/kWh (PUE ${F.pue})</td></tr><tr><td>Outage risk</td><td>${pct(F.risk)}/day</td></tr>
    ${scenRows(F, c)}<tr><td>Servers here</td><td>${(n => `reseller from $${Math.min(...n.map(x => x.perGb)).toFixed(2)}/GB (${n.length} nodes)`)(resellNodesAt({ fac: k, city: c.id }))}, ${rentedAt({ fac: k, city: c.id }).length} dedicated models</td></tr></table>
    ${carrierLine(F)}<br><br>
    ${btn('open', k, `Open in ${c.name}`, S.money >= openCost(F, c), 'primary')}</div>`).join('');
  return `<h2>${S.locs.length ? 'Expand to' : 'Pick your first location:'} ${c.name}</h2>
    <p class="muted">${facilitiesIn(c.id).length - 1} datacenters in ${c.name}. Prices include the local space cost (×${c.rent}).</p>${facs}`;
}

// the one screen to check a location at a glance; the other tabs hold the controls
function statusPane(l) {
  const c = city(l.city), F = FAC[l.fac], use = bwUsed(l), capN = bwCap(l), ru = rackUse(l), rc = rackCap(l);
  return `<div class="card"><h3>${F.name}</h3><span class="muted">${FAC_TYPES[F.type].label} · PUE ${pueNow(l).toFixed(2)} · ${F.kw} kW racks</span>${procon(F.pro, F.con)}<br>
    ${building(l) ? `<b class="t2">Under construction: ready on day ${l.built} (permits take ${PERMIT[c.id] ?? 1}x the usual time here).</b><br>` : ''}${srvAt(l).length} servers · ${custAt(l).length} customers · ${money(FAC[l.fac].fee * c.rent)}/mo<br>
    Network ${use.toFixed(2)} / ${capN.toFixed(1)} Gbps ${bar(use / capN)}
    Racks ${l.racks} · ${ru.u}/${rc.u} U · ${(ru.w / 1000).toFixed(1)}/${(rc.w / 1000).toFixed(0)} kW ${bar(rc.u ? Math.max(ru.u / rc.u, ru.w / rc.w) : 0)}
    <table class="kv"><tr><td>Network quality</td><td>${quality(l).toFixed(1)}</td></tr><tr><td>DDoS protection</td><td>${DDOS[l.ddos].name} · ${ddosCap(l)} Gbps</td></tr>
    <tr><td>Power</td><td>${REDUNDANCY[l.red ?? 0].name}</td></tr><tr><td>Outage chance</td><td>${pct(outageRisk(l))}/day</td></tr><tr><td>Evening peak</td><td>×${peakOf(l).toFixed(2)} of average load${peakOf(l) > 1.1 ? ' (customers from one time zone)' : ''}</td></tr><tr><td>Uptime, last year</td><td class="${uptime(l) >= .999 ? 't1' : uptime(l) >= .995 ? 't2' : 't3'}">${(uptime(l) * 100).toFixed(2)}%</td></tr></table><br>
    ${btn('here', '', 'Manage servers here', true, 'primary')} ${btn('close', '', 'Close location', !srvAt(l).length && !stockAt(l).length)}</div>${powerCard(l)}${cityPane(c)}`;
}

// what one carrier failing would do to the rest (also on the Transit tab)
function failText(l) {
  const w = worstCarrier(l), cut = w.load > 1, tight = w.load > NET_WARN;
  return `<p class="${tight ? 'bad' : 'muted'}">If ${w.name} fails: ${isFinite(w.load) ? `network at ${pct(w.load)}` : 'offline'}. ${!isFinite(w.load) ? "Customers can't connect until it is back: add a second carrier."
    : cut ? 'Customers lag until it is back: add a carrier with room for its traffic.' : tight ? 'The rest of your transit barely carries it: add another carrier.' : 'The rest of your transit carries it.'}</p>`;
}
// every carrier on site, cheapest first, with + and - (A.tr works on the selected city's location)
function carrierTable(l) {
  const F = FAC[l.fac];
  const sold = [...new Set([...F.carriers, ...Object.keys(l.tr).filter(k => l.tr[k] > 0)])]; // old saves may hold carriers no longer on site
  const rows = ['house', ...cheapest(sold, k => trMo(l, k))].map(k => {
    const K = CARRIERS[k], n = k === 'house' ? 1 : l.tr[k] || 0, lock = (K.stage ?? 0) > S.stage;
    return `<tr title="${K.desc ?? ''}"><td>${K.tier}</td><td>${K.name}<br><small class="muted">${K.gbps} Gbps · ${pct(K.down)} down/day${lock ? ` · ${STAGES[K.stage].name}` : ''}</small></td><td>${money(trMo(l, k))}</td>
      <td class="${K.q >= 0 ? 'good' : 'bad'}">${K.q > 0 ? '+' : ''}${K.q}</td><td>${n}</td>
      <td class="nowrap">${k === 'house' ? '' : btn('tr', k + ',1', '+', !lock && F.carriers.includes(k)) + btn('tr', k + ',-1', '-', n > 0)}</td></tr>`;
  }).join('');
  return `<table class="tight"><tr><th>Tier</th><th>Carrier</th><th>$/mo</th><th>Q</th><th>#</th><th></th></tr>${rows}</table>`;
}

function transitPane(l) {
  const c = city(l.city);
  return `<h2>IP transit</h2>Network ${bwUsed(l).toFixed(2)} / ${bwCap(l).toFixed(1)} Gbps ${bar(bwUsed(l) / bwCap(l))}
    ${failText(l)}${carrierTable(l)}
    <p class="muted">1 GB of customer RAM uses ~${GBPS_PER_GB * 1000} Mbps. Transit here costs ×${c.tr} the base price. Tier 1 reaches the whole internet on its own; tier 2 is cheaper or regional. Hover a carrier for details. Two carriers keep you online when one fails. Spare capacity also soaks up DDoS traffic your protection lets through.</p>${trafficPane(l)}`;
}

const protectPane = l => `<h2>DDoS protection</h2><div class="card">${DDOS.map((t, i) => {
    const lock = (t.stage ?? 0) > S.stage;
    return `<div class="tier ${i === l.ddos ? 'cur' : ''}"><b>${t.name}</b> <span class="muted">${money(t.mo)}/mo · absorbs ${t.gbps} Gbps</span><br>
      ${i === l.ddos ? tag('Active', 'ok') : btn('ddos', i, lock ? `Needs ${STAGES[t.stage].name}` : 'Switch', !lock)}</div>`;
  }).join('')}<b>Filtering here: ${ddosCap(l)} Gbps</b> (tier + DDoS-filtered transit).<br><span class="muted">Attacks bigger than this spill into your spare transit; if that is full, ${city(l.city).name} goes offline.</span></div>
  ${anycastCard()}${redundancyPanel(l)}${corePanel(l)}${outageTable(l)}`;

Object.assign(A, {
  dtab(k) { dtab = k; const d = $('.drawer'); if (d) d.scrollTop = 0; }, // a new tab starts at the top
});
