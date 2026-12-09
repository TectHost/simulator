// Tier 2 carrier (stage 4): sell IP transit from your locations. l.ts = { cap, price }: the most Gbps you sell there and your price in $/Mbps/month.
// S.tsales = [{ loc, name, gbps }] are the buyers (ISPs and small hosts). Each one reserves its Gbps of the location's transit (counted in bwUsed)
// and pays gbps x 1000 x price. Selling more than you can carry shows up as congestion like any other traffic.
const TS_SIZES = [1, 2, 5, 10, 20]; // Gbps a buyer commits to
const TS_BASE = .25; // $/Mbps/mo at transit index 1: a bit above what a 10 GigE port costs you, so the margin is your spare capacity
const tsMarket = l => Math.round(TS_BASE * Math.min(3, city(l.city).tr) * S.market.tr * 100) / 100;
const tsCfg = l => l.ts ?? { cap: 0, price: tsMarket(l) };
const tsSold = l => sum(S.tsales.filter(s => s.loc === l.id), s => s.gbps);
const tsRev = l => tsSold(l) * 1000 * tsCfg(l).price;

// daily: unhappy buyers leave (price over market), new ones sign while there is room under your cap and spare transit
function tsDaily() {
  const ratio = l => tsCfg(l).price / tsMarket(l);
  S.tsales = S.tsales.filter(s => {
    const l = loc(s.loc);
    if (Math.random() >= .01 * ratio(l) ** 3) return true;
    log(`<span class="bad">Transit cancelled:</span> ${s.name} left ${city(l.city).name}.`);
    return false;
  });
  for (const l of S.locs) {
    const room = Math.min(tsCfg(l).cap - tsSold(l), bwCap(l) - bwUsed(l)), sizes = TS_SIZES.filter(n => n <= room);
    if (!sizes.length || Math.random() > .25 * clamp(ratio(l) ** -2, .05, 2) * (1 + quality(l) / 10) * FAC[l.fac].sign) continue;
    const s = { loc: l.id, name: `${pick(N1)}${pick(N2)} Networks`, gbps: pick(sizes) };
    S.tsales.push(s);
    log(`<span class="good">Transit sold:</span> ${s.name} buys ${s.gbps} Gbps in ${city(l.city).name}.`);
  }
}
