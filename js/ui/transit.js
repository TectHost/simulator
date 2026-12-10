// Drawer tab "Sell" (Tier 2 Carrier): set how much transit to sell at a location and at what price.
function sellPane(l) {
  if (S.stage < 4) return `<h2>Sell IP transit</h2>${locked('Selling IP transit', 4)}`;
  const c = tsCfg(l), mk = tsMarket(l), sold = tsSold(l), cost = bwCap(l) ? locCosts(l)['IP transit'] / bwCap(l) : 0;
  const rows = S.tsales.filter(s => s.loc === l.id).map(s => `<tr><td>${s.name}</td><td>${s.gbps} Gbps</td><td>${money(s.gbps * 1000 * c.price)}/mo</td></tr>`).join('');
  return `<h2>Sell IP transit</h2><p class="muted">Carriers and ISPs buy transit from you at ${city(l.city).name}. Every Gbps you sell uses your own transit here, so keep room for your servers.
    Price over the market and buyers stay away or leave.</p>
    <p>${l.ts ? `Custom settings at this PoP. ${btn('tsAuto', l.id, 'Use the company policy')}` : `Follows the company policy on the Transit tab${tsPolicy().on ? '' : ', where selling is off'}. Changing a value here makes it custom.`}</p>
    <table class="kv"><tr><td>Sell up to</td><td>${c.cap} Gbps ${btn('tsCap', '-10', '-10', c.cap > 0)}${btn('tsCap', '-1', '-1', c.cap > 0)}${btn('tsCap', '1', '+1')}${btn('tsCap', '10', '+10')}</td></tr>
    <tr><td>Your price</td><td>$${c.price.toFixed(2)}/Mbps ${btn('tsPrice', '-.01', '-')}${btn('tsPrice', '.01', '+')}${btn('tsPrice', 'market', 'Market')}</td></tr>
    <tr><td>Market price</td><td>$${mk.toFixed(2)}/Mbps · you pay ~$${(cost / 1000).toFixed(2)}/Mbps</td></tr>
    <tr><td>Sold</td><td>${sold} Gbps · <b class="good">${money(tsRev(l))}/mo</b></td></tr>
    <tr><td>Free transit</td><td>${Math.max(0, bwCap(l) - bwUsed(l)).toFixed(1)} Gbps</td></tr></table>
    ${rows ? `<table class="tight"><tr><th>Buyer</th><th>Commit</th><th>Pays</th></tr>${rows}</table>` : '<p class="muted">No buyers here yet.</p>'}`;
}
Object.assign(A, {
  tsCap(d) { const l = locIn(S.sel), c = tsCfg(l); if (l) l.ts = { ...c, cap: clamp(c.cap + +d, 0, 10000) }; },
  tsPrice(d) { const l = locIn(S.sel), c = tsCfg(l); if (l) l.ts = { ...c, price: d === 'market' ? tsMarket(l) : Math.max(.01, Math.round((c.price + +d) * 100) / 100) }; },
});
