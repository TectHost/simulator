// IP addresses page (Infrastructure, Colocation and later): what you have and use. Folding sections (foldSec, js/ui/servers.js):
// IPv4 per location, provider IPs and IPv6 for one location, your blocks, the dedicated IP add-on and the leasing desk.
// Getting more space (registries, ASN, the market) is its own page, IP market: js/ui/ipmarket.js. Logic: js/core/ips.js, js/core/ipmarket.js.
const pfxOf = n => `/${PL(n)}`;
const blockSrc = b => b.src === 'pa' ? `${b.prov === 'house' ? FAC[b.fac]?.name ?? 'Datacenter' : CARRIERS[b.prov].name} (provider)`
  : b.src === 'lease' ? `${LESSORS[b.prov].name} (lease)` : b.prov === 'wait' ? 'Waiting list' : `Bought via ${BROKERS[b.prov].name}`;

VIEWS.ips = function () {
  if (S.stage < IP_STAGE) return `<div class="grid">${locked('IP addresses', IP_STAGE)}</div>`;
  if (!S.locs.length) return '<p class="muted">Open a location first.</p>';
  const l = ipAtLoc(), u = ipUsedBy(), used = sum(S.locs, x => u.get(x.id) || 0), cap = sum(S.locs, ipCap), full = S.locs.filter(x => (u.get(x.id) || 0) >= ipCap(x)).length;
  const own = S.ipb.filter(b => b.src !== 'pa'), let_ = S.ipb.filter(b => b.out).length, a = S.ipAddon;
  return `<p class="muted">Every server you build, dedicated IP and contract client takes one IPv4 address. Provider IPs (Order IPs below) are the fastest way
    to get more. Your own or leased blocks cost less per IP but need a registry and an AS number. ${btn('go', 'ipmkt', 'IP market')}</p>
    ${foldSec('ip-use', 'IPv4 by location', `${used} of ${cap} used${full ? ` · <span class="t3">${full} full</span>` : ''}`, ipLocCard())}
    ${foldSec('ip-order', `Order IPs in ${city(l.city).name}`, bgp(l) ? 'BGP ready' : 'provider IPs and IPv6', ipOrderCard(l))}
    ${foldSec('ip-blocks', 'Your IPv4 blocks', `${S.ipb.length} block(s) · ${own.length} own or leased`, blocksCard())}
    ${foldSec('ip-addon', 'Dedicated IP add-on', a.on ? `on · ${money(sum(S.customers, ipBill) + sum(S.contracts, kIps))}/mo` : 'off', addonCard())}
    ${foldSec('ip-desk', 'Leasing desk', `${let_} leased · ${money(ipLeaseRev())}/mo`, ipdCard())}`;
};

function ipLocCard() {
  const u = ipUsedBy(), at = ipAtLoc();
  const rows = S.locs.map(l => {
    const cap = ipCap(l), used = u.get(l.id) || 0;
    return `<tr><td>${city(l.city).name}</td><td>${cap}</td><td class="${used > cap ? 'bad' : ''}">${used}</td><td>${Math.max(0, cap - used)}</td><td>${bar(cap ? used / cap : used ? 1 : 0)}</td>
      <td>${v6Ok(l) ? `${v6Cap(l).toLocaleString()} /64` : '<span class="muted">None</span>'}</td><td>${btn('ipAt', l.id, l === at ? 'Selected' : 'Manage', l !== at, l === at ? 'on' : '')}</td></tr>`;
  }).join('');
  return `<div class="card"><p class="muted">Pick a location to order IPs for it.</p><table class="tight"><tr><th>Location</th><th>Usable</th><th>Used</th><th>Free</th><th></th><th>IPv6</th><th></th></tr>${rows}</table></div>`;
}

function ipOrderCard(l) {
  const offers = paOffers(l), own = srvAt(l).filter(s => s.kind === 'own').length, ded = custAt(l).filter(c => c.ip).length;
  const kc = sum(S.contracts.filter(k => k.loc === l.id), k => k.ips || 0), cap = ipCap(l);
  const rows = offers.map(o => `<tr><td>${o.name}</td><td>$${o.per.toFixed(2)}/IP</td><td>${o.held} / ${o.max}</td>
    <td>${o.sizes.map(n => btn('ipPa', `${o.prov},${n}`, `${pfxOf(n)} ${money(n * o.per)}/mo`, paOk(o, n))).join(' ')}</td></tr>`).join('');
  const why = !S.asn ? 'needs your own AS number (IP market page)' : !asnReady() ? `AS${S.asn.n} is ready on day ${S.asn.ready}` : 'needs a paid carrier here';
  const v6 = [btn('v6', 'house', `${FAC[l.fac].name}: /56, ${V6.house} /64s`, true, l.v6?.src === 'house' ? 'on' : ''),
    ...Object.keys(l.tr).filter(k => l.tr[k] > 0).map(k => btn('v6', `carrier,${k}`, `${CARRIERS[k].name}: /48`, true, l.v6?.prov === k ? 'on' : '')),
    ...Object.keys(S.rir).map(k => btn('v6', `own,${k}`, `Your ${RIRS[k].name} /32: a /48`, bgp(l), l.v6?.src === 'own' && l.v6.prov === k ? 'on' : ''))].join(' ');
  return `<div class="card">
    <table class="kv"><tr><td>IPv4 used</td><td>${own} own server(s) · ${ded} dedicated IP(s) · ${kc} for contracts</td></tr>
    <tr><td>IPv4 usable</td><td>${cap}${ipIncl(l) ? ` (${ipIncl(l)} included with your racks)` : ''}</td></tr>
    <tr><td>${term('BGP')}</td><td>${bgp(l) ? '<b class="good">Ready:</b> your own and leased blocks can be announced here' : `<span class="bad">Not ready:</span> ${why}`}</td></tr></table>
    <h4>Provider IPs</h4><p class="muted">Rented by the month from the datacenter or from a carrier you pay here. They only work with that provider: drop the carrier or move out and they go back.
    Providers assign more only once ${Math.round(IP_JUSTIFY * 100)}% of what you have here is in use${cap ? ` (now ${pct(ipUsed(l) / cap)})` : ''}.</p>
    <table class="tight"><tr><th>Provider</th><th>Price</th><th>Have / max</th><th>Order</th></tr>${rows}</table>
    <h4>IPv6</h4><p class="muted">Each customer and server gets a /64. Players notice: up to +${V6.rep} reputation when every customer has IPv6. Free from every source.</p>
    <div class="opts">${v6}</div></div>`;
}

