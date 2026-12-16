// Bandwidth: fair-use billing for your customers, 95th percentile / commit / term billing on your own transit, peering, traffic mix, anycast.
// Data: js/data/traffic.js. State: S.fair { cap, fee } (off when missing), S.any, and per location l.pw (daily traffic samples), l.cm (commit %), l.tm / l.te (term months / end day).
// ---- customers: fair use ----
const bwGb = c => c.bw ??= +(c.ram * BW_GB * (h01(`bwh${c.id}`) < BW_HEAVY ? BW_HEAVYX : .5 + h01(`bwx${c.id}`))).toFixed(1); // GB a month, fixed per customer
const bwOver = c => S.fair ? Math.max(0, bwGb(c) - S.fair.cap * c.ram) : 0;
const overageRev = () => S.fair ? sum(S.customers, c => bwOver(c) * S.fair.fee) : 0;
const ovChurn = c => bwOver(c) > 0 ? OVER_CHURN : 1;
// ---- your transit: 95th percentile, commit, term ----
const trPaid = l => sum(Object.entries(l.tr), ([k, n]) => trMo(l, k) * n); // $/mo of paid ports
const trPaidG = l => sum(Object.entries(l.tr), ([k, n]) => CARRIERS[k].gbps * n);
const pctile = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.ceil(p * s.length) - 1] : 0; };
const p95 = l => l.pw?.length ? pctile(l.pw, .95) : bwUsed(l);
const peakBw = l => l.pw?.length ? Math.max(...l.pw) : bwUsed(l);
// peering: ASN + IX port + enough peers; peers come from the market size and the building
const peers = l => Math.round(PEERS_PER_HUB * tsHub(l) * TS_FAC[FAC[l.fac].type]);
const peerShare = l => !(l.tr.ix > 0 && asnReady()) || peers(l) < PEERS_MIN ? 0 : clamp(PEER_SHARE[0] + .04 * (peers(l) - PEERS_MIN), PEER_SHARE[0], PEER_SHARE[1]);
const billable = l => Math.max(0, p95(l) * (1 - peerShare(l)) - CARRIERS.house.gbps); // Gbps of paid transit the 95th percentile uses
const commitOf = l => l.cm ?? 100;
const burstG = l => commitOf(l) >= 100 ? 0 : Math.max(0, Math.min(billable(l), trPaidG(l)) - trPaidG(l) * commitOf(l) / 100);
const burstFee = l => trPaidG(l) ? burstG(l) * trPaid(l) / trPaidG(l) * BURST_X : 0;
const commitBill = l => commitOf(l) >= 100 ? trPaid(l) : trPaid(l) * commitOf(l) / 100 * COMMIT_X;
const termOn = l => (l.tm || 0) > 0 && day() < l.te;
const termDisc = l => commitBill(l) * (TERMS[l.tm || 0] ?? 0);
const discounts = l => trPaid(l) - commitBill(l) + termDisc(l); // $/mo saved against paying every port in full
const anyOn = () => !!S.any && S.locs.filter(bgp).length >= ANY_MIN;
const anyShare = (l, g) => { const n = S.locs.filter(bgp).length; return anyOn() && bgp(l) ? (log(`${city(l.city).name}: the attack is spread over ${n} anycast sites.`), g / n) : g; };
const trafficCosts = () => ({ 'Burst fees': sum(S.locs, burstFee), 'Transit discounts': -sum(S.locs, discounts), Anycast: anyOn() ? ANY_MO * S.locs.filter(bgp).length : 0, 'BGP routers': routerMo() });
// today's traffic joins the 30-day window; an attack's leftovers show up as a spike (a single day stays above the 95th percentile and costs nothing)
function bwSpike(l, g) {
  const w = l.pw ??= [], v = bwUsed(l) + Math.max(0, g - ddosCap(l));
  if (w.length) w[w.length - 1] = Math.max(w.at(-1), +v.toFixed(4)); else w.push(+v.toFixed(4));
  return g;
}
function trafficDaily() {
  for (const l of S.locs) {
    const w = l.pw ??= [];
    w.push(+(bwUsed(l) * (.8 + Math.random() * .4)).toFixed(4));
    while (w.length > P95_DAYS) w.shift();
    if (l.tm && day() >= l.te) { l.te = day() + l.tm * 30; log(`${city(l.city).name}: transit term renewed for ${l.tm} months.`); }
  }
}
// where a location's traffic comes from, Gbps
function trafficMix(l) {
  const cust = sum(custAt(l), bwOf), rows = TRAFFIC_MIX.filter(([n]) => n !== 'Backups' || S.backups > 0), tot = sum(rows, r => r[1]);
  return [...rows.map(([n, f]) => [n, cust * f / tot]), ['Contracts', sum(S.contracts.filter(k => k.loc === l.id), k => k.gbps)], ['Sold transit', tsUse(l)]].filter(r => r[1] > 0);
}
// leaving a term early: EXIT_FEE of the discounted bill left (a whole term, or one port)
const termLeft = l => Math.max(0, l.te - day()) / 30;
function termExit(l, frac) {
  if (!termOn(l)) return true;
  const fee = EXIT_FEE * termLeft(l) * (commitBill(l) - termDisc(l)) * frac;
  if (S.money < fee) return false;
  S.money -= fee; log(`${city(l.city).name}: ${money(fee)} early-exit fee on the transit term.`);
  return true;
}
Object.assign(A, {
  fair(arg) {
    const [k, d] = arg.split(':');
    if (k === 'on') S.fair = S.fair ? null : { cap: 75, fee: .01 };
    else if (S.fair) { const l = k === 'cap' ? FAIR_CAPS : FAIR_FEES, i = clamp(l.indexOf(S.fair[k]) + +d, 0, l.length - 1); S.fair[k] = l[i]; }
  },
  commit(d) { const l = locIn(S.sel); if (l) l.cm = clamp(commitOf(l) + +d, 40, 100); },
  tterm(m) {
    const l = locIn(S.sel); m = +m;
    if (!l || !(m in TERMS) || m === (l.tm || 0) || (m && !trPaid(l))) return;
    if (m < (l.tm || 0) && !termExit(l, 1)) return;
    Object.assign(l, { tm: m, te: day() + m * 30 });
    log(`${city(l.city).name}: transit ${m ? `term of ${m} months, ${pct(TERMS[m])} off` : 'back to month to month'}.`);
  },
  anycast() { S.any = !S.any; },
});
