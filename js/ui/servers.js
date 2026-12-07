// Servers tab, split in two halves: offers in the selected building on the left, your whole fleet on the right. Also the server builder.
VIEWS.servers = function () {
  if (!S.locs.length) return `<p class="card tip">Open a location on the Map first. ${btn('go', 'map', 'Go to map', true, 'primary')}</p>`;
  const l = loc(S.at) || S.locs[0]; S.at = l.id;
  const c = city(l.city), imp = c.imp ?? 1;
  const pickLoc = S.locs.map(x => btn('at', x.id, city(x.city).name, true, x.id === l.id ? 'on' : '')).join(' ');
  const lm = localMult(c);
  const resell = cheapest(resellNodesAt(l), n => n.perGb).map(n => {
    const sizes = cheapest(n.sizes, r => r.mo);
    return `<div class="card"><h3>${n.cpu} node</h3><span class="muted">via ${n.by} · $${n.perGb.toFixed(2)}/GB</span><br>${n.cores} · shared<br>${n.ramType} · ${STORAGE[n.sto].name} ${STORAGE[n.sto].kind}<br>
      <span class="muted">CPU score ${n.st} · ${n.note}</span><div class="tags">${catTags(sizes[0])}</div>
      <div class="opts">${sizes.map(r => btn('resell', r.id, `${r.ram} GB<small>${money(r.mo)}/mo</small>`)).join('')}</div></div>`;
  }).join('');
  const rented = S.stage < 1 ? locked('Rented dedicated servers', 1) : cheapest(rentedAt(l), r => r.mo).map(r => `<div class="card"><h3>${r.cpuName}</h3>
    ${specLine(r)}<br><b>${money(r.mo)}/mo</b>${r.up ? ` · ${money(r.up)} setup` : ''}<br>
    <div class="tags">${catTags(r)}</div>${btn('rent', r.id, 'Rent', S.money >= r.up)}</div>`).join('');
  const fleet = S.locs.map(x => {
    const list = srvAt(x);
    if (!list.length) return '';
    const used = list.reduce((n, s) => n + s.used, 0), ram = list.reduce((n, s) => n + s.ram, 0), mo = list.reduce((n, s) => n + srvMo(s), 0);
    return `<section class="fleetloc ${x.id === l.id ? 'cur' : ''}"><div class="flhead"><h3>${city(x.city).name}</h3><span class="muted">${FAC[x.fac].name}</span>
      <span>${list.length} server(s) · ${used}/${ram} GB</span><b>${money(mo)}/mo</b></div>${bar(used / ram)}<div class="srvs">${list.map(s => `<div class="srv" title="${s.cpuName} · ${s.cores} · ${s.ramType} · ${s.disks}">
      <div class="srvtop"><span class="led"></span><b>${s.name}</b><span>${money(srvMo(s))}/mo</span></div>
      <small class="muted">${s.kind === 'own' ? 'Owned' : s.kind === 'rent' ? 'Rented' : 'Reseller'} · CPU score ${s.st} · ${STORAGE[s.sto].kind}</small>
      ${s.used}/${s.ram} GB ${bar(s.used / s.ram)}<div class="tags">${catTags(s)}</div>
      ${s.used === 0 ? btn('drop', s.id, s.kind === 'own' ? `Sell ${money(s.up * .4)}` : 'Cancel')
        : btn('migrate', s.id, migrationPlan(s) ? 'Move clients & cancel' : 'No room to move clients', !!migrationPlan(s))}</div>`).join('')}</div></section>`;
  }).join('');
  const aside = `<aside class="fleet card"><h2>Fleet (${S.servers.length})</h2>${fleet || '<p class="muted">No servers yet. Buy one on the left.</p>'}
    <p class="muted">Only empty servers can be removed; move their clients first. Owned servers sell for 40%.</p></aside>`;
  return `<div class="srvpage"><div><p class="loc-pick">Location: ${pickLoc}</p>
    <p class="muted">${c.name} is a ${costTier(c)} location: power $${c.kwh.toFixed(2)}/kWh, space ×${c.rent}, transit ×${c.tr}. Rented prices here ×${lm.toFixed(2)}.</p>
    <p class="muted">Offers are for <b>${FAC[l.fac].name}</b>: each building has its own upstream hosts and dedicated providers, so another datacenter in ${c.name} may sell different hardware.</p>
    <h2>Reseller space in ${FAC[l.fac].name}</h2><div class="grid">${resell}</div>
    <h2>Rented dedicated in ${FAC[l.fac].name}</h2><div class="grid">${rented}</div>
    <h2>Build your own</h2>${S.stage < 2 ? `<div class="grid">${locked('Server builder, racks and power', 2)}</div>` : builder(l, imp)}</div>${aside}</div>`;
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
    <div class="card"><h3>Summary</h3><table class="kv"><tr><td>Price</td><td><b>${money(up)}</b>${imp > 1 ? ` (import ×${imp})` : ''}</td></tr>
      <tr><td>Parts</td><td>${CHASSIS[spec.cpu.ch].name}, ${spec.cpu.name}, ${spec.ram} GB ${spec.cpu.ramType}, ${DRIVES}x ${STORAGE[b.sto].name}</td></tr>
      <tr><td>Hardware index</td><td>${chg(S.market.hw)}</td></tr>
      <tr><td>Power</td><td>${spec.w.toFixed(0)} W · ${money(power)}/mo</td></tr><tr><td>Size</td><td>${spec.u}U</td></tr></table>
      <div class="tags">${catTags({ st: spec.cpu.st, sto: b.sto, ram: spec.ram })}</div>
      ${btn('build', '', fitsRack ? 'Build server' : 'No rack space/power', S.money >= up && fitsRack, 'primary')}</div>
    <div class="card"><h3>Racks in ${city(l.city).name}</h3>${l.racks} rack(s) · ${money(FAC[l.fac].rack * rentMult(l))}/mo each · ${FAC[l.fac].kw} kW each<br>
      Space ${u.u}/${rc.u} U ${bar(rc.u ? u.u / rc.u : 0)}Power ${(u.w / 1000).toFixed(1)}/${(rc.w / 1000).toFixed(0)} kW ${bar(rc.w ? u.w / rc.w : 0)}
      ${btn('rack', 1, 'Rent rack', true, 'primary')} ${btn('rack', -1, 'Return rack', l.racks > 0)}</div></div>`;
}