function addonCard() {
  const a = S.ipAddon, paying = S.customers.filter(c => c.ip && c.ipp).length, net = S.customers.filter(c => c.ip && !c.ipp).length;
  return `<div class="card"><p class="muted">Game servers share an IP and get a port. A dedicated IPv4 lets players join without the port.
    Only servers on your own hardware can have one. Networks plans always need one, included in the plan.</p>
    <table class="kv"><tr><td>Selling</td><td>${a.on ? '<b class="good">On</b>' : '<b class="bad">Off</b>'} ${btn('ipAddon', 'on', a.on ? 'Stop selling' : 'Sell the add-on', true, a.on ? '' : 'primary')}</td></tr>
    <tr><td>Price</td><td>$${a.price.toFixed(2)}/mo ${btn('ipAddon', '-0.25', '-', a.price > .5)}${btn('ipAddon', '0.25', '+', a.price < 15)}${btn('ipAddon', 'market', 'Market')}</td></tr>
    <tr><td>Market</td><td>$${addonMarket().toFixed(2)}/mo</td></tr>
    <tr><td>Customers</td><td>${paying} paying · ${net} Networks (included)</td></tr>
    <tr><td>Revenue</td><td class="good">${money(sum(S.customers, ipBill) + sum(S.contracts, kIps))}/mo</td></tr></table></div>`;
}

function blockState(b) {
  const l = loc(b.loc), out = [];
  if (!ipLive(b)) out.push(`Transfer lands day ${b.ready}`);
  if (b.out) out.push(`<span class="good">Leased to ${b.out.name} +${money(b.out.mo)}/mo</span>`);
  else if (b.rent) out.push(ipLive(b) ? 'Offered for lease' : 'Offered for lease once it lands');
  else if (l) out.push(ipRouted(b, l) ? `Announced at ${city(l.city).name}` : `<span class="bad">Not routed at ${city(l.city).name}: no BGP</span>`);
  else if (ipLive(b)) out.push('<span class="muted">Not announced</span>');
  if (b.dirty) out.push(`<span class="bad">On spam blocklists${b.delist ? `, delisting by day ${b.delist}` : ''}</span>`);
  if (b.src === 'own' && day() < (b.hold ?? 0)) out.push(`<span class="muted">Registry hold to day ${b.hold}</span>`);
  if (b.src === 'lease' && day() < b.until) out.push(`<span class="muted">Minimum term to day ${b.until}</span>`);
  return out.join('<br>');
}
function blockActs(b) {
  const a = [];
  if (b.src === 'pa') a.push(btn('ipRelease', b.id, 'Return', canPull(b)));
  else a.push(btn('ipMove', b.id, 'Announce...', !b.out));
  if (b.src === 'lease') a.push(btn('ipRelease', b.id, 'End lease', day() >= b.until && canPull(b)));
  if (b.src === 'own') {
    a.push(btn('ipRent', b.id, b.rent ? (b.out ? 'Don\'t renew' : 'Stop offering') : 'Offer for lease', ipLive(b) && b.loc == null));
    a.push(btn('ipSell', b.id, `Sell ~${money(sellValue(b))}`, !sellWhy(b)));
    if (b.size >= 512) a.push(btn('ipSplit', b.id, 'Split', ipLive(b) && !b.out));
  }
  if (b.dirty) a.push(btn('ipDelist', b.id, `Request delisting ${money(IP_DIRTY.delist)}`, !b.delist && S.money >= IP_DIRTY.delist));
  return a.join(' ');
}
function blocksCard() {
  const { items, bar: pg } = paged('ipb', cheapest(S.ipb, b => b.mo || 0), 20);
  const rows = items.map(b => `<tr><td translate="no">${b.pfx}</td><td>${IP_USABLE(b.size).toLocaleString()}</td><td>${blockSrc(b)}</td><td>${RIRS[b.rir]?.name ?? '-'}</td>
    <td>${blockState(b)}</td><td>${b.mo ? `${money(b.mo)}/mo` : '-'}</td><td>${blockActs(b)}</td></tr>`).join('');
  return `${S.ipb.length ? `${pg}<table class="tight"><tr><th>Prefix</th><th>Usable</th><th>Source</th><th>Registry</th><th>Status</th><th>Cost</th><th></th></tr>${rows}</table>${pg}`
    : '<p class="muted">None yet: your racks include a /29 (5 usable). Order provider IPs above, or lease or buy blocks on the IP market page.</p>'}`;
}
