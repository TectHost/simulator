// Map drawer, Transit tab: your own 95th percentile, commit and term, peering, traffic mix and ping. Protect tab: anycast. Sales > Billing: fair use.
const pingCls = ms => ms < 50 ? 'good' : ms > 150 ? 'bad' : '';
const trafficPane = l => {
  const g = trPaidG(l), cm = commitOf(l), mix = trafficMix(l), tot = sum(mix, r => r[1]) || 1, ps = peerShare(l), t = l.tm || 0;
  const pings = Object.keys(REGIONS).map(r => { const ms = latMs(r, city(l.city)); return `<tr><td>${REGIONS[r][0]}</td><td class="${pingCls(ms)}">${Math.round(ms)} ms</td><td>${pct(reachMs(ms))} of players sign up</td></tr>`; }).join('');
  return `<h2>Billing and traffic</h2><div class="card"><table class="kv">
    <tr><td>Average now</td><td>${bwUsed(l).toFixed(2)} Gbps</td></tr>
    <tr><td>${term('95th percentile', '95th percentile (30 days)')}</td><td><b>${p95(l).toFixed(2)} Gbps</b> <span class="muted">what carriers bill</span></td></tr>
    <tr><td>Peak day</td><td class="${peakBw(l) > p95(l) * 1.2 ? 'bad' : ''}">${peakBw(l).toFixed(2)} Gbps <span class="muted">a short DDoS lifts the peak, not the 95th percentile</span></td></tr>
    <tr><td>Commit</td><td>${cm}% of ${g} Gbps ${btn('commit', -20, '-', cm > 40 && g > 0)}${btn('commit', 20, '+', cm < 100)}
      <span class="muted">${cm >= 100 ? 'flat ports, no burst fees' : `${money(commitBill(l))}/mo for the commit, burst ${burstG(l).toFixed(2)} Gbps at ${BURST_X}x = ${money(burstFee(l))}/mo`}</span></td></tr>
    <tr><td>Term</td><td>${Object.keys(TERMS).map(m => btn('tterm', m, m === '0' ? 'Monthly' : `${m} mo · ${pct(TERMS[m])} off`, true, +m === t ? 'on' : '')).join(' ')}
      <br><span class="muted">${termOn(l) ? `Ends day ${l.te}. Leaving early or dropping a port costs ${pct(EXIT_FEE)} of the discounted months left.` : 'Longer terms are cheaper, and lock the ports in.'}</span></td></tr>
    <tr><td>Saving vs flat ports</td><td class="good">${money(discounts(l))}/mo</td></tr>
    ${FAC[l.fac].type === 'hotel' ? `<tr><td>Peering share</td><td>${l.tr.ix > 0 && asnReady() ? `<b>${pct(ps)}</b> of traffic · ${peers(l)} peers${peers(l) < PEERS_MIN ? ` (needs ${PEERS_MIN})` : ''}` : '<span class="muted">needs your ASN and an IX port here</span>'}</td></tr>` : ''}
    </table></div>
    <div class="card"><h3>Traffic by type</h3><table class="kv">${mix.map(([n, v]) => `<tr><td>${n}</td><td>${v.toFixed(3)} Gbps · ${pct(v / tot)}</td></tr>`).join('') || '<tr><td colspan="2" class="muted">No traffic yet.</td></tr>'}</table>
    <p class="muted">Minecraft packets are small: most of your transit is map and mod downloads, the panel and backups.</p></div>
    <div class="card"><h3>Latency to players</h3><table class="kv">${pings}</table><p class="muted">About 1 ms per 100 km of fibre plus 10 ms. Under ${FREE_MS} ms everyone signs up; farther away fewer do.</p></div>`;
};
const anycastCard = () => {
  const n = S.locs.filter(bgp).length;
  return `<div class="card"><h3>Anycast</h3>With ${ANY_MIN}+ locations announcing your own prefixes (BGP), every attack on one of them is spread over all of them. ${money(ANY_MO)}/mo per site.<br>
    BGP sites: <b>${n}</b>${n < ANY_MIN ? ` <span class="muted">(need ${ANY_MIN})</span>` : ''} · ${anyOn() ? `<b class="good">Active</b>: attacks shrink to 1/${n}` : 'Off'}<br>
    ${btn('anycast', '', S.any ? 'Turn off' : 'Turn on', n >= ANY_MIN || !!S.any, S.any ? 'on' : '')}</div>`;
};
function fairCard() {
  const f = S.fair, over = f ? S.customers.filter(c => bwOver(c) > 0).length : 0;
  return `<div class="card"><h3>Bandwidth fair use</h3>Plans include a monthly traffic allowance per GB of RAM; heavy servers use 4x the average. Past the cap you bill overage, and those customers leave ${pct(OVER_CHURN - 1)} faster.<br>
    ${f ? `Cap ${btn('fair', 'cap:-1', '-', f.cap > FAIR_CAPS[0])} <b>${f.cap} GB per GB RAM</b> ${btn('fair', 'cap:1', '+', f.cap < FAIR_CAPS.at(-1))}
    Overage ${btn('fair', 'fee:-1', '-', f.fee > FAIR_FEES[0])} <b>$${f.fee}/GB</b> ${btn('fair', 'fee:1', '+', f.fee < FAIR_FEES.at(-1))}<br>
    ${over} customers over the cap · <b class="good">${money(overageRev())}/mo</b> ` : ''}${btn('fair', 'on', f ? 'Turn off' : 'Turn on', true, f ? 'on' : '')}</div>`;
}
