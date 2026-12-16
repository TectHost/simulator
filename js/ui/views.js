// One function per tab; each returns the tab's HTML.
let catF = []; // Servers tab category filter (view only, not saved): show servers that fit every chosen category
const catOk = s => catF.every(k => fits(s, k));
const catTags = s => Object.keys(CATS).filter(k => fits(s, k)).map(k => btn('catF', k, CATS[k].name, true, 'tag' + (catF.includes(k) ? ' on' : ''))).join('');
const specLine = s => `${s.cpuName} · ${s.cores}<br>${s.ram} GB ${s.ramType} · ${s.disks}<br><span class="muted">CPU score ${s.st}</span>`;
const chg = v => `<span class="${v >= 1 ? 'good' : 'bad'}">${v >= 1 ? '+' : ''}${Math.round((v - 1) * 100)}%</span>`;
// saved games with load/delete buttons: Business tab and the boot picker
const profileTable = () => `<table class="tight"><tr><th>Company</th><th>Day</th><th>Balance</th><th></th></tr>${profiles().map(({ id, s }) => `<tr><td>${esc(s.name)}</td>
  <td>${Math.floor(s.hour / 24) + 1}</td><td>${money(s.money)}</td><td>${id === profile ? tag('Playing', 'ok') + ' ' + btn('reset', '', 'Reset')
  : btn('profile', id, 'Load') + ' ' + btn('delProfile', id, 'Delete')} ${btn('exportSave', id, 'Export')}</td></tr>`).join('')}</table>
  <p>${btn('newGame', '', 'New game')} ${btn('importSave', '', 'Import save')}</p>`;

