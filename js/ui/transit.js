// Drawer tab "Sell" (Tier 2 Carrier): one PoP's transit sales, its own settings or the company policy, and its buyers.
// Also the Inbox box for transit requests. Company-wide view: js/ui/tsales.js.
const tsProfitText = p => `<b class="${p >= 0 ? 'good' : 'bad'}">${p >= 0 ? '+' : ''}${money(p)}/mo</b>`;
const tsKw = v => `$${v.toFixed(3)}/Mbps`;
// why a PoP draws few buyers: the weakest of its factors (js/core/transit.js)
function tsInterest(l) {
  const d = tsDraw(l), n = paidCarriers(l), t = FAC[l.fac].type;
  const why = !n ? 'needs a paid carrier' : n < 3 ? `${n} carrier(s): buyers want 3` : TS_FAC[t] < .5 ? `${FAC_TYPES[t].label}: few carriers' customers here`
    : tsHub(l) < .7 ? 'small market' : '';
  return { d, label: d >= .8 ? 'High' : d >= .35 ? 'Medium' : d > 0 ? 'Low' : 'None', cls: d >= .8 ? 't1' : d >= .35 ? 't2' : 't3', why };
}
const tsSettings = (l, c, arg) => `<table class="kv"><tr><td>Selling</td><td>${c.on ? '<b class="good">On</b>' : '<b class="bad">Off: buyers ask in the Inbox</b>'}
    ${btn('tsSet', arg + 'on', c.on ? 'Stop selling' : 'Sell here', true, c.on ? '' : 'primary')}</td></tr>
  <tr><td>Keep free for your servers</td><td>${c.keep}% of transit ${btn('tsSet', arg + 'keep:-5', '-', c.keep > 0)}${btn('tsSet', arg + 'keep:5', '+', c.keep < 90)}</td></tr>
  <tr><td>Price</td><td>${c.pct}% of the local market ${btn('tsSet', arg + 'pct:-5', '-', c.pct > 50)}${btn('tsSet', arg + 'pct:5', '+', c.pct < 200)}${btn('tsSet', arg + 'pct:market', 'Market')}</td></tr>
  <tr><td>Biggest commit that signs by itself</td><td>${c.max ?? 100} Gbps ${btn('tsSet', arg + 'max:-1', '-', (c.max ?? 100) > 1)}${btn('tsSet', arg + 'max:1', '+', (c.max ?? 100) < 100)}
    <span class="muted">bigger buyers ask in the Inbox</span></td></tr></table>`;
// estimated profit per buyer size at your list price, green or red
const tsMarginRow = l => [1, 10, 40, 100].map(g => { const m = tsMargin(l, g, tsOffer(l, g)); return `${g} Gbps <b class="${m >= 0 ? 'good' : 'bad'}">${m >= 0 ? '+' : ''}${money(m)}/mo</b>`; }).join(' · ');
const tsBuyerRows = (key, all, per = 25) => { const { items: list, bar: pg } = paged(key, all, per); return list.length ? `${pg}<table class="tight"><tr><th>Buyer</th><th>Type</th><th>Commit</th><th>95th pct</th><th>$/Mbps</th><th>IP space</th><th>Bill</th><th>Ends</th><th>Breaches</th></tr>
  ${list.map(s => `<tr><td>${s.name}</td><td>${TS_KINDS[s.kind].name}</td><td>${s.gbps} Gbps</td><td class="${s.use > 1 ? 'good' : ''}">${pct(s.use)}</td><td>${tsKw(s.price)}</td><td>${tsIpText(s)}</td>
    <td class="good">${money(tsBill(s) + tsIpBill(s))}/mo</td><td>day ${s.until}</td><td class="${s.hits ? 'bad' : ''}">${s.hits} / ${TS_CHRONIC}</td></tr>`).join('')}</table>${pg}` : '<p class="muted">No buyers here yet.</p>'; };

