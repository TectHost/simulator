// Selling IP space: the leasing desk card (IP addresses page), the IP space card on the Transit tab, and the Inbox box for lease requests.
// Logic: js/core/ipdesk.js.
function ipdCard() {
  const P = ipdPolicy(), let_ = S.ipb.filter(b => b.out), offered = S.ipb.filter(b => b.rent && !b.out);
  const { items, bar: pg } = paged('ipd', cheapest(let_, b => b.out.mo), 15);
  const rows = items.map(b => `<tr><td translate="no">${b.pfx}</td><td>${b.out.name}</td><td>${IPD_KINDS[b.out.kind].name}</td><td>$${b.out.per.toFixed(3)}/IP</td>
    <td class="good">${money(b.out.mo)}/mo</td><td>day ${b.out.until}${b.rent ? '' : ' <span class="muted">(not renewed)</span>'}</td>
    <td>${b.dirty ? `<span class="bad">Blocklisted</span> ${btn('ipdEvict', b.id, 'Evict (abuse clause)')}` : '<span class="muted">Clean</span>'}</td></tr>`).join('');
  return `<h2>Leasing desk</h2><div class="card"><p class="muted">Lease your own blocks to other networks: hosts, ISPs, SaaS and VPN providers announce them from their own network.
    Mark a block with "Offer for lease" in Your IPv4 blocks. Tenants sign 1-12 month leases and renew if your price is fair; a /22 or bigger always comes as an offer in the Inbox.
    Some tenants abuse their space: VPN and proxy providers pay more but get blocks blocklisted most.</p>
    <table class="kv"><tr><td>Small leases</td><td>${P.on ? '<b class="good">Sign by themselves</b>' : '<b class="bad">Tenants ask in the Inbox</b>'}
      ${btn('ipdSet', 'on', P.on ? 'Ask me first' : 'Sign by themselves')}</td></tr>
    <tr><td>Price</td><td>${P.pct}% of the lease market ${btn('ipdSet', '-5', '-', P.pct > 50)}${btn('ipdSet', '5', '+', P.pct < 200)}${btn('ipdSet', 'market', 'Market')}</td></tr>
    <tr><td>Market</td><td>$${(IP_LEASE * S.market.ip).toFixed(3)}/IP a month for a clean /24 (${money(256 * IP_LEASE * S.market.ip)}/mo)</td></tr>
    <tr><td>Blocks</td><td>${let_.length} leased · ${offered.length} offered, waiting for a tenant · <b class="good">${money(ipLeaseRev())}/mo</b></td></tr></table>
    ${let_.length ? `${pg}<table class="tight"><tr><th>Block</th><th>Tenant</th><th>Type</th><th>Price</th><th>Monthly</th><th>Ends</th><th>Abuse</th></tr>${rows}</table>${pg}` : '<p class="muted">No tenants yet.</p>'}</div>`;
}

function tsipCard() {
  const P = tsipPolicy(), list = S.tsales.filter(s => s.v4 || s.v6), pool = v6Pool(), used = v6Used();
  const more = Object.keys(S.rir).filter(k => (S.rir[k].v6n || 1) < V6_MAX).map(k => btn('v6More', k, `Extend ${RIRS[k].name} IPv6`, pool && used >= pool * V6_EXTEND)).join(' ');
  return `<h2>IP space for transit buyers</h2><div class="card"><p class="muted">Many buyers want IP space with their transit: IPv4 from your own or leased blocks announced at their PoP
    (provider IPs can't be passed on), and an IPv6 assignment from your registry /32s. ISPs ask for a /40 or /36, hosts a /44 or /40, companies a /48.
    Buyers who sign by themselves take IPv4 if your price is fair and IPv6 if it is free or cheap; big buyers ask in the Inbox.</p>
    <table class="kv"><tr><td>IPv4 price</td><td>$${P.v4.toFixed(2)}/IP a month ${btn('tsipSet', 'v4:-0.05', '-', P.v4 > .1)}${btn('tsipSet', 'v4:0.05', '+', P.v4 < 5)}${btn('tsipSet', 'v4:market', 'Market')}
      <span class="muted">market $${tsipMarket().toFixed(2)}</span></td></tr>
    <tr><td>IPv6 fee</td><td>${P.v6 ? `${money(P.v6)}/mo per assignment` : 'Free'} ${btn('tsipSet', 'v6:-5', '-', P.v6 > 0)}${btn('tsipSet', 'v6:5', '+', P.v6 < 500)}${btn('tsipSet', 'v6:free', 'Free')}
      <span class="muted">most carriers give it away</span></td></tr>
    <tr><td>IPv4 given</td><td>${sum(list, s => s.v4 || 0).toLocaleString()} addresses to ${list.filter(s => s.v4).length} buyer(s)</td></tr>
    <tr><td>IPv6</td><td>${pool ? `${used.toLocaleString()} / ${pool.toLocaleString()} /48s assigned ${bar(used / pool)} ${more}` : '<span class="bad">No registry /32 yet: join a registry on the IP addresses page.</span>'}</td></tr>
    <tr><td>Revenue</td><td class="good">${money(sum(S.tsales, tsIpBill))}/mo</td></tr></table></div>`;
}
const tsIpText = s => [s.v4 && `/${PL(s.v4)}`, s.v6 && `v6 /${v6Len(s.v6)}`].filter(Boolean).join(' · ') || '-';

function ipdDealBox(m) {
  const d = m.deal, chk = ipdDealCheck(d), open = d.status === 'open', mkt = chk.b ? ipdMarket(chk.b) : IP_LEASE * S.market.ip;
  return `<div class="deal"><h3>Offer: ${money(d.size * d.per)}/mo for ${d.months} months</h3>
    <table class="kv">${chk.rows.map(([label, ok]) => `<tr><td class="${ok ? 'good' : 'bad'}">${ok ? 'OK' : 'NO'}</td><td>${label}</td></tr>`).join('')}</table>
    <p class="muted">$${d.per.toFixed(3)} per IP, the lease market is $${mkt.toFixed(3)}. ${IPD_KINDS[d.kind].abuse >= .001 ? 'Tenants like this often get blocks blocklisted.' : 'Tenants like this rarely get blocks blocklisted.'}</p>
    ${open ? `${btn('accept', m.id, 'Accept lease', chk.ok, 'primary')} ${btn('haggle', m.id, 'Ask for +8%', !d.haggled)} ${btn('decline', m.id, 'Decline')}
      <p class="muted">Expires day ${d.deadline}.</p>` : dealChip(d)}</div>`;
}
