// Cards for js/core/planner.js: Plans tab (match all + undo, cost per GB), city drawer (scenario), Servers tab (bulk, refresh, presets).
const undoLeft = () => priceUndo ? Math.ceil((PRICE_UNDO_MS - (Date.now() - priceUndo.at)) / 1000) : 0;
function plannerCards() {
  const rows = gbCosts(), sale = S.customers.length ? sum(S.customers, c => c.ram * c.price) / sum(S.customers, c => c.ram) : 0;
  const cheap = cheapest(Object.keys(CATS).filter(k => S.plans[k].on), k => S.plans[k].price)[0];
  return `<div class="card">${btn('matchAll', '', 'Match market on all plans')} ${undoLeft() > 0 ? btn('undoPrices', '', `Undo (${undoLeft()} s)`, true, 'primary') : ''}</div>
    <h2>Cost per GB</h2><p class="muted">What a GB of RAM costs you a month at each location: power, space, transit, other fees and owned hardware spread over 3 years.<br>
      ${sale ? `<span>Your customers pay $${sale.toFixed(2)}/GB on average.</span><br>` : ''}${cheap ? `<span>Your cheapest plan is $${S.plans[cheap].price.toFixed(2)}/GB (${CATS[cheap].name}).</span>` : ''}</p>
    ${rows.length ? `<table class="tight"><tr><th>Location</th><th>GB</th><th>Power</th><th>Space</th><th>Transit</th><th>Hardware</th><th>Per GB</th></tr>
      ${rows.map(r => `<tr><td>${city(r.l.city).name}</td><td>${r.gb}</td><td>${money(r.power)}</td><td>${money(r.space)}</td><td>${money(r.tr)}</td><td>${money(r.hw)}</td>
        <td><b class="${cheap && r.perGb > S.plans[cheap].price ? 'bad' : 'good'}">$${r.perGb.toFixed(2)}</b></td></tr>`).join('')}</table>` : '<p class="muted">No servers yet.</p>'}`;
}

const SCEN_N = [5, 10, 20, 50];
Object.assign(A, { scenN(n) { S.scenN = +n; } });
// extra rows for a datacenter card in the city drawer
function scenRows(F, c) {
  const n = S.scenN ?? 10, sc = scenario(F, c, n);
  return `<tr><td>If you run</td><td>${SCEN_N.map(x => btn('scenN', x, `${x}`, true, x === n ? 'on' : '')).join('')} servers of the current build</td></tr>
    <tr><td>Monthly cost</td><td><b>${money(sc.total)}</b> <span class="muted">(${sc.racks} rack(s) ${money(sc.space)} · power ${money(sc.power)} · hardware ${money(sc.hw)}, transit extra)</span></td></tr>
    <tr><td>Break-even</td><td><b>${sc.need}</b> customers at ${money(avgSale())}/mo each <span class="muted">(${sc.gb} GB holds about ${sc.fit})</span></td></tr>`;
}

const bulkOpts = (k, list) => list.map(([v, name]) => btn('bulkF', `${k}:${v}`, name, true, String(bulk[k]) === String(v) ? 'on' : '')).join('');
function bulkCard() {
  if (S.servers.length < 2) return '';
  const list = bulkList(), picked = list.filter(s => bulk.pick.includes(s.id));
  return `<div class="card"><h3>Bulk actions</h3><span class="muted">Location</span> ${bulkOpts('loc', S.locs.map(l => [l.id, city(l.city).name]))}<br>
    <span class="muted">Grade</span> ${bulkOpts('grade', [['bud', 'Budget'], ['std', 'Standard'], ['pre', 'Premium']])}
    <span class="muted">Age</span> ${bulkOpts('age', [['new', 'under 1 yr'], ['mid', '1-4 yr'], ['old', '4 yr+']])}
    <p class="muted">${list.length} match. ${btn('bulkAll', '', picked.length === list.length && list.length ? 'Clear' : 'Pick all')} ${btn('bulkCancel', '', `Cancel ${picked.length} picked`, picked.length > 0)}</p>
    ${list.slice(0, 40).map(s => btn('bulkPick', s.id, `${s.name} · ${city(loc(s.loc).city).name} · ${s.used}/${s.ram} GB`, true, bulk.pick.includes(s.id) ? 'on' : '')).join('')}</div>`;
}

function refreshCard() {
  const r = refreshList();
  if (!r.length) return '';
  return `<div class="card"><h3>Hardware refresh</h3><span class="muted">Owned servers over ${REFRESH_YEARS} years old: extra power they draw against new parts, and the net cost of replacing them.</span>
    <table class="tight"><tr><th>Server</th><th>Extra power</th><th>Net cost</th><th>Payback</th></tr>${r.map(x => `<tr><td>${x.s.name}</td><td>${money(x.extra)}/mo</td><td>${money(x.net)}</td>
      <td class="${x.flag ? 't3' : 't1'}">${x.payback === Infinity ? 'never' : `${x.payback.toFixed(0)} mo`}${x.flag ? ' · refresh' : ''}</td></tr>`).join('')}</table></div>`;
}

function presetCard(l) {
  const p = S.presets ?? [], b = S.build;
  return `<div class="card"><h3>Saved builds</h3>${btn('presetSave', '', 'Save current build', p.length < MAX_PRESETS && !p.some(x => x.cpu === b.cpu && x.ram === b.ram && x.sto === b.sto))}
    ${cheapest(p.map((x, i) => ({ ...x, i, cost: partsCost(x.cpu, x.ram, x.sto) * (city(l.city).imp ?? 1) })), x => x.cost).map(x => `<div>${btn('presetBuy', x.i, `Buy ${CPUS[x.cpu].name} ${x.ram} GB ${STORAGE[x.sto].name}<small>${money(x.cost)}</small>`, S.stage >= 2 && S.money >= x.cost, 'primary')} ${btn('presetDel', x.i, 'x')}</div>`).join('')}</div>`;
}