const VIEWS = {
  map: mapView,

  dash() {
    // revenue by source, once there is more than one
    const src = Object.entries(revenues()).filter(([, v]) => v > 0);
    const revLines = () => src.length > 1 ? src.map(([k, v]) => `<span class="muted">${k}</span> ${money(v)}<br>`).join('') : '';
    const rev = monthlyRev(), cost = monthlyCosts(), n = STAGES[S.stage + 1], p = cap() ? usedAll() / cap() : 0;
    const tip = !S.locs.length ? 'Open the <b>Map</b>, pick a city and open your first location.'
      : !S.servers.length ? 'Buy a reseller pack in <b>Servers</b>. While you resell, players find you on the upstream marketplace.'
      : S.locs.filter(l => l.netWarn).map(l => `<b>${city(l.city).name}</b> network at ${pct(bwUsed(l) / (bwCap(l) + cableSpare(l)))}: add IP transit on the Map or customers will lag and cancel.`).join('<br>')
      || (S.stage >= 1 && !S.domain ? 'You left the upstream marketplace: register a domain and build a website in <b>Business</b>. Without a domain you get 40% fewer sign-ups.' : '');
    return `${tip ? `<p class="card tip">${tip}</p>` : ''}
    ${S.sold ? `<p class="card good">You sold the company for ${money(S.sold.price)} on day ${S.sold.day}. You take home ${money(S.sold.net)}. ${btn('reset', '', 'Start over')}</p>` : S.over ? `<p class="card bad">Game over: you went bankrupt. ${btn('reset', '', 'Start over')}</p>` : ''}
    <div class="grid">${statusCard()}
      <div class="card"><h3>Month ${month()} so far</h3>Day ${dayOfMonth()} of ${MONTH} ${bar(dayOfMonth() / MONTH, false)}
        Earned <b class="good">${money(S.ledger.rev)}</b> · Spent <b class="bad">${money(S.ledger.cost)}</b><br>
        Paid out at month end: <b class="${S.ledger.rev - S.ledger.cost >= 0 ? 'good' : 'bad'}">${money(S.ledger.rev - S.ledger.cost)}</b></div>
      <div class="card"><h3>Monthly run-rate</h3>
        Revenue <b class="good">${money(rev)}</b><br>${revLines()}Costs <b class="bad">${money(cost)}</b><br>
        Profit <b class="${rev - cost >= 0 ? 'good' : 'bad'}">${money(rev - cost)}</b><br>
        <span class="muted">Debt ${money(S.debt)} · ${S.contracts.length} contracts</span></div>
      ${forecastCard()}
      <div class="card"><h3>Demand</h3>~${(demand() * 24 * coverage()).toFixed(1)} sign-ups/day<br>
        World coverage ${pct(coverage())}<br><span class="muted">${seasonLine()}</span><br>Lost (capacity/hardware) <b class="bad">${S.lost}</b><br>Lost (too far) <b class="bad">${S.far}</b></div>
      <div class="card"><h3>Capacity</h3>${usedAll()} / ${cap()} GB used ${bar(p)}
        <span class="muted">${p > .85 ? 'Almost full, buy more servers!' : 'Room to grow.'}</span></div>
      <div class="card"><h3>Reputation</h3>${S.rep.toFixed(1)} → target ${repTarget().toFixed(0)} ${bar(S.rep / 100, false)}
        <span class="muted">Support: ${S.customers.length} customers, ${S.staff.support} agents</span><br>${ticketLine()}<br>${reviewLine()}</div>
      ${brandCard()}
      <div class="card"><h3>Next stage</h3>${n ? `<b>${n.name}</b><br><span class="muted">${n.desc}</span><br>
        Needs ${money(n.cost)} and ${n.req} customers (${S.customers.length}/${n.req})<br>${S.stage === 0 ? `<span class="bad">Keep ${money(TLD['.com'] + BUILDERS.freelance.up)} more for a domain and website: without them sign-ups drop to ×0.6.</span><br>` : ''}<br>
        ${btn('stage', '', 'Upgrade', S.money >= n.cost && S.customers.length >= n.req, 'primary')}` : 'You are a Tier 2 carrier. Max stage!'}</div>
    </div>
    ${popCards()}<h2>Trends</h2>${dashCharts()}`;
  },

  plans() {
    const rows = cheapest(Object.entries(CATS), ([k]) => marketPrice(k)).map(([k, c]) => {
      const p = S.plans[k], custs = S.customers.filter(x => x.cat === k);
      const moving = custs.filter(x => !x.contract && x.price !== priceFor(x.cat, x.reg)), up = moving.filter(x => priceFor(x.cat, x.reg) > x.price);
      const note = !moving.length ? '' : up.length ? `<br><span class="bad">~${Math.round(sum(up, x => hikeChance(x)))} of ${up.length} may leave at month end</span>`
        : `<br><span class="good">${moving.length} get the lower price at month end</span>`;
      const free = sum(S.servers.filter(s => fits(s, k)), freeRam);
      const low = p.on && p.price < breakEven(k);
      return `<tr class="${p.on ? '' : 'off'}"><td>${btn('plan', k, p.on ? 'On' : 'Off', true, p.on ? 'on' : '')}</td>
        <td><b>${c.name}</b><br><span class="muted">${c.sizes.join('/')} GB</span></td><td>${c.need}</td>
        <td class="nowrap">$${marketPrice(k).toFixed(2)} ${chg(S.market.cat[k].p)}<br><span class="muted">demand ${chg(S.market.cat[k].d)}</span></td>
        <td class="nowrap">${btn('price', k + ',-0.25', '-')} <b class="${low ? 'bad' : ''}">$${p.price.toFixed(2)}</b> ${btn('price', k + ',0.25', '+')} ${btn('match', k, 'Match')}${low ? `<br><span class="bad">below break-even $${breakEven(k).toFixed(2)}</span>` : ''}${note}</td>
        <td>${pct(c.w)}</td><td>${custs.length}</td><td class="${free ? '' : 'bad'}">${free} GB</td><td>${money(sum(custs, x => x.ram * x.price))}</td></tr>`;
    }).join('');
    return `<h2>Plans</h2><p class="muted">Price is per GB per month. Market prices move with the news. Below market price means more sign-ups and fewer cancellations; above it, the reverse.
      Price changes reach existing customers at the next monthly bill: a rise makes some of them leave, more if you end up above market. Long-time customers are more loyal. Contracts keep their price.<br>Costs take <b>${pct(costShare())}</b> of your sales, so a plan priced under that share of its market price loses money on average.</p>
      <table><tr><th></th><th>Category</th><th>Needs</th><th>Market</th><th>Your price</th><th>Market share</th><th>Customers</th><th>Free space</th><th>Revenue/mo</th></tr>${rows}</table>${plannerCards()}${rivalsCard()}${regionCard()}`;
  },

  staff() {
    return `<h2>Team</h2><p class="muted">Recruiting costs ${pct(HIRE.hire)} of a month's pay, letting someone go ${pct(HIRE.fire)}.</p><div class="grid">${cheapest(Object.entries(STAFF), ([k]) => wage(k)).sort(([, a], [, b]) => (a.stage ?? 0) - (b.stage ?? 0)).map(([k, s]) => `<div class="card${staffOpen(k) ? '' : ' locked'}"><h3>${s.name}</h3>
      <span class="big">${S.staff[k]}</span> / ${s.max} · ${money(wage(k))}/mo each<br><span class="muted">${s.desc}</span><br><br>
      ${staffOpen(k) ? `${btn('hire', k, 'Hire', S.staff[k] < s.max, 'primary')} ${btn('fire', k, 'Let go', S.staff[k] > 0)}`
        : `<span class="muted">Unlocks at <b>${STAGES[s.stage].name}</b></span>`}${STAFF_RULES[k] && staffOpen(k) ? `<br><br><span class="muted">${STAFF_RULES[k][1]()}</span><br>${btn(STAFF_RULES[k][0], '', 'Rules')}` : ''}${S.staff[k] ? (S.sact?.[k] || []).map(l => `<div class="muted">${l}</div>`).join('') : ''}</div>`).join('')}</div>
      <p class="muted">Payroll ${money(costs().Staff)}/mo. Support load: ${(S.customers.length / supportCap() * 100).toFixed(0)}% of what your team can handle.</p>${crewCards()}`;
  },

  business() {
    const tiers = (list, act, cur, extra) => list.map((t, i) => {
      const lock = (t.stage ?? 0) > S.stage;
      return `<div class="tier ${i === cur ? 'cur' : ''}"><b>${t.name}</b> <span class="muted">${extra(t)}</span><br>
        ${i === cur ? tag('Active', 'ok') : btn(act, i, lock ? `Needs ${STAGES[t.stage].name}` : 'Switch', !lock)}</div>`;
    }).join('');
    return `<h2>Brand</h2><div class="grid">
      <div class="card"><h3>Company</h3>${esc(S.name)}<br><br>${btn('rename', '', 'Rename')}</div>
      ${S.stage < 1 ? `<div class="card"><h3>Upstream marketplace</h3>Players find you through your upstream's marketplace (×${MARKETPLACE} sign-ups). No domain or website needed yet.</div>
      ${locked('Domain', 1)}${locked('Website', 1)}</div>` : `<div class="card"><h3>Domain</h3>${S.domain ? `<b>${esc(S.domain)}</b> registered` :
        `No domain: players only find you on forums (×0.6 sign-ups).<br><br>${btn('domain', '', 'Register domain', true, 'primary')}`}</div>
      <div class="card"><h3>Website</h3>${S.site.builder ? `<b>${BUILDERS[S.site.builder].name}</b> (×${webMult().toFixed(2)} sign-ups)` : 'No website yet.'}<br>
        <span class="muted">Builders, add-ons and SEO are in the Website tab.</span></div></div>`}
      <h2>Marketing</h2><div class="grid">${cheapest(Object.entries(MKT), ([, m]) => m.mo).map(([k, m]) => `<div class="card"><h3>${m.name}</h3>
        ${money(m.mo)}/mo · +${m.add * 100}% sign-ups${S.mkt[k] && mktRamp(k) < 1 ? `<br><span class="muted">Building up: ${pct(mktRamp(k))}</span>` : ''}<br><br>${btn('mkt', k, S.mkt[k] ? 'Running · stop' : 'Start', true, S.mkt[k] ? 'on' : '')}</div>`).join('')}</div>
      <div class="grid">${acqCard()}</div>
      <h2>Services</h2><div class="grid">
        <div class="card"><h3>Game panel</h3>${tiers(PANELS, 'panel', S.panel, t => `${t.up ? money(t.up) + ' setup' : 'free'}${t.perSrv ? ` · ${money(t.perSrv)}/server/mo` : ''} · ×${t.sign} sign-ups`)}</div>
        <div class="card"><h3>DDoS protection</h3>Set per datacenter in the <b>Map</b> drawer.<br><br>${S.locs.map(l => `${city(l.city).name}: <b>${DDOS[l.ddos].name}</b>`).join('<br>') || '<span class="muted">No locations yet.</span>'}</div>
        ${bkCard()}
        ${extrasCard()}
        ${billingCard()}
        ${fairCard()}
        ${riskCard()}
        ${opsCards()}
        <div class="card"><h3>RAM oversell</h3>Sell up to <b>${pct(ovs())}</b> of each server's RAM. Customers rarely use all they pay for, so every server earns more, but one filled past 100% lags:
          at ${pct(OVERSELL.max)} full its customers cancel ${(1 + OVERSELL.churn * (OVERSELL.max - 1)).toFixed(1)}× as often, and RAM sold beyond what you own costs reputation.<br>
          ${S.servers.length ? `Sold now: ${usedAll()} of ${cap()} GB${overload() ? ` · <span class="bad">${pct(overload())} beyond your RAM</span>` : ''}<br>` : ''}<br>
          ${btn('oversell', '-0.05', '-', ovs() > 1)} <b>${pct(ovs())}</b> ${btn('oversell', '0.05', '+', ovs() < OVERSELL.max)}</div>
        <div class="card"><h3>Equipment insurance</h3>${pct(INSURANCE.rate * 12)} of your servers' price a year (${money(monthlyIns())}/mo now). Pays ${pct(INSURANCE.cover)} of a repair above ${money(INSURANCE.deductible)}; no cover under warranty.<br><br>${S.stage >= INSURANCE.stage ? btn('insure', '', S.insured ? 'Insured · cancel' : 'Insure', true, S.insured ? 'on' : '') : `<span class="muted">Needs ${STAGES[INSURANCE.stage].name}</span>`}</div>
        <div class="card"><h3>Backups</h3>${tiers(BACKUPS, 'backups', S.backups, t => `$${t.perGb}/GB/mo · -${pct(t.cut)} incident damage`)}</div></div>
      <h2>Profiles</h2><p class="muted">Every game autosaves daily in this browser as its own profile.</p>
      ${profileTable()}`;
  },

  finance() {
    const c = costs(), total = monthlyCosts(), rev = monthlyRev(), lim = LOAN_LIMIT[S.stage];
    return `<div class="grid"><div class="card"><h3>Monthly costs</h3><table class="kv">${Object.entries(c).map(([k, v]) =>
      `<tr><td>${k}</td><td>${money(v)}</td><td>${bar(total ? v / total : 0, false)}</td></tr>`).join('')}
      <tr><td><b>Total</b></td><td><b>${money(total)}</b></td><td></td></tr></table></div>
      <div class="card"><h3>Income</h3><table class="kv">${Object.entries(revenues()).filter(([, v]) => v > 0).map(([k, v]) =>
      `<tr><td>${k}</td><td>${money(v)}</td><td>${bar(v / rev, false)}</td></tr>`).join('')}</table>Revenue ${money(rev)}/mo<br>Profit <b class="${rev - total >= 0 ? 'good' : 'bad'}">${money(rev - total)}</b>/mo<br>
        Margin ${rev ? pct((rev - total) / rev) : '-'}<br><br>This month so far: ${money(S.ledger.rev - S.ledger.cost)} (paid on day ${MONTH})</div>
      ${bankCard()}
      ${unpaidCard()}
      ${lineCard()}
      ${financeEqCard()}${equityCard()}${ipoCard()}${sellCard()}
      <div class="card"><h3>Bank loan</h3>Debt <b>${money(S.debt)}</b> / limit ${money(lim)}<br>Interest ${pct(LOAN_RATE * loanMult())} per month · credit rating <b>${ratingName()}</b> ${bar(S.debt / lim)}
        ${[1000, 5000, 25000].filter(n => n <= lim).map(n => btn('borrow', n, `Borrow ${money(n)}`, S.debt + n <= lim)).join(' ')}<br><br>
        ${btn('repay', 1000, 'Repay $1,000', S.debt > 0 && S.money > 0)} ${btn('repay', 0, 'Repay all', S.debt > 0 && S.money >= S.debt)}
        <p class="muted">If your balance is below -$2,500 after a month is settled, you go bankrupt.</p></div></div>
      <h2>Monthly statements</h2>${S.history.length ? `<table><tr><th>Month</th><th>Revenue</th><th>Costs</th><th>Profit</th><th>Margin</th><th>Customers</th></tr>${S.history.map(h =>
        `<tr><td>${h.month}</td><td>${money(h.rev)}</td><td>${money(h.cost)}</td><td class="${h.rev >= h.cost ? 'good' : 'bad'}">${money(h.rev - h.cost)}</td><td>${h.rev ? pct((h.rev - h.cost) / h.rev) : '-'}</td><td>${h.customers}</td></tr>`).join('')}</table>`
        : '<p class="muted">Your first statement arrives at the end of month 1.</p>'}`;
  },

  inbox() {
    const todo = S.mail.filter(m => m.deal?.status === 'open').length;
    const shown = mailFilter === 'todo' ? S.mail.filter(m => m.deal?.status === 'open') : S.mail;
    const open = shown.find(m => m.id === S.openMail) || shown[0];
    if (open) open.read = true;
    const list = shown.map(m => `<button class="mail ${m.read ? '' : 'unread'} ${m.deal ? 'deal-' + DEAL_STATE[m.deal.status][1] : ''} ${m === open ? 'on' : ''}" data-act="read" data-arg="${m.id}">
      <b>${m.subject}</b><small>${m.from} · day ${m.day}</small>${m.deal ? dealChip(m.deal) : ''}</button>`).join('');
    const filter = `<div class="mailfilter">${btn('mailFilter', 'all', `All (${S.mail.length})`, true, mailFilter === 'all' ? 'on' : '')}
      ${btn('mailFilter', 'todo', `Reply needed (${todo})`, true, mailFilter === 'todo' ? 'on' : '')}
      ${['read', 'unread'].map(k => { const n = S.mail.filter(m => canClear(m, k === 'unread')).length; return btn('clearMail', k, `Clear ${k} (${n})`, n > 0); }).join('')}</div>`;
    return `<div class="inbox"><div class="maillist">${filter}${list || `<p class="muted">${mailFilter === 'todo' ? 'Nothing waits for a reply.' : 'No mail yet.'}</p>`}</div>
      <div class="mailview card">${open ? `<h3>${open.subject}</h3><p class="muted">From ${open.from} · day ${open.day} ${btn('delMail', open.id, 'Delete', open.deal?.status !== 'open')}</p>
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

  transit: tsalesView,
  adv() {
    const n = Object.keys(S.adv).length, card = a => S.adv[a.id] ? `<div class="card adv-on"><h3>${a.name}</h3>${a.desc}<br><span class="muted">Day ${S.adv[a.id]}</span></div>`
      : `<div class="card locked"><h3>${a.name}</h3>${a.desc}</div>`;
    const grid = hard => `<div class="grid">${ADVANCEMENTS.filter(a => !!a.hard === hard).map(card).join('')}</div>`;
    return `<h2>Advancements</h2><p>${n} of ${ADVANCEMENTS.length} unlocked</p>${bar(n / ADVANCEMENTS.length, false)}
      <h2>Milestones</h2>${grid(false)}<h2>Challenges</h2>${grid(true)}`;
  },

  log() { return `<div class="log">${S.log.map(l => `<div>${l}</div>`).join('')}</div>`; },
};

// deal mails: label and look per status. todo = waits for your answer
const DEAL_STATE = { open: ['Reply needed', 'todo'], won: ['Signed', 'won'], declined: ['Declined', 'done'], lost: ['Lost', 'lost'], expired: ['Expired', 'lost'] };
let mailFilter = 'all';
const dealChip = d => {
  const [label, cls] = DEAL_STATE[d.status], left = d.deadline - day();
  return `<i class="chip ${cls}">${label}${d.status === 'open' ? ` · ${left <= 0 ? 'last day' : left + 'd left'}` : ''}</i>`;
};

function dealBox(m) {
  if (m.deal.tr) return tsDealBox(m); // IP transit request (js/ui/transit.js)
  if (m.deal.ipl) return ipdDealBox(m); // IPv4 lease request (js/ui/ipdesk.js)
  const d = m.deal, chk = dealCheck(d), open = d.status === 'open';
  return `<div class="deal"><h3>Offer: ${money(d.ram * d.price)}/mo for ${d.months} months</h3>
    <table class="kv">${chk.rows.map(([label, ok]) => `<tr><td class="${ok ? 'good' : 'bad'}">${ok ? 'OK' : 'NO'}</td><td>${label}</td></tr>`).join('')}</table>
    ${chk.loc ? `<p class="muted">Best match: ${city(chk.loc.city).name}</p>` : ''}
    ${open ? `${btn('accept', m.id, 'Accept contract', chk.ok, 'primary')} ${!d.city ? btn('pickLoc', m.id, 'Choose location', S.locs.length > 0) : ''} ${btn('haggle', m.id, 'Ask for +12%', !d.haggled)} ${btn('decline', m.id, 'Decline')}
      <p class="muted">Expires day ${d.deadline}.</p>` : dealChip(d)}</div>`;
}


// arg: mail id, or "mailId:locId" when picked in the location dialog
Object.assign(A, {
  accept(arg) {
    const [id, lid] = String(arg).split(':'), d = findMail(id)?.deal, loc = lid ? S.locs.find(l => l.id === +lid) : undefined;
    if (d?.status === 'open' && dealCheck(d, loc).ok) { signContract(d, loc); closeModal(); }
  },
  pickLoc(id) { const d = findMail(id)?.deal; if (d?.status === 'open') modal({ title: 'Choose a location', body: locPicker(id, d), ok: 'Close', cancel: null }); },
});

// your locations side by side for a deal: stock, bandwidth, DDoS; the recommended one is what "Accept contract" uses
function locPicker(id, d) {
  const best = dealCheck(d).loc, bw = d.gbps + d.ram * GBPS_PER_GB;
  const rows = S.locs.map(l => dealRows(d, l)).sort((a, b) => b.score - a.score || b.free - a.free).map(r => {
    const l = r.loc, c = i => r.rows[i][1] ? 'good' : 'bad';
    return `<tr><td class="${c(0)}">${city(l.city).name}${l === best ? ' ' + tag('Recommended', 't1') : ''}</td><td class="${c(1)}">${r.free} / ${d.ram} GB</td>
      <td class="${c(2)}">${bwUsed(l).toFixed(2)} / ${bwCap(l).toFixed(1)} Gbps used</td>${d.ddos ? `<td class="${c(3)}">${DDOS[l.ddos].name}</td>` : ''}
      <td>${btn('accept', id + ':' + l.id, 'Select', r.ok, l === best ? 'primary' : '')}</td></tr>`;
  }).join('');
  return `<table class="tight"><tr><th>Location</th><th>Free GB</th><th>Bandwidth (needs ${bw.toFixed(2)} Gbps spare)</th>${d.ddos ? '<th>DDoS</th>' : ''}<th></th></tr>${rows}</table>
    <p class="muted">Green: meets the request. Only locations that meet every row can be selected.</p>`;
}
