// Servers tab, split in two halves: offers in the selected building on the left, your whole fleet on the right. Also the server builder.
// Sections fold; which ones are folded is a per-browser view setting, not part of the save.
const FOLD_KEY = 'mchost-fold';
let fold = (() => { try { return JSON.parse(localStorage.getItem(FOLD_KEY)) || {}; } catch { return {}; } })();
Object.assign(A, { fold(k) { fold[k] = !fold[k]; localStorage.setItem(FOLD_KEY, JSON.stringify(fold)); } });
const foldBtn = (k, title, info = '') => `<button class="foldh" data-act="fold" data-arg="${k}" aria-expanded="${!fold[k]}"><i>${fold[k] ? '+' : '-'}</i>${title}${info ? `<small>${info}</small>` : ''}</button>`;
// Bought tag: a button that forgets the given recent purchases (S.bought); empty if none of the keys was bought
const boughtTag = keys => { const k = keys.filter(wasBought); return k.length ? ' ' + btn('unbuy', k.join(','), 'Bought ×', true, 'tag bought') : ''; };
Object.assign(A, { unbuy(arg) { const ks = arg.split(','); S.bought = (S.bought ?? []).filter(k => !ks.includes(k)); } });
// toggle a category in the filter; empty arg clears it
Object.assign(A, { catF(k) { catF = !k ? [] : catF.includes(k) ? catF.filter(x => x !== k) : [...catF, k]; } });
const catBar = () => catF.length ? `<p class="catbar">Showing servers that fit: ${catF.map(k => btn('catF', k, CATS[k].name, true, 'tag on')).join('')} ${btn('catF', '', 'Clear filters')}</p>` : '';
const foldSec = (k, title, info, body) => `<h2>${foldBtn(k, title, info)}</h2>${fold[k] ? '' : body}`;

// stock = free RAM on servers that fit a plan you sell. t3: can't fit its biggest size, t2: fewer than 3 of them
const liveCats = () => Object.keys(CATS).filter(k => S.plans[k].on);
const stockFree = (l, k) => sum(srvAt(l).filter(s => intake(s) && fits(s, k)), freeRam);
const stockTier = (k, free) => { const big = Math.max(...CATS[k].sizes); return free < big ? 't3' : free < 3 * big ? 't2' : 't1'; };
const stockTags = l => liveCats().map(k => { const f = stockFree(l, k); return `<span class="tag ${stockTier(k, f)}">${CATS[k].name} ${f} GB</span>`; }).join('');
function stockTable() {
  const cats = liveCats(), low = S.locs.reduce((n, l) => n + cats.filter(k => stockTier(k, stockFree(l, k)) === 't3').length, 0);
  return foldSec('stock', 'Stock', low ? `<span class="t3">${low} low</span>` : 'all ok', `<table class="tight stock"><tr><th>Free GB</th>${cats.map(k => `<th>${CATS[k].name}</th>`).join('')}</tr>
    ${S.locs.map(l => `<tr><td>${city(l.city).name}</td>${cats.map(k => { const f = stockFree(l, k); return `<td class="${stockTier(k, f)}">${f}</td>`; }).join('')}</tr>`).join('')}</table>
    <p class="muted">Red: no room for the biggest plan of that category. Gold: room for fewer than 3.</p>`);
}

