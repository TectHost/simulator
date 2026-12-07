// One function per tab; each returns the tab's HTML.
const catTags = s => Object.keys(CATS).filter(k => fits(s, k)).map(k => tag(CATS[k].name)).join('');
const specLine = s => `${s.cpuName} · ${s.cores}<br>${s.ram} GB ${s.ramType} · ${s.disks}<br><span class="muted">CPU score ${s.st}</span>`;
const chg = v => `<span class="${v >= 1 ? 'good' : 'bad'}">${v >= 1 ? '+' : ''}${Math.round((v - 1) * 100)}%</span>`;

const VIEWS = {
  map: mapView,

  dash() {
    const rev = monthlyRev(), cost = monthlyCosts(), n = STAGES[S.stage + 1], p = cap() ? usedAll() / cap() : 0;
    const tip = !S.locs.length ? 'Open the <b>Map</b>, pick a city and open your first location.'
      : !S.servers.length ? 'Buy a reseller pack in <b>Servers</b>, then register a domain in <b>Business</b>.'
      : !S.domain ? 'Register a domain in <b>Business</b>. Without one you get 40% fewer sign-ups.' : '';
    return `${tip ? `<p class="card tip">${tip}</p>` : ''}
    ${S.over ? `<p class="card bad">Game over: you went bankrupt. ${btn('reset', '', 'Start over')}</p>` : ''}
    <div class="grid">
      <div class="card"><h3>Month ${month()} so far</h3>Day ${dayOfMonth()} of ${MONTH} ${bar(dayOfMonth() / MONTH, false)}
        Earned <b class="good">${money(S.ledger.rev)}</b> · Spent <b class="bad">${money(S.ledger.cost)}</b><br>
        Paid out at month end: <b class="${S.ledger.rev - S.ledger.cost >= 0 ? 'good' : 'bad'}">${money(S.ledger.rev - S.ledger.cost)}</b></div>
      <div class="card"><h3>Monthly run-rate</h3>
        Revenue <b class="good">${money(rev)}</b><br>Costs <b class="bad">${money(cost)}</b><br>
        Profit <b class="${rev - cost >= 0 ? 'good' : 'bad'}">${money(rev - cost)}</b><br>
        <span class="muted">Debt ${money(S.debt)} · ${S.contracts.length} contracts</span></div>
      <div class="card"><h3>Demand</h3>~${(demand() * 24 * coverage()).toFixed(1)} sign-ups/day<br>
        World coverage ${pct(coverage())}<br>Lost (capacity/hardware) <b class="bad">${S.lost}</b><br>Lost (too far) <b class="bad">${S.far}</b></div>
      <div class="card"><h3>Capacity</h3>${usedAll()} / ${cap()} GB used ${bar(p)}
        <span class="muted">${p > .85 ? 'Almost full, buy more servers!' : 'Room to grow.'}</span></div>
      <div class="card"><h3>Reputation</h3>${S.rep.toFixed(1)} → target ${repTarget().toFixed(0)} ${bar(S.rep / 100, false)}
        <span class="muted">Support load: ${S.customers.length} customers / ${S.staff.support} agents</span></div>
      <div class="card"><h3>Next stage</h3>${n ? `<b>${n.name}</b><br><span class="muted">${n.desc}</span><br>
        Needs ${money(n.cost)} and ${n.req} customers (${S.customers.length}/${n.req})<br><br>
        ${btn('stage', '', 'Upgrade', S.money >= n.cost && S.customers.length >= n.req, 'primary')}` : 'You run your own datacenters. Max stage!'}</div>
    </div>`;
  },

  servers() {
    if (!S.locs.length) return `<p class="card tip">Open a location on the Map first. ${btn('go', 'map', 'Go to map', true, 'primary')}</p>`;
    const l = loc(S.at) || S.locs[0]; S.at = l.id;
    const c = city(l.city), imp = c.imp ?? 1;
    const pickLoc = S.locs.map(x => btn('at', x.id, city(x.city).name, true, x.id === l.id ? 'on' : '')).join(' ');
    const lm = localMult(c);
    const resell = cheapest(RESELL_BY_CITY[c.id], n => n.perGb).map(n => {
      const sizes = cheapest(n.sizes, r => r.mo);
      return `<div class="card"><h3>${n.cpu} node</h3><span class="muted">via ${n.by} · $${n.perGb.toFixed(2)}/GB</span><br>${n.cores} · shared<br>${n.ramType} · ${STORAGE[n.sto].name} ${STORAGE[n.sto].kind}<br>
        <span class="muted">CPU score ${n.st} · ${n.note}</span><div class="tags">${catTags(sizes[0])}</div>
        <div class="opts">${sizes.map(r => btn('resell', r.id, `${r.ram} GB<small>${money(r.mo)}/mo</small>`)).join('')}</div></div>`;
    }).join('');
    const rented = S.stage < 1 ? locked('Rented dedicated servers', 1) : cheapest(RENTED, r => r.mo).map(r => `<div class="card"><h3>${r.cpuName}</h3>
      ${specLine(r)}<br><b>${money(r.mo * lm)}/mo</b>${r.up ? ` · ${money(r.up)} setup` : ''}<br>
      <div class="tags">${catTags(r)}</div>${btn('rent', r.id, 'Rent', S.money >= r.up)}</div>`).join('');
    const rows = S.servers.map(s => `<tr><td><span class="led"></span>${s.name}</td><td>${city(loc(s.loc).city).name}</td>
      <td class="spec">${specLine(s)}</td><td>${s.used}/${s.ram} GB ${bar(s.used / s.ram)}</td><td>${money(srvMo(s))}/mo</td>
      <td><div class="tags">${catTags(s)}</div></td>
      <td>${btn('drop', s.id, s.kind === 'own' ? `Sell ${money(s.up * .4)}` : 'Cancel', s.used === 0)}</td></tr>`).join('');
    return `<p class="loc-pick">Location: ${pickLoc}</p>
      <p class="muted">${c.name} is a ${costTier(c)} location: power $${c.kwh.toFixed(2)}/kWh, space ×${c.rent}, transit ×${c.tr}. Rented prices here ×${lm.toFixed(2)}.</p>
      <h2>Reseller space in ${c.name}</h2><div class="grid">${resell}</div>
      <h2>Rented dedicated in ${c.name}</h2><div class="grid">${rented}</div>
      <h2>Build your own</h2>${S.stage < 2 ? `<div class="grid">${locked('Server builder, racks and power', 2)}</div>` : builder(l, imp)}
      <h2>Fleet (${S.servers.length})</h2>${rows ? `<table><tr><th>Server</th><th>Location</th><th>Spec</th><th>Usage</th><th>Cost</th><th>Can host</th><th></th></tr>${rows}</table>
      <p class="muted">Only empty servers can be removed. Owned servers sell for 40%.</p>` : '<p class="muted">No servers yet.</p>'}`;
  },

  plans() {
    const rows = cheapest(Object.entries(CATS), ([k]) => marketPrice(k)).map(([k, c]) => {
      const p = S.plans[k], custs = S.customers.filter(x => x.cat === k);
      const free = sum(S.servers.filter(s => fits(s, k)), s => s.ram - s.used);
      return `<tr class="${p.on ? '' : 'off'}"><td>${btn('plan', k, p.on ? 'On' : 'Off', true, p.on ? 'on' : '')}</td>
        <td><b>${c.name}</b><br><span class="muted">${c.sizes.join('/')} GB</span></td><td>${c.need}</td>
        <td class="nowrap">$${marketPrice(k).toFixed(2)} ${chg(S.market.cat[k].p)}<br><span class="muted">demand ${chg(S.market.cat[k].d)}</span></td>
        <td class="nowrap">${btn('price', k + ',-0.25', '-')} <b>$${p.price.toFixed(2)}</b> ${btn('price', k + ',0.25', '+')} ${btn('match', k, 'Match')}</td>
        <td>${pct(c.w)}</td><td>${custs.length}</td><td class="${free ? '' : 'bad'}">${free} GB</td><td>${money(sum(custs, x => x.ram * x.price))}</td></tr>`;
    }).join('');
    return `<h2>Plans</h2><p class="muted">Price is per GB per month. Market prices move with the news. Below market price means more sign-ups; above it means more cancellations.
      Existing customers keep the price they signed up at.</p>
      <table><tr><th></th><th>Category</th><th>Needs</th><th>Market</th><th>Your price</th><th>Market share</th><th>Customers</th><th>Free space</th><th>Revenue/mo</th></tr>${rows}</table>`;
  },

  customers() {
    if (!S.customers.length) return '<p class="muted">No customers yet.</p>';
    const by = (key, names) => Object.entries(names).map(([k, n]) => {
      const c = S.customers.filter(x => x[key] === k).length;
      return c ? `<div class="reg"><span>${n} (${c})</span>${bar(c / S.customers.length, false)}</div>` : '';
    }).join('');
    const list = S.customers.slice(-150).reverse();
    return `<div class="grid"><div class="card"><h3>By region</h3>${by('reg', Object.fromEntries(Object.entries(REGIONS).map(([k, v]) => [k, v[0]])))}</div>
      <div class="card"><h3>By plan</h3>${by('cat', Object.fromEntries(Object.entries(CATS).map(([k, v]) => [k, v.name])))}</div></div>
      ${S.contracts.length ? `<h2>Contracts</h2><table><tr><th>Client</th><th>Plan</th><th>RAM</th><th>Bandwidth</th><th>Location</th><th>Pays</th><th>Until</th></tr>${S.contracts.map(k =>
        `<tr><td>${k.client}</td><td>${CATS[k.cat].name}</td><td>${k.ram} GB</td><td>${k.gbps} Gbps</td><td>${city(loc(k.loc).city).name}</td><td>${money(k.ram * k.price)}/mo</td><td>Day ${k.until}</td></tr>`).join('')}</table>` : ''}
      <h2>Latest ${list.length} of ${S.customers.length}</h2>
      <table><tr><th>Server name</th><th>Plan</th><th>From</th><th>Hosted in</th><th>RAM</th><th>Pays</th><th>Since</th></tr>${list.map(c =>
        `<tr><td>${c.name}${c.contract ? ' ' + tag('contract', 'ok') : ''}</td><td>${CATS[c.cat].name}</td><td>${REGIONS[c.reg][0]}</td><td>${city(loc(c.loc).city).name}</td><td>${c.ram} GB</td>
         <td>${money(c.ram * c.price)}/mo</td><td>Day ${c.since}</td></tr>`).join('')}</table>`;
  },

  staff() {
    return `<h2>Team</h2><div class="grid">${cheapest(Object.entries(STAFF), ([, s]) => s.mo).map(([k, s]) => `<div class="card"><h3>${s.name}</h3>
      <span class="big">${S.staff[k]}</span> / ${s.max} · ${money(s.mo)}/mo each<br><span class="muted">${s.desc}</span><br><br>
      ${btn('hire', k, 'Hire', S.staff[k] < s.max, 'primary')} ${btn('fire', k, 'Let go', S.staff[k] > 0)}</div>`).join('')}</div>
      <p class="muted">Payroll ${money(costs().Staff)}/mo. Support load: ${(S.customers.length / (S.staff.support * 500 + 150) * 100).toFixed(0)}% of what your team can handle.</p>`;
  },

  business() {
    const w = WEB[S.web + 1];
    const tiers = (list, act, cur, extra) => list.map((t, i) => {
      const lock = (t.stage ?? 0) > S.stage;
      return `<div class="tier ${i === cur ? 'cur' : ''}"><b>${t.name}</b> <span class="muted">${extra(t)}</span><br>
        ${i === cur ? tag('Active', 'ok') : btn(act, i, lock ? `Needs ${STAGES[t.stage].name}` : 'Switch', !lock)}</div>`;
    }).join('');
    return `<h2>Brand</h2><div class="grid">
      <div class="card"><h3>Company</h3>${esc(S.name)}<br><br>${btn('rename', '', 'Rename')}</div>
      <div class="card"><h3>Domain</h3>${S.domain ? `<b>${esc(S.domain)}</b> registered` :
        `No domain: players only find you on forums (×0.6 sign-ups).<br><br>${btn('domain', '', 'Register domain', true, 'primary')}`}</div>
      <div class="card"><h3>Website</h3>Current: <b>${WEB[S.web].name}</b> (×${WEB[S.web].mult} sign-ups)<br>
        ${w ? `Next: ${w.name}, ${money(w.cost)} (×${w.mult})<br><br>${btn('web', '', S.domain ? 'Build' : 'Needs a domain', !!S.domain && S.money >= w.cost, 'primary')}` : 'Fully built.'}</div></div>
      <h2>Marketing</h2><div class="grid">${cheapest(Object.entries(MKT), ([, m]) => m.mo).map(([k, m]) => `<div class="card"><h3>${m.name}</h3>
        ${money(m.mo)}/mo · +${m.add * 100}% sign-ups<br><br>${btn('mkt', k, S.mkt[k] ? 'Running · stop' : 'Start', true, S.mkt[k] ? 'on' : '')}</div>`).join('')}</div>
      <h2>Services</h2><div class="grid">
        <div class="card"><h3>Game panel</h3>${tiers(PANELS, 'panel', S.panel, t => `${t.up ? money(t.up) + ' setup' : 'free'}${t.perSrv ? ` · ${money(t.perSrv)}/server/mo` : ''} · ×${t.sign} sign-ups`)}</div>
        <div class="card"><h3>DDoS protection</h3>${tiers(DDOS, 'ddos', S.ddos, t => `${money(t.mo)}/mo · blocks ${pct(t.block)}`)}</div>
        <div class="card"><h3>Backups</h3>${tiers(BACKUPS, 'backups', S.backups, t => `$${t.perGb}/GB/mo · -${pct(t.cut)} incident damage`)}</div></div>
      <h2>Save</h2><p>Autosaves daily in your browser. ${btn('reset', '', 'Reset game')}</p>`;
  },

  finance() {
    const c = costs(), total = monthlyCosts(), rev = monthlyRev(), lim = LOAN_LIMIT[S.stage];
    return `<div class="grid"><div class="card"><h3>Monthly costs</h3><table class="kv">${Object.entries(c).map(([k, v]) =>
      `<tr><td>${k}</td><td>${money(v)}</td><td>${bar(total ? v / total : 0, false)}</td></tr>`).join('')}
      <tr><td><b>Total</b></td><td><b>${money(total)}</b></td><td></td></tr></table></div>
      <div class="card"><h3>Income</h3>Revenue ${money(rev)}/mo<br>Profit <b class="${rev - total >= 0 ? 'good' : 'bad'}">${money(rev - total)}</b>/mo<br>
        Margin ${rev ? pct((rev - total) / rev) : '-'}<br><br>This month so far: ${money(S.ledger.rev - S.ledger.cost)} (paid on day ${MONTH})</div>
      <div class="card"><h3>Bank loan</h3>Debt <b>${money(S.debt)}</b> / limit ${money(lim)}<br>Interest ${pct(LOAN_RATE)} per month ${bar(S.debt / lim)}
        ${[1000, 5000, 25000].filter(n => n <= lim).map(n => btn('borrow', n, `Borrow ${money(n)}`, S.debt + n <= lim)).join(' ')}<br><br>
        ${btn('repay', 1000, 'Repay $1,000', S.debt > 0 && S.money > 0)} ${btn('repay', 0, 'Repay all', S.debt > 0 && S.money >= S.debt)}
        <p class="muted">If your balance is below -$2,500 after a month is settled, you go bankrupt.</p></div></div>
      <h2>Monthly statements</h2>${S.history.length ? `<table><tr><th>Month</th><th>Revenue</th><th>Costs</th><th>Profit</th><th>Customers</th></tr>${S.history.map(h =>
        `<tr><td>${h.month}</td><td>${money(h.rev)}</td><td>${money(h.cost)}</td><td class="${h.rev >= h.cost ? 'good' : 'bad'}">${money(h.rev - h.cost)}</td><td>${h.customers}</td></tr>`).join('')}</table>`
        : '<p class="muted">Your first statement arrives at the end of month 1.</p>'}`;
  },

  site() {
    if (!S.domain) return '<p class="muted">Register a domain in Business first.</p>';
    const name = esc(S.name), url = `<div class="url">https://${esc(S.domain)}</div>`;
    const plans = cheapest(Object.entries(CATS).filter(([k]) => S.plans[k].on), ([k]) => S.plans[k].price).map(([k, c]) =>
      `<div class="plan"><b>${c.name}</b><br>from $${(c.sizes[0] * S.plans[k].price).toFixed(2)}/mo</div>`).join('');
    const where = S.locs.map(l => city(l.city).name).join(' · ');
    const body = [
      `<div class="site1"><h1>Under construction</h1><p>${name} coming soon.</p></div>`,
      `<div class="site1"><h1>${name}</h1><p>Minecraft servers in ${where || 'the cloud'}. Email us to order.</p></div>`,
      `<div class="site2"><div class="hero"><h1>${name}</h1><p>Instant Minecraft servers. ${where}</p></div><div class="plans">${plans}</div></div>`,
      `<div class="site3"><div class="hero"><h1>${name}</h1><p>Lag-free Minecraft hosting trusted by ${S.customers.length} servers.</p></div>
        <div class="plans">${plans}</div><div class="status">${S.locs.map(l => `<span class="led"></span>${city(l.city).name} `).join('')}All systems operational</div></div>`,
    ][S.web];
    return `<div class="browser">${url}${body}</div>`;
  },

  inbox() {
    const open = findMail(S.openMail) || S.mail[0];
    if (open) open.read = true;
    const list = S.mail.map(m => `<button class="mail ${m.read ? '' : 'unread'} ${m === open ? 'on' : ''}" data-act="read" data-arg="${m.id}">
      <b>${m.subject}</b><small>${m.from} · day ${m.day}${m.deal ? ' · ' + m.deal.status : ''}</small></button>`).join('');
    return `<div class="inbox"><div class="maillist">${list || '<p class="muted">No mail yet.</p>'}</div>
      <div class="mailview card">${open ? `<h3>${open.subject}</h3><p class="muted">From ${open.from} · day ${open.day}</p>
        <div class="mailbody">${open.body}</div>${open.deal ? dealBox(open) : ''}` : ''}</div></div>`;
  },

  news() {
    const m = S.market;
    const rows = cheapest(Object.entries(CATS), ([k]) => marketPrice(k)).map(([k, c]) => `<tr><td>${c.name}</td><td>$${marketPrice(k).toFixed(2)}</td><td>${chg(m.cat[k].p)}</td><td>${chg(m.cat[k].d)}</td></tr>`).join('');
    const items = S.news.map(n => `<div class="card news ${n.read ? '' : 'fresh'}"><h3>${n.title}</h3><p class="muted">Day ${n.day}</p><p>${n.text}</p>
      <div class="tags">${n.fx.map(f => tag(f, f.includes('+') ? 'up' : 'down')).join('')}</div></div>`).join('');
    S.news.forEach(n => n.read = true); // seen once the tab is open
    return `<div class="grid"><div class="card"><h3>Market now</h3><table class="kv"><tr><td></td><td>Price/GB</td><td>vs base</td><td>Demand</td></tr>${rows}</table></div>
      <div class="card"><h3>Costs index</h3><table class="kv"><tr><td>Hardware</td><td>${chg(m.hw)}</td></tr><tr><td>IP transit</td><td>${chg(m.tr)}</td></tr>
      ${Object.entries(m.power).map(([r, v]) => `<tr><td>Power ${REGIONS[r][0]}</td><td>${chg(v)}</td></tr>`).join('')}</table>
      <p class="muted">Effects fade back to normal over a few weeks. Next announcement around day ${S.nextNews}.</p></div></div>
      <h2>Announcements</h2>${items || '<p class="muted">No announcements yet.</p>'}`;
  },

  log() { return `<div class="log">${S.log.map(l => `<div>${l}</div>`).join('')}</div>`; },
};

function dealBox(m) {
  const d = m.deal, chk = dealCheck(d), open = d.status === 'open';
  return `<div class="deal"><h3>Offer: ${money(d.ram * d.price)}/mo for ${d.months} months</h3>
    <table class="kv">${chk.rows.map(([label, ok]) => `<tr><td class="${ok ? 'good' : 'bad'}">${ok ? 'OK' : 'NO'}</td><td>${label}</td></tr>`).join('')}</table>
    ${chk.loc ? `<p class="muted">Best match: ${city(chk.loc.city).name}</p>` : ''}
    ${open ? `${btn('accept', m.id, 'Accept contract', chk.ok, 'primary')} ${btn('haggle', m.id, 'Ask for +12%', !d.haggled)} ${btn('decline', m.id, 'Decline')}
      <p class="muted">Expires day ${d.deadline}.</p>` : tag(d.status, d.status === 'won' ? 'ok' : '')}</div>`;
}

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