function sellPane(l) {
  if (S.stage < 4) return `<h2>Sell IP transit</h2>${locked('Selling IP transit', 4)}`;
  const c = tsCfg(l), i = tsInterest(l), capN = bwCap(l), cost = capN ? locCosts(l)['IP transit'] / capN / 1000 : 0;
  return `<h2>Sell IP transit</h2><p class="muted">ISPs, hosts and companies buy transit at ${city(l.city).name} on 12-36 month contracts, billed at the 95th percentile.
    They rarely use their whole commit, so you can sell more than you have, but a congested or offline PoP owes SLA credits, and ${TS_CHRONIC} breaches in a term lose the buyer.</p>
    <p>${l.ts ? `Custom settings at this PoP. ${btn('tsAuto', l.id, 'Use the company policy')}` : `Follows the company policy on the Transit tab${tsPolicy().on ? '' : ', where selling is off'}.${tsHubBldg(l) ? '' : ` Selling stays off in this ${FAC_TYPES[FAC[l.fac].type].label}: it draws few transit buyers for the same ${money(TS_POP_MO)}/mo of edge routers. Turn it on here if you want it.`} Changing a value here makes it custom.`}</p>
    ${tsSettings(l, c, 'pop:')}
    <table class="kv"><tr><td>Buyer interest</td><td>${tag(i.label, i.cls)} ${i.why}</td></tr>
    <tr><td>Your list price</td><td>${[1, 10, 100].map(g => `${g} Gbps ${tsKw(tsOffer(l, g))}`).join(' · ')}</td></tr>
    <tr><td>Your transit costs</td><td>~${tsKw(cost)} of capacity</td></tr>
    <tr><td>Profit per buyer</td><td>${tsMarginRow(l)}<br><span class="muted">At your list price, with traffic at ${Math.round(TS_EST_USE * 100)}% of the commit, after transit and the router port. Edge routers and SLA credits not included.</span></td></tr>
    <tr><td>Carrier costs</td><td>${money(tsCostMo(l))}/mo: edge routers ${money(tsCfg(l).on || tsBuyers(l).length ? TS_POP_MO : 0)} + ${tsBuyers(l).length} port(s)</td></tr>
    <tr><td>Sold</td><td>${tsSold(l)} Gbps committed · ${tsUse(l).toFixed(1)} Gbps used · <b class="good">${money(tsRev(l))}/mo</b></td></tr>
    <tr><td>Transit profit</td><td>${tsProfitText(tsProfit(l))}<br><span class="muted">Sales minus carrier costs and the transit your buyers' traffic uses at ~${tsKw(tsCostG(l) / 1000)}. SLA credits not included.</span></td></tr>
    <tr><td>Transit used</td><td>${bwUsed(l).toFixed(1)} / ${capN.toFixed(1)} Gbps ${bar(capN ? bwUsed(l) / capN : 1)}</td></tr></table>
    ${tsBuyerRows('tsl' + l.id, cheapest(tsBuyers(l), s => s.until), 15)}`;
}

// Inbox: a transit request (deal.tr); Accept goes through A.accept like hosting deals
function tsDealBox(m) {
  const d = m.deal, chk = tsDealCheck(d), open = d.status === 'open';
  return `<div class="deal"><h3>Offer: ${money(d.gbps * 1000 * d.price)}/mo for ${d.months} months</h3>
    <table class="kv">${chk.rows.map(([label, ok, opt]) => `<tr><td class="${ok ? 'good' : opt ? 'muted' : 'bad'}">${ok ? 'OK' : opt ? '-' : 'NO'}</td><td>${label}</td></tr>`).join('')}</table>
    ${chk.loc ? (m => `<p>Estimated profit: <b class="${m >= 0 ? 'good' : 'bad'}">${m >= 0 ? '+' : ''}${money(m)}/mo</b> <span class="muted">with their traffic at ${pct(d.use)} of the commit, after your transit and the router port</span></p>`)(tsMargin(chk.loc, d.gbps, d.price, d.use)) : ''}
    <p class="muted">${d.gbps} Gbps at ${tsKw(d.price)}, market ${chk.loc ? tsKw(tsMarket(chk.loc, d.gbps)) : '-'} for this size.${d.v4 ? ` IP space, if you provide it: up to ${money(d.v4 * d.v4p + d.v6p)}/mo more.` : ''}</p>
    ${open ? `${btn('accept', m.id, 'Accept contract', chk.ok, 'primary')} ${btn('haggle', m.id, 'Ask for +8%', !d.haggled)} ${btn('decline', m.id, 'Decline')}
      <p class="muted">Expires day ${d.deadline}.</p>` : dealChip(d)}</div>`;
}
function tsHaggle(m) {
  const d = m.deal, who = m.from.split(' · ')[0];
  d.haggled = true;
  const pr = TS_KINDS[d.kind].price; // price-hungry buyers (CDNs, hosts) give in less and walk away more
  if (Math.random() < .5 + S.rep / 400 - pr / 15) {
    d.price = +(d.price * 1.08).toFixed(3);
    mail(m.from, `Re: ${m.subject}`, `Fine, we can do ${tsKw(d.price)} (${money(d.gbps * 1000 * d.price)}/mo). The offer in the first email is updated.\n\n${who}`, null, 'transit');
  } else if (Math.random() < pr / 10) {
    d.status = 'lost';
    mail(m.from, `Re: ${m.subject}`, `Transit is a commodity for us, and another carrier quoted less. We're going with them.\n\n${who}`, null, 'transit');
  } else mail(m.from, `Re: ${m.subject}`, `That's above what we pay elsewhere. Our original offer stands.\n\n${who}`, null, 'transit');
}

Object.assign(A, {
  // "pop:key:delta" changes the open PoP (making it custom), "co:key:delta" the company policy
  tsSet(arg) {
    const [who, k, v] = arg.split(':'), l = who === 'pop' && locIn(S.sel);
    if (who === 'pop' && !l) return;
    const c = { ...(l ? tsCfg(l) : tsPolicy()) };
    if (k === 'on') c.on = !c.on;
    else if (k === 'keep') c.keep = clamp(c.keep + +v, 0, 90);
    else if (k === 'max') { const i = TS_SIZES.indexOf(c.max ?? 100); c.max = TS_SIZES[clamp(i + +v, 0, TS_SIZES.length - 1)]; }
    else c.pct = v === 'market' ? 100 : clamp(c.pct + +v, 50, 200);
    if (l) l.ts = c; else S.tsell = c;
  },
  tsAuto(id) { const l = loc(+id); if (l) delete l.ts; },
});