// identical servers (same model, kind and monthly cost) share one fleet card; offline ones stay single for their repair button
const baseName = s => s.name.replace(/ #\d+$/, '');
const srvGroups = list => Object.values(list.reduce((m, s) => {
  const key = online(s) ? [baseName(s), s.kind, !!s.closed, Math.round(srvMo(s))].join('|') : s.id;
  (m[key] ||= []).push(s); return m;
}, {}));
// age, warranty and resale value of an owned server
const ageLine = s => { const d = (S.hour - s.since) / 24, left = WARRANTY_DAYS - d; return `${(d / 360).toFixed(1)} yr old${old(s) > 0 ? ` (CPU score ${Math.round(effSt(s))} against ${s.st} new, draws ${pct(genWatts(s) - 1)} more)` : ''} · ${s.worn ? 'no warranty' : left > 0 ? `warranty ${(left / 360).toFixed(1)} yr left` : 'out of warranty'} · resale ${money(resale(s))}`; };
// the remove button acts on one server of the group: an empty one if any (sell/cancel), else the least used (move its clients)
function srvCard(g) {
  const s = g[0], n = g.length, used = sum(g, x => x.used), ram = sum(g, x => x.ram);
  const x = g.find(x => !x.used) ?? cheapest(g, x => x.used)[0], plan = x.used && migrationPlan(x);
  return `<div class="srv" title="${s.cpuName} · ${s.cores} · ${s.ramType} · ${s.disks}">
    <div class="srvtop"><span class="led${online(s) ? '' : ' off'}"></span><b>${n > 1 ? `${baseName(s)} <span class="t2">×${n}</span>` : s.name}</b><span>${money(sum(g, srvMo))}/mo</span></div>
    <small class="${sum(g, x => srvRev(x)) >= sum(g, srvMo) ? 't1' : 't3'}">Earns ${money(sum(g, srvRev))}/mo · costs ${money(sum(g, srvMo))}/mo</small><br>
    ${s.kind === 'own' && s.since != null ? `<small class="muted">${ageLine(s)}</small><br>` : ''}${tpsLine(s)}${rebuildTag(s)}<small class="muted">${s.kind === 'own' ? 'Owned' : s.kind === 'rent' ? 'Rented' : 'Reseller'} · CPU score ${s.st} · ${STORAGE[s.sto].kind}</small>
    ${used}/${ram} GB ${bar(used / ram)}<div class="tags">${catTags(s)}</div>${srvStatus(s)}
    ${online(s) ? btn('intake', s.id, s.closed ? 'Provisioning off: turn on' : 'Provisioning on: turn off', true, s.closed ? 'off' : '') : ''}
    ${!x.used ? (canStore(x) ? `${btn('store', x.id, 'To inventory', true, 'primary')} ${btn('moveTo', x.id, 'Move to...', S.locs.length > 1)} ${btn('drop', x.id, `Sell ${money(stockValue(x))}`)}` : btn('drop', x.id, x.kind === 'own' ? `Sell ${money(stockValue(x))}` : 'Cancel'))
      : btn('migrate', x.id, plan ? 'Move clients & cancel' : 'No room to move clients', true, plan ? '' : 'off')}</div>`;
}

VIEWS.servers = function () {
  if (!S.locs.length) return `<p class="card tip">Open a location on the Map first. ${btn('go', 'map', 'Go to map', true, 'primary')}</p>`;
  const l = loc(S.at) || S.locs[0]; S.at = l.id;
  const c = city(l.city), imp = c.imp ?? 1;
  const pickLoc = S.locs.map(x => btn('at', x.id, city(x.city).name, true, x.id === l.id ? 'on' : '')).join(' ');
  const lm = localMult(c);
  const nodes = cheapest(resellNodesAt(l).filter(n => n.sizes.some(catOk)), n => n.perGb), offers = S.stage < 1 ? [] : cheapest(rentedAt(l).filter(catOk), r => r.mo);
  const resell = nodes.map(n => {
    const sizes = cheapest(n.sizes.filter(catOk), r => r.mo);
    return `<div class="card"><h3>${n.cpu} node${boughtTag(sizes.map(r => 'resell:' + r.id))}</h3><span class="muted">via ${n.by} · $${n.perGb.toFixed(2)}/GB</span><br>${n.cores} · shared<br>${n.ramType} · ${STORAGE[n.sto].name} ${STORAGE[n.sto].kind}<br>
      <span class="muted">CPU score ${n.st} · ${n.note}</span><div class="tags">${catTags(sizes[0])}</div>
      <div class="opts">${sizes.map(r => btn('resell', r.id, `${r.ram} GB<small>${money(r.mo)}/mo</small>`, true, wasBought('resell:' + r.id) ? 'bought' : '')).join('')}</div></div>`;
  }).join('');
  const rented = S.stage < 1 ? locked('Rented dedicated servers', 1) : offers.map(r => `<div class="card"><h3>${r.cpuName}${boughtTag(['rent:' + r.id])}</h3>
    ${specLine(r)}<br><b>${money(r.mo)}/mo</b>${r.up ? ` · ${money(r.up)} setup` : ''}<br>
    <div class="tags">${catTags(r)}</div>${btn('rent', r.id, 'Rent', S.money >= r.up)}</div>`).join('');
  const fleet = S.locs.map(x => {
    const list = srvAt(x).filter(catOk), k = 'loc' + x.id;
    if (!list.length) return '';
    const used = list.reduce((n, s) => n + s.used, 0), ram = list.reduce((n, s) => n + s.ram, 0), mo = list.reduce((n, s) => n + srvMo(s), 0);
    return `<section class="fleetloc ${x.id === l.id ? 'cur' : ''}"><button class="flhead" data-act="fold" data-arg="${k}" aria-expanded="${!fold[k]}"><h3><i>${fold[k] ? '+' : '-'}</i>${city(x.city).name}</h3><span class="muted">${FAC[x.fac].name}</span>
      <span>${list.length} server(s) · ${used}/${ram} GB</span><b>${money(mo)}/mo</b></button>${bar(used / ram)}<div class="tags">${stockTags(x)}</div>
      ${fold[k] ? '' : `<div class="srvs">${srvGroups(list).map(srvCard).join('')}</div>`}</section>`;
  }).join('');
  const aside = `<aside class="fleet card">${stockTable()}${bulkCard()}${refreshCard()}<h2>Fleet (${S.servers.length})</h2>${fleet || '<p class="muted">No servers yet. Buy one on the left.</p>'}
    <p class="muted">Only empty servers can be removed; move their clients first. Owned servers go to the Inventory, where they sell for 40% or install in any location.</p></aside>`;
  const from = (list, f) => list.length ? ` · from ${f(list[0])}` : '';
  return `<div class="srvpage"><div><p class="loc-pick">Location: ${pickLoc}</p>
    <p class="muted">${c.name} is a ${costTier(c)} location: power $${c.kwh.toFixed(2)}/kWh, space ×${c.rent}, transit ×${c.tr}. Rented prices here ×${lm.toFixed(2)}.</p>
    <p class="muted">Offers are for <b>${FAC[l.fac].name}</b>: each building has its own upstream hosts and dedicated providers, so another datacenter in ${c.name} may sell different hardware.</p>${catBar()}
    ${foldSec('resell', `Reseller space in ${FAC[l.fac].name}`, `${nodes.length} node(s)${from(nodes, n => `$${n.perGb.toFixed(2)}/GB`)}`, `<div class="grid">${resell}</div>`)}
    ${foldSec('rented', `Rented dedicated in ${FAC[l.fac].name}`, S.stage < 1 ? 'locked' : `${offers.length} offer(s)${from(offers, r => `${money(r.mo)}/mo`)}`, `<div class="grid">${rented}</div>`)}
    ${foldSec('build', 'Build your own', S.stage < 2 ? 'locked' : `${l.racks} rack(s) here`, S.stage < 2 ? `<div class="grid">${locked('Server builder, racks and power', 2)}</div>` : builder(l, imp))}
    ${foldSec('bidbay', 'BidBay used hardware', S.stage < 2 ? 'locked' : `${S.bidbay?.items.length ?? 0} listing(s) · new every week`, bidbay(l, imp))}</div>${aside}</div>`;
};

function builder(l, imp) {
  const b = S.build, spec = buildSpec(), u = rackUse(l), rc = rackCap(l);
  const opt = (k, v, label, ok = true) => btn('bset', `${k}:${v}`, label, ok, b[k] === v ? 'on' : '');
  const cpus = cheapest(Object.entries(CPUS), ([, c]) => c.cost).map(([k, c]) => opt('cpu', k, `${c.name}<small>${c.cores} · score ${c.st} · ${c.w}W · ${c.ch}</small><small>${c.ramType}</small>`, (c.stage ?? 0) <= S.stage)).join('');
  const rams = RAM_STEPS.filter(r => r <= spec.cpu.maxRam).map(r => opt('ram', r, `${r} GB`)).join('');
  const stos = cheapest(Object.entries(STORAGE), ([, s]) => s.cost).map(([k, s]) => opt('sto', k, `${s.name}<small>${s.kind} · ${money(s.cost * S.market.hw)} x${DRIVES}</small>`)).join('');
  const up = spec.cost * imp, power = spec.w / 1000 * 720 * kwhPrice(l);
  const fitsRack = u.u + spec.u <= rc.u && u.w + spec.w <= rc.w;
  return `<div class="grid builder">
    <div class="card wide"><h3>CPU</h3><div class="opts">${cpus}</div><h3>RAM</h3><div class="opts">${rams}</div><h3>Storage</h3><div class="opts">${stos}</div></div>
    <div class="card"><h3>Summary${boughtTag([buildKey(spec.ram)])}</h3><table class="kv"><tr><td>Price</td><td><b>${money(up)}</b>${imp > 1 ? ` (import ×${imp})` : ''}</td></tr>
      <tr><td>Parts</td><td>${CHASSIS[spec.cpu.ch].name}, ${spec.cpu.name}, ${spec.ram} GB ${spec.cpu.ramType}, ${DRIVES}x ${STORAGE[b.sto].name}</td></tr>
      <tr><td>Hardware index</td><td>${chg(S.market.hw)}</td></tr>
      <tr><td>Power</td><td>${spec.w.toFixed(0)} W · ${money(power)}/mo</td></tr><tr><td>Size</td><td>${spec.u}U</td></tr>
      <tr><td>IPv4</td><td class="${ipFree(l) > 0 ? '' : 'bad'}">${Math.max(0, ipFree(l))} free here, the server takes 1 ${btn('go', 'ips', 'IP addresses')}</td></tr></table>
      <div class="tags">${catTags({ st: spec.cpu.st, sto: b.sto, ram: spec.ram })}</div>
      ${btn('build', '', !fitsRack ? 'No rack space/power' : ipFree(l) < 1 ? 'No free IPv4 here' : 'Build server', S.money >= up && fitsRack && ipFree(l) > 0, 'primary')}</div>
    <div class="card"><h3>Racks in ${city(l.city).name}</h3>${l.racks} rack(s) · ${money(FAC[l.fac].rack * rentMult(l) + ampMo(l))}/mo each · ${rackKw(l)} kW each<br>
      Space ${u.u}/${rc.u} U ${bar(rc.u ? u.u / rc.u : 0)}Power ${(u.w / 1000).toFixed(1)}/${(rc.w / 1000).toFixed(0)} kW ${bar(rc.w ? u.w / rc.w : 0)}
      ${btn('rack', 1, 'Rent rack', true, 'primary')} ${btn('rack', -1, 'Return rack', l.racks > 0)}</div>${circuitCard(l)}${hwCard(l)}${presetCard(l)}</div>`;
}

function migrateOff(s, plan) {
  for (const [c, x, ram] of plan) moveCustomer(c, x, ram);
  log(`Moved ${plan.length} clients off ${s.name}.`);
  for (const l of new Set(plan.map(([, x]) => loc(x.loc)))) netAlert(l);
  retire(s);
}

Object.assign(A, {
  migrate(id) {
    const why = {}, s = S.servers.find(x => x.id === +id), plan = s && migrationPlan(s, why);
    if (!s) return;
    if (!plan) return notice('No room to move these clients', stuckText(s, why));
    const to = {};
    for (const [, x] of plan) to[x.name] = (to[x.name] || 0) + 1;
    const body = `${plan.length} clients move to ${Object.entries(to).map(([n, k]) => `<b>${n}</b> (${k})`).join(', ')}.
      Then the server is ${s.kind === 'own' ? 'moved to your inventory' : 'cancelled'}.`;
    const many = srvGroups(S.servers).find(g => g.includes(s)).length > 1;
    modal({ title: `Move clients off ${s.name}?`, body, ok: 'Move and cancel', onOk: () => migrateOff(s, plan), extra: many ? btn('migrateAll', s.id, 'Move & cancel all') : '' });
  },
  // every server of this fleet card, least used first; one with no room for its clients stays
  migrateAll(id) {
    const g = srvGroups(S.servers).find(g => g.some(x => x.id === +id)) || [];
    let n = 0;
    for (const s of [...g].sort((a, b) => a.used - b.used)) {
      const plan = s.used ? migrationPlan(s) : [];
      if (plan) { migrateOff(s, plan); n++; }
    }
    closeModal();
    if (n < g.length) notice('Some servers stay', `${g.length - n} of ${g.length} servers have no room left for their clients.`);
  },
});

// TPS on the server card, and the noisy-neighbour warning with its fix
const tpsLine = s => { const t = tps(s), n = noisyAt(s.id); return `<small class="${t >= 18 ? 'muted' : 'bad'}">TPS ${t.toFixed(1)}${n ? ` · ${esc(n.name)} is hogging the CPU` : ''}</small>${n ? ' ' + btn('moveNoisy', s.id, 'Move offender', true) : ''}<br>`; };
