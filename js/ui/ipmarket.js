// IP market page (Infrastructure, Colocation and later): the steps to your own IPv4, regional registries (membership, ASN, waiting lists)
// and the IPv4 market (brokers and lease marketplaces), each in a folding section. Logic: js/core/ipmarket.js.
VIEWS.ipmkt = function () {
  if (S.stage < IP_STAGE) return `<div class="grid">${locked('IP market', IP_STAGE)}</div>`;
  const o = S.ipOffers, n = Object.keys(S.rir).length;
  return `<p class="muted">IPv4 ran out years ago. Provider IPs on the IP addresses page are quick but cost the most per IP; here you lease
    or buy your own blocks. IPv4 index ${(S.market.ip * 100).toFixed(0)}% · about $${(IP_PRICE[24] * S.market.ip).toFixed(2)}/IP to buy a /24. ${btn('go', 'ips', 'IP addresses')}</p>
    ${ipSteps()}
    ${foldSec('ip-rir', 'Registries and AS number', `${n ? `member of ${n}` : 'not a member'} · ${S.asn ? `AS${S.asn.n}` : 'no AS number'}`, rirCard())}
    ${foldSec('ip-lease', 'Lease IPv4', o ? `${o.lease.length} offer(s) · new on day ${o.next}` : 'listings tomorrow', ipLeaseCard(o))}
    ${foldSec('ip-buy', 'Buy IPv4', o ? `${o.buy.length} listing(s) · new on day ${o.next}` : 'listings tomorrow', ipBuyCard(o))}`;
};

// the path from provider IPs to announcing your own block, with what is done
function ipSteps() {
  const own = S.ipb.filter(b => b.src !== 'pa'), step = (done, what) => `<tr><td>${done === 'wait' ? '<span class="t2">Pending</span>' : done ? '<b class="good">Done</b>' : '<span class="muted">To do</span>'}</td><td>${what}</td></tr>`;
  return `<div class="card"><h3>Your own IPv4</h3><table class="tight">
    ${step(Object.keys(S.rir).length, 'Join a registry (below). Buying needs the block\'s registry; leasing works with any.')}
    ${step(asnReady() || S.asn && 'wait', 'Request an AS number from your registry (3-10 days).')}
    ${step(S.locs.some(bgp), 'Pay an IP transit carrier at a location: with your AS number, that gives BGP there.')}
    ${step(own.length, 'Lease or buy a block (below).')}
    ${step(own.some(b => b.loc != null && ipRouted(b, loc(b.loc))), 'Announce it at a location with BGP: "Announce..." in Your IPv4 blocks.')}</table></div>`;
}

function rirCard() {
  const rows = cheapest(Object.keys(RIRS), k => RIRS[k].join + rirYr(k)).map(k => {
    const R = RIRS[k], r = S.rir[k];
    const wait = !r ? '-' : r.wait ? `Day ${r.wait}` : waitOk(k) ? btn('ipWait', k, `Join for a ${pfxOf(R.waitSize)}`) : '<span class="muted">Not eligible</span>';
    return `<tr><td><b>${R.name}</b></td><td>${R.regs.map(x => REGIONS[x][0]).join('<br>')}</td><td>${money(R.join)}</td><td>${money(rirYr(k))}/yr</td>
      <td>${r ? `<span class="good">Member</span> · <span translate="no">${v6Of(r)}</span>${ipHeld(k) ? ` · <span>${ipHeld(k).toLocaleString()} IPv4</span>` : ''}` : '<span class="muted">Not a member</span>'}</td><td>${wait}</td>
      <td>${r ? btn('rirLeave', k, 'Leave', !ipHeld(k) && S.asn?.rir !== k && !r.wait) : btn('rirJoin', k, 'Join', S.money >= R.join, 'primary')}</td></tr>`;
  }).join('');
  const asn = S.asn ? `<b>AS${S.asn.n}</b> from ${RIRS[S.asn.rir].name}${asnReady() ? '' : `, ready on day ${S.asn.ready}`}`
    : Object.keys(S.rir).length ? Object.keys(S.rir).map(k => btn('asn', k, `Request from ${RIRS[k].name}`)).join(' ') : '<span class="muted">Join a registry first.</span>';
  return `<div class="card"><p class="muted">Members (LIRs) can hold IPv4 bought on the market, get an AS number to announce their own and leased blocks over BGP,
    and get an IPv6 /32 for free. You can hold blocks from any registry you are a member of. Waiting lists give a newcomer one small block after a long wait,
    and that block can't be sold for years. ARIN bills by how much you hold there.</p>
    <table class="kv"><tr><td>${term('ASN', 'AS number')}</td><td>${asn}</td></tr></table>
    <table class="tight"><tr><th>Registry</th><th>Region</th><th>Join</th><th>Fee</th><th>Status</th><th>Waiting list</th><th></th></tr>${rows}</table></div>`;
}

