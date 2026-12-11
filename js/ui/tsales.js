// Transit tab (Tier 2 Carrier): one company policy for every PoP, how each PoP is doing, every buyer, and one-click transit top-ups.
// Core: js/core/transit.js. The map drawer's Sell tab (js/ui/transit.js) gives one PoP its own settings.
function tsalesView() {
  if (S.stage < 4) return `<h2>IP transit sales</h2><div class="grid">${locked('Selling IP transit', 4)}</div>`;
  if (!S.locs.length) return '<h2>IP transit sales</h2><p class="muted">Open a location first.</p>';
  const custom = S.locs.filter(l => l.ts).length, pops = paged('tspop', S.locs, 15);
  const rows = pops.items.map(l => {
    const c = tsCfg(l), capN = bwCap(l), used = bwUsed(l), k = bestTr(l), i = tsInterest(l);
    return `<tr><td>${city(l.city).name}</td><td>${tag(i.label, i.cls)} <span class="muted">${i.why}</span></td>
      <td>${used.toFixed(1)} / ${capN.toFixed(1)} Gbps ${bar(capN ? used / capN : 1)}</td>
      <td>${tsSold(l)} Gbps <span class="muted">(${capN ? (tsSold(l) / capN).toFixed(1) : '-'}x)</span></td><td class="good">${money(tsRev(l))}/mo</td><td>${tsProfitText(tsProfit(l))}</td>
      <td>${c.on ? 'On' : 'Off'} · ${l.ts ? `Custom ${btn('tsAuto', l.id, 'Use policy')}` : 'Policy'}</td>
      <td class="nowrap">${k ? btn('trBest', l.id, `+${CARRIERS[k].gbps} Gbps · ${money(trMo(l, k))}/mo`) : ''} ${btn('trPick', l.city, 'Carriers')}</td></tr>
      <tr><td></td><td colspan="7">${failText(l)}</td></tr>`;
  }).join('');
  const all = cheapest(S.tsales, s => s.until);
  return `<h2>IP transit sales</h2><div class="card">
    <p class="muted">New carriers win few buyers: ISPs trust you more after a year of selling. Buyers pick PoPs in big markets, in carrier hotels, with 3+ upstream carriers (an IX port helps) and a good reputation. Where you sell, small buyers
      sign at your list price; elsewhere they ask in the Inbox, and big 10-100 Gbps buyers always do. Contracts run 12-36 months, billed at the 95th percentile.</p>
    ${tsSettings(null, tsPolicy(), 'co:')}
    <p>Sold ${sum(S.locs, tsSold)} Gbps to ${S.tsales.length} buyer(s) · <b class="good">${money(sum(S.locs, tsRev))}/mo</b> ·
      carrier costs <b class="bad">${money(sum(S.locs, tsCostMo))}/mo</b> (edge routers ${money(TS_POP_MO)}/mo at each PoP that sells, a port per buyer) · profit ${tsProfitText(sum(S.locs, tsProfit))}</p>
    <p class="muted">The policy sells from carrier hotels and your own facilities. Budget colos and green campuses draw few transit buyers, so selling stays off there unless you turn it on in their Sell tab.</p>
    ${custom ? `<p>${custom} PoP(s) use custom settings. ${btn('tsAllPolicy', '', 'Use the policy everywhere')}</p>` : ''}
    <table class="tight"><tr><th>PoP</th><th>Buyer interest</th><th>Transit used</th><th>Committed</th><th>Revenue</th><th>Profit</th><th>Selling</th><th>Add transit</th></tr>${rows}</table>${pops.bar}
    <p>${btn('trBestAll', '', 'Add transit at every PoP')}</p></div>

    ${tsipCard()}
    <h2>Buyers</h2><div class="card">${tsBuyerRows('tsbuy', all)}</div>`;
}

function addBestTr(l) {
  const k = bestTr(l);
  if (!k) return;
  l.tr[k] = (l.tr[k] || 0) + 1;
  log(`${city(l.city).name}: added ${CARRIERS[k].gbps} Gbps of ${CARRIERS[k].name}.`);
}
Object.assign(A, {
  tsAllPolicy() { for (const l of S.locs) delete l.ts; },
  trBest(id) { const l = loc(+id); if (l) addBestTr(l); },
  // a PoP's carriers in a dialog that redraws after each + or - (A.tr works on the selected city, so the map selects it too)
  trPick(cid) {
    const l = locIn(cid);
    if (!l) return;
    S.sel = cid;
    modal({ title: `Carriers in ${city(cid).name}`, ok: 'Close', cancel: null, live: () => `<div class="wide-dlg">Network ${bwUsed(l).toFixed(2)} / ${bwCap(l).toFixed(1)} Gbps ${bar(bwUsed(l) / bwCap(l))}
      ${failText(l)}${carrierTable(l)}<p class="muted">Spread your transit over several carriers: when one fails, the others must carry its traffic.</p></div>` });
  },
  trBestAll() {
    const list = S.locs.filter(bestTr), mo = sum(list, l => trMo(l, bestTr(l)));
    ask('Add transit at every PoP?', `One unit of the cheapest carrier per Gbps at each of ${list.length} PoP(s): +${money(mo)}/mo in total.`, 'Add', () => list.forEach(addBestTr));
  },
});
