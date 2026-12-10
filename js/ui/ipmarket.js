// IP addresses page, second half: regional registries (membership, ASN, waiting lists) and the IPv4 market (brokers and lease marketplaces).
// Logic: js/core/ipmarket.js.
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
  return `<h2>Registries</h2><div class="card"><p class="muted">Members (LIRs) can hold IPv4 bought on the market, get an AS number to announce their own and leased blocks over BGP,
    and get an IPv6 /32 for free. You can hold blocks from any registry you are a member of. Waiting lists give a newcomer one small block after a long wait,
    and that block can't be sold for years. ARIN bills by how much you hold there.</p>
    <table class="tight"><tr><th>Registry</th><th>Region</th><th>Join</th><th>Fee</th><th>Status</th><th>Waiting list</th><th></th></tr>${rows}</table>
    <table class="kv"><tr><td>AS number</td><td>${asn}</td></tr></table></div>`;
}

function ipMarketCards() {
  const o = S.ipOffers, dirty = x => x.dirty ? ` ${tag('Blocklisted', 't3')}` : '';
  if (!o) return '<h2>IPv4 market</h2><p class="muted">The first listings arrive tomorrow.</p>';
  const buy = cheapest(o.buy, x => x.price).map(x => {
    const B = BROKERS[x.broker], cost = buyCost(x), ok = member(x.rir);
    return `<tr><td>${pfxOf(x.size)} · ${x.size.toLocaleString()}${dirty(x)}</td><td>${RIRS[x.rir].name}</td><td>${B.name} (+${Math.round(B.fee * 100)}%)</td>
      <td>$${x.price.toFixed(2)}/IP</td><td>${money(cost)}</td><td>${btn('ipBuy', x.id, ok ? 'Buy' : `Needs ${RIRS[x.rir].name}`, ok && S.money >= cost, ok ? 'primary' : '')}</td></tr>`;
  }).join('');
  const lease = cheapest(o.lease, x => x.per).map(x => {
    const L = LESSORS[x.lessor], mo = x.size * x.per;
    return `<tr><td>${pfxOf(x.size)} · ${x.size.toLocaleString()}${dirty(x)}</td><td>${RIRS[x.rir].name}</td><td>${L.name}</td><td>$${x.per.toFixed(3)}/IP</td>
      <td>${money(mo)}/mo</td><td>${L.term} mo</td><td>${btn('ipLease', x.id, 'Lease', S.money >= mo)}</td></tr>`;
  }).join('');
  const none = '<tr><td colspan="7" class="muted">Sold out until the next listings.</td></tr>';
  return `<h2>IPv4 market</h2><p class="muted">IPv4 index ${(S.market.ip * 100).toFixed(0)}% · about $${(IP_PRICE[24] * S.market.ip).toFixed(2)}/IP for a /24 · new listings on day ${o.next}.
    Blocklisted ranges are cheaper but cost reputation while you use them, until a delisting request works.</p><div class="grid">
    <div class="card wide"><h3>Buy (transfer)</h3><p class="muted">Paid now, yours once the registry transfer is done (2-8 weeks). You need to be a member of the block's registry.
      </p><p class="muted">${Object.values(BROKERS).map(B => `<b>${B.name}:</b> <span>${B.desc}</span>`).join('<br>')}</p>
      <table class="tight"><tr><th>Block</th><th>Registry</th><th>Broker</th><th>Price</th><th>Total</th><th></th></tr>${buy || none}</table></div>
    <div class="card wide"><h3>Lease</h3><p class="muted">No registry membership needed, but announcing the block needs your own AS number. First month paid up front.
      </p><p class="muted">${Object.values(LESSORS).map(L => `<b>${L.name}:</b> <span>${L.desc}</span>`).join('<br>')}</p>
      <table class="tight"><tr><th>Block</th><th>Registry</th><th>Lessor</th><th>Price</th><th>Monthly</th><th>Minimum</th><th></th></tr>${lease || none}</table></div></div>`;
}
