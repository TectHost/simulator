// Customer segments and player counts (data: SEGMENTS in js/data/clients.js; card: js/ui/customers.js).
// hash-based, so no random numbers are used; customers from older saves have no segment and count as average.
const segOf = c => SEGMENTS.find(s => s.id === c.seg);
function segSign(c) {
  const h = h01(`sg${c.id}`);
  let acc = 0;
  c.seg = (SEGMENTS.find(s => (acc += s.w) > h) || SEGMENTS[0]).id;
  c.players = Math.max(1, Math.round(c.ram * segOf(c).ppg * (.7 + .6 * h01(`pl${c.id}`))));
}
const tixOf = c => segOf(c)?.tix ?? TICKETS.perCust;
const segChurn = c => segOf(c)?.churn ?? 1;
// bandwidth of one customer in Gbps: 1 Mbps per GB on average, more where players are dense
const bwOf = c => c.ram * GBPS_PER_GB * (c.players ? c.players / c.ram / MEAN_PPG : 1) * cdnK(loc(c.loc)); // cdnK: the website CDN, js/core/netsec.js
// modpack updates make Modded plans heavy for 60 days: customers ask for twice the RAM
const modHeavy = () => (S.release ?? 0) > 0 && day() < RELEASE_FIRST + RELEASE_EVERY * (S.release - 1) + 60;
const modRam = (cat, ram) => cat === 'mod' && modHeavy() ? ram * 2 : ram;