const ipDirtyTag = x => x.dirty ? ` ${tag('Blocklisted', 't3')}` : '';
const ipNone = '<tr><td colspan="7" class="muted">Sold out until the next listings.</td></tr>';

function ipLeaseCard(o) {
  if (!o) return '<p class="muted">The first listings arrive tomorrow.</p>';
  const rows = cheapest(o.lease, x => x.per).map(x => {
    const L = LESSORS[x.lessor], mo = x.size * x.per;
    return `<tr><td>${pfxOf(x.size)} · ${x.size.toLocaleString()}${ipDirtyTag(x)}</td><td>${RIRS[x.rir].name}</td><td>${L.name}</td><td>$${x.per.toFixed(3)}/IP</td>
      <td>${money(mo)}/mo</td><td>${L.term} mo</td><td>${btn('ipLease', x.id, 'Lease', S.money >= mo)}</td></tr>`;
  }).join('');
  return `<div class="card"><p class="muted">No registry membership needed, but announcing the block needs your own AS number. First month paid up front.</p>
    <p class="muted">Blocklisted ranges are cheaper but cost reputation while you use them, until a delisting request works.</p>
    <p class="muted">${Object.values(LESSORS).map(L => `<b>${L.name}:</b> <span>${L.desc}</span>`).join('<br>')}</p>
    <table class="tight"><tr><th>Block</th><th>Registry</th><th>Lessor</th><th>Price</th><th>Monthly</th><th>Minimum</th><th></th></tr>${rows || ipNone}</table></div>`;
}

function ipBuyCard(o) {
  if (!o) return '<p class="muted">The first listings arrive tomorrow.</p>';
  const rows = cheapest(o.buy, x => x.price).map(x => {
    const B = BROKERS[x.broker], cost = buyCost(x), ok = member(x.rir);
    return `<tr><td>${pfxOf(x.size)} · ${x.size.toLocaleString()}${ipDirtyTag(x)}</td><td>${RIRS[x.rir].name}</td><td>${B.name} (+${Math.round(B.fee * 100)}%)</td>
      <td>$${x.price.toFixed(2)}/IP</td><td>${money(cost)}</td><td>${btn('ipBuy', x.id, ok ? 'Buy' : `Needs ${RIRS[x.rir].name}`, ok && S.money >= cost, ok ? 'primary' : '')}</td></tr>`;
  }).join('');
  return `<div class="card"><p class="muted">Paid now, yours once the registry transfer is done (2-8 weeks). You need to be a member of the block's registry.</p>
    <p class="muted">Blocklisted ranges are cheaper but cost reputation while you use them, until a delisting request works.</p>
    <p class="muted">${Object.values(BROKERS).map(B => `<b>${B.name}:</b> <span>${B.desc}</span>`).join('<br>')}</p>
    <table class="tight"><tr><th>Block</th><th>Registry</th><th>Broker</th><th>Price</th><th>Total</th><th></th></tr>${rows || ipNone}</table></div>`;
}
