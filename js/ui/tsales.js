// Transit tab (Tier 2 Carrier): sell IP transit at every PoP with one company policy, and top up transit where it runs short.
// Core numbers: js/core/transit.js. The map drawer's Sell tab still sets a custom cap and price for one PoP.
function tsalesView() {
  if (S.stage < 4) return `<h2>IP transit sales</h2><div class="grid">${locked('Selling IP transit', 4)}</div>`;
  if (!S.locs.length) return '<h2>IP transit sales</h2><p class="muted">Open a location first.</p>';
  const P = tsPolicy(), custom = S.locs.filter(l => l.ts).length;
  const rows = S.locs.map(l => {
    const c = tsCfg(l), sold = tsSold(l), capN = bwCap(l), used = bwUsed(l), k = bestTr(l);
    const cost = capN ? locCosts(l)['IP transit'] / capN / 1000 : 0;
    return `<tr><td>${city(l.city).name}</td><td>${used.toFixed(1)} / ${capN.toFixed(1)} Gbps ${bar(capN ? used / capN : 0)}</td>
      <td>${sold} / ${c.cap} Gbps</td><td>$${c.price.toFixed(2)} <span class="muted">(cost $${cost.toFixed(2)})</span></td>
      <td class="good">${money(tsRev(l))}/mo</td><td>${l.ts ? `Custom ${btn('tsAuto', l.id, 'Use policy')}` : 'Policy'}</td>
      <td>${k ? btn('trBest', l.id, `+${CARRIERS[k].gbps} Gbps · ${money(trMo(l, k))}/mo`) : ''}</td></tr>`;
  }).join('');
  const total = sum(S.locs, tsRev), soldAll = sum(S.locs, tsSold);
  return `<h2>IP transit sales</h2><div class="card">
    <p class="muted">ISPs and hosts buy transit at every PoP that sells it. The policy covers every PoP without custom settings (set those in the Map's Sell tab).
      Your cap at each PoP grows with its transit: buy more transit to sell more.</p>
    <table class="kv"><tr><td>Selling</td><td>${P.on ? '<b class="good">On at every PoP</b>' : '<b class="bad">Off</b>'}
      ${btn('tsOn', '', P.on ? 'Stop selling' : 'Sell at every PoP', true, P.on ? '' : 'primary')}</td></tr>
    <tr><td>Keep free for your servers</td><td>${P.keep}% of transit ${btn('tsKeep', '-5', '-', P.keep > 0)}${btn('tsKeep', '5', '+', P.keep < 90)}</td></tr>
    <tr><td>Price</td><td>${P.pct}% of each local market ${btn('tsPct', '-5', '-', P.pct > 50)}${btn('tsPct', '5', '+', P.pct < 200)}${btn('tsPct', 'market', 'Market')}</td></tr>
    <tr><td>Sold</td><td>${soldAll} Gbps · <b class="good">${money(total)}/mo</b></td></tr></table>
    ${custom ? `<p>${custom} PoP(s) use custom settings. ${btn('tsAllPolicy', '', 'Use the policy everywhere')}</p>` : ''}
    <table class="tight"><tr><th>PoP</th><th>Transit used</th><th>Sold / cap</th><th>$/Mbps</th><th>Revenue</th><th>Settings</th><th>Add transit</th></tr>${rows}</table>
    <p>${btn('trBestAll', '', 'Add transit at every PoP')}</p></div>`;
}

const setPolicy = ch => { S.tsell = { ...tsPolicy(), ...ch }; };
function addBestTr(l) {
  const k = bestTr(l);
  if (!k) return;
  l.tr[k] = (l.tr[k] || 0) + 1;
  log(`${city(l.city).name}: added ${CARRIERS[k].gbps} Gbps of ${CARRIERS[k].name}.`);
}
Object.assign(A, {
  tsOn() { setPolicy({ on: !tsPolicy().on }); },
  tsKeep(d) { setPolicy({ keep: clamp(tsPolicy().keep + +d, 0, 90) }); },
  tsPct(d) { setPolicy({ pct: d === 'market' ? 100 : clamp(tsPolicy().pct + +d, 50, 200) }); },
  tsAuto(id) { const l = loc(+id); if (l) delete l.ts; },
  tsAllPolicy() { for (const l of S.locs) delete l.ts; },
  trBest(id) { const l = loc(+id); if (l) addBestTr(l); },
  trBestAll() {
    const list = S.locs.filter(bestTr), mo = sum(list, l => trMo(l, bestTr(l)));
    ask('Add transit at every PoP?', `One unit of the cheapest carrier per Gbps at each of ${list.length} PoP(s): +${money(mo)}/mo in total.`, 'Add', () => list.forEach(addBestTr));
  },
});
