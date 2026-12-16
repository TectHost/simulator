// Tier 2 carrier (stage 4): sell IP transit from your PoPs. Data: js/data/transit.js.
// S.tsales = buyers: { id, loc, name, kind, gbps (commit), base and use (95th percentile / commit), price ($/Mbps, fixed for the term), months, until, hits }.
// Their 95th percentile counts in bwUsed, so you can sell more commits than you have transit (everyone does), but overselling
// too far congests the PoP, and congestion and outages are SLA breaches: credits, and after TS_CHRONIC in one term the buyer walks away.
// Selling settings { on, keep, pct }: the company policy S.tsell (Transit tab), or a PoP's own l.ts (Sell tab in the map drawer).
// keep: % of the PoP's transit never sold (headroom for your servers), pct: your price as a % of the local market.
// local market $/Mbps: the volume curve times the city's transit index, never below the local wholesale cost plus TS_FLOOR
const tsMarket = (l, gbps = 1) => Math.max(TS_BASE * gbps ** -TS_VOLUME * city(l.city).tr * S.market.tr, tsWholesale(l) * TS_FLOOR);
// cheapest carrier at the building, $/Mbps a month (bestTr: lowest $/Gbps on site)
const tsWholesale = l => { const k = bestTr(l); return k ? trMo(l, k) / CARRIERS[k].gbps / 1000 : 0; };
// what your transit at the PoP costs you per Gbps now (paid carriers), or the cheapest carrier there if you have none
const tsCostG = l => { const paid = sum(Object.entries(l.tr), ([k, n]) => CARRIERS[k].gbps * n); return paid ? locCosts(l)['IP transit'] / paid : tsWholesale(l) * 1000; };
// estimated monthly profit of one buyer: their bill minus the transit their traffic uses and their router port (edge routers and SLA credits not included)
const tsMargin = (l, gbps, price, use = TS_EST_USE) => gbps * 1000 * price - gbps * use * tsCostG(l) - (TS_PORT[gbps] ?? 120 * gbps / 10);
// max: the biggest commit (Gbps) that signs by itself; bigger buyers ask in the Inbox
const TS_POLICY = { on: false, keep: 30, pct: 100, max: 100 };
const tsPolicy = () => S.tsell ?? TS_POLICY;
// the company policy sells only where carriers' customers shop (TS_FAC 0.9+: carrier hotels, your own facility); a weaker building
// pays the same edge routers for a fraction of the buyers, so it sells only when turned on there (its own settings)
const tsHubBldg = l => TS_FAC[FAC[l.fac].type] >= .9;
const tsCfg = l => l.ts ?? (tsHubBldg(l) ? tsPolicy() : { ...tsPolicy(), on: false });
const tsOffer = (l, gbps) => tsMarket(l, gbps) * tsCfg(l).pct / 100;
const tsBuyers = l => S.tsales.filter(s => s.loc === l.id);
const tsSold = l => sum(tsBuyers(l), s => s.gbps);
const tsUse = l => sum(tsBuyers(l), s => s.gbps * s.use);
const tsBill = s => Math.max(1, s.use) * s.gbps * 1000 * s.price; // 95th percentile above the commit is billed too
const tsRev = l => sum(tsBuyers(l), s => tsBill(s) + tsIpBill(s)); // IP space bought with transit: js/core/ipdesk.js
// carrier costs at a PoP: edge routers once it sells (selling on, or any buyer left), and a port per buyer
// estimated monthly profit of selling at a PoP: sales minus carrier costs and the transit its buyers' traffic uses there
const tsProfit = l => tsRev(l) - tsCostMo(l) - tsUse(l) * tsCostG(l);
const tsCostMo = l => (tsCfg(l).on || tsBuyers(l).length ? TS_POP_MO : 0) + sum(tsBuyers(l), s => TS_PORT[s.gbps] ?? 120 * s.gbps / 10);
const tsBrand = () => .4 + .6 * Math.min(1, (day() - (S.tsFrom ?? day())) / TS_BRAND);
const tsRoom = l => bwCap(l) * (1 - tsCfg(l).keep / 100) - bwUsed(l); // traffic you may still sell here
const midUse = K => (K.use[0] + K.use[1]) / 2;
const TS_SIZES = [1, 2, 5, 10, 20, 40, 100];
// the carrier with the lowest $/Gbps on site, to top up transit in one click
const bestTr = l => cheapest(FAC[l.fac].carriers.filter(k => (CARRIERS[k].stage ?? 0) <= S.stage), k => trMo(l, k) / CARRIERS[k].gbps)[0];

// how much a PoP attracts buyers: market size (datacenters in the metro), building, upstream carriers, reputation and sales staff
const tsHub = l => clamp(facilitiesIn(l.city).length / 6, .3, 1.5);
const tsHomed = l => TS_HOMED[Math.min(3, paidCarriers(l))] * (l.tr.ix ? 1.2 : 1);
const tsDraw = l => tsHub(l) * TS_FAC[FAC[l.fac].type] * tsHomed(l) * clamp(S.rep / 70, .3, 1.4) * (1 + staffEff('sales') * .1);

function tsAdd(l, kind, name, gbps, price, months, use) {
  const s = { id: S.nid++, loc: l.id, name, kind, gbps, base: use, use, price, months, until: day() + months * 30, hits: 0 };
  S.tsales.push(s);
  return s;
}
const tsName = K => `${pick(N1)}${pick(N2)} ${pick(K.suffix)}`;
const tsLeave = (s, why) => { S.tsales = S.tsales.filter(x => x !== s); log(`<span class="bad">Transit cancelled:</span> ${s.name} left ${city(loc(s.loc).city).name} (${why}).`); };
const tsQuit = s => { tsLeave(s, `${s.hits} SLA breaches this term`); mail(s.name, 'Terminating our transit contract', `That's ${s.hits} SLA breaches in ${city(loc(s.loc).city).name} this term. Under the chronic outage clause we are ending our contract now.`, null, 'transit'); };

// an SLA breach at a PoP (outage, attack, congestion): every buyer there gets a credit; too many in one term and they leave
function tsBreach(l, why) {
  const list = tsBuyers(l);
  if (!list.length) return;
  const credit = sum(list, s => tsBill(s) * TS_CREDIT);
  S.ledger.cost += credit;
  log(`<span class="bad">${city(l.city).name}: transit SLA breach (${why}),</span> ${money(credit)} in credits to ${list.length} buyer(s).`);
  for (const s of list) if (++s.hits >= TS_CHRONIC) tsQuit(s);
}

// contract end: buyers whose traffic outgrew the commit move up a size; they renew at your current price if it is fair and you were reliable
function tsRenew(s) {
  const l = loc(s.loc), K = TS_KINDS[s.kind];
  const gbps = s.base > .9 ? TS_SIZES.find(g => g > s.gbps) ?? s.gbps : s.gbps, price = tsOffer(l, gbps);
  const stay = Math.min(.97, K.stay * clamp((price / tsMarket(l, gbps)) ** -K.price, 0, 1.15) * .7 ** s.hits);
  if (Math.random() >= stay) {
    tsLeave(s, s.hits ? 'did not renew after outages' : 'found a better price');
    return mail(s.name, 'Transit contract ended', `Our transit contract in ${city(l.city).name} has ended and we ${s.hits ? 'had too many outages to renew' : 'found a better price elsewhere'}. Thanks.`, null, 'transit');
  }
  const up = gbps > s.gbps ? ` and moved up from ${s.gbps} to ${gbps} Gbps: our traffic outgrew the old commit` : '';
  if (up) { s.base *= s.gbps / gbps; s.use *= s.gbps / gbps; }
  Object.assign(s, { gbps, price, until: day() + s.months * 30, hits: 0 });
  tsipRenew(s);
  mail(s.name, 'Transit contract renewed', `We renewed our transit in ${city(l.city).name} for ${s.months} months at $${price.toFixed(3)}/Mbps${up}.`, null, 'transit');
}

function tsNewBuyer(l, kind, gbps) {
  const K = TS_KINDS[kind];
  if (!tsCfg(l).on) return tsDealMail(l, kind, gbps, tsOffer(l, gbps));
  const s = tsAdd(l, kind, tsName(K), gbps, tsOffer(l, gbps), pick(K.months), K.use[0] + Math.random() * (K.use[1] - K.use[0])), ips = tsipGive(s, tsipWant(kind, false));
  log(`<span class="good">Transit sold:</span> ${s.name} buys ${gbps} Gbps in ${city(l.city).name} for ${s.months} months${ips}.`);
  mail(s.name, `New transit customer: ${gbps} Gbps in ${city(l.city).name}`, `We signed up for ${gbps} Gbps of IP transit in ${city(l.city).name} at $${s.price.toFixed(3)}/Mbps (${money(tsBill(s))}/mo) for ${s.months} months, billed at the 95th percentile${ips}${s.v4 || s.v6 ? ` (IP space ${money(tsIpBill(s))}/mo)` : ''}.\n\nLooking forward to working with you.`, null, 'transit');
}

function tsDaily() {
  for (const s of [...S.tsales]) {
    s.base = Math.min(1.5, s.base * (1 + TS_GROWTH));
    s.use = s.base * (.9 + Math.random() * .2);
    if (day() >= s.until) tsRenew(s);
  }
  if (S.stage < 4) return;
  S.tsFrom ??= day();
  for (const l of S.locs) if (tsBuyers(l).length && bwUsed(l) > bwCap(l) + cableSpare(l)) tsBreach(l, 'congestion');
  // one shared market: a buyer shows up for the whole company and picks a PoP by its interest and your price there
  const kind = pickWeighted(Object.entries(TS_KINDS).filter(([, k]) => k.small.length).map(([k, x]) => [k, x.w])), K = TS_KINDS[kind];
  const pull = S.locs.map(l => [l, tsDraw(l) * clamp((tsCfg(l).pct / 100) ** -K.price, .02, 3)]).filter(e => e[1] > 0);
  if (pull.length && Math.random() < TS_RATE * tsBrand() * Math.sqrt(sum(pull, e => e[1]))) {
    const l = pickWeighted(pull);
    // selling on: they sign at your list price if it fits under your headroom (else they go elsewhere); off: they ask in the Inbox
    const sizes = tsCfg(l).on ? K.small.filter(g => g * midUse(K) <= tsRoom(l) && g <= (tsCfg(l).max ?? 100)) : K.small;
    if (sizes.length) tsNewBuyer(l, kind, pick(sizes));
  }
  if (Math.random() < TS_DEAL * tsBrand() * Math.min(1, Math.max(0, ...S.locs.map(tsDraw)))) tsDealMail();
}

// transit requests in the Inbox, handled like hosting deals: big buyers (10-100 Gbps, below the market, more requirements) anywhere,
// small ones at a PoP where you don't sell by yourself (l, kind, gbps, price given)
function tsDealMail(l, kind, gbps, price) {
  if (!l) {
    const ls = S.locs.filter(l => tsDraw(l) > 0);
    if (!ls.length) return;
    l = pickWeighted(ls.map(l => [l, tsDraw(l)])); kind = pickWeighted(Object.entries(TS_KINDS).filter(([, k]) => k.big.length).map(([k, x]) => [k, x.w]));
    gbps = pick(TS_KINDS[kind].big); price = tsMarket(l, gbps) * (.85 + Math.random() * .15);
  }
  const K = TS_KINDS[kind], person = pick(PEOPLE), client = tsName(K), c = city(l.city);
  const d = { tr: true, kind, client, city: l.city, gbps, use: +midUse(K).toFixed(2), price: +price.toFixed(3),
    months: pick(K.months), homed: kind === 'cdn' || gbps >= 40 ? 3 : gbps >= 10 ? 2 : 1, deadline: day() + DEAL_DAYS, status: 'open', haggled: false };
  const w = tsipWant(kind, gbps >= 10); // IP space they want with it, at your IPv4 price (big buyers bid 85-100% of the market) and IPv6 fee
  if (w) Object.assign(d, { v4: w.v4, v4p: +(gbps >= 10 ? tsipMarket() * (.85 + Math.random() * .15) : tsipPolicy().v4).toFixed(2), v6: w.v6, v6p: tsipPolicy().v6 });
  mail(`${person} · ${client}`, `Transit request: ${gbps} Gbps in ${c.name}`,
    `Hi ${esc(S.name)} team,\n\nWe're ${client} (${K.name}). We need ${gbps} Gbps of IP transit in ${c.name}, billed at the 95th percentile.` +
    ` We expect to use about ${pct(d.use)} of it at first, growing with our traffic.\n- At least ${d.homed} upstream carriers at your PoP\n` +
    (d.v4 ? `- A /${PL(d.v4)} of IPv4 from your own space, at $${d.v4p.toFixed(2)} per IP a month\n- An IPv6 /${v6Len(d.v6)}${d.v6p ? ` at ${money(d.v6p)}/mo` : ''}\n` : '') + `\n` +
    `We can pay $${d.price.toFixed(3)}/Mbps (${money(gbps * 1000 * d.price)}/mo at our commit) on a ${d.months}-month contract. Please answer by day ${d.deadline}.\n\nThanks,\n${person}`, d, 'transit');
}
function tsDealCheck(d) {
  const l = locIn(d.city), c = city(d.city).name, need = d.gbps * d.use;
  if (!l) return { ok: false, rows: [[`A PoP in ${c}`, false]] };
  const spare = bwCap(l) - bwUsed(l), n = paidCarriers(l);
  const rows = [[`A PoP in ${c}`, true], [`${need.toFixed(1)} Gbps of spare transit for their traffic: you have ${spare.toFixed(1)}`, spare >= need],
    [`${d.homed} paid upstream carriers: you have ${n}`, n >= d.homed]];
  // the IP space they ask for is optional: what you can give is included, the rest they get elsewhere
  if (d.v4) rows.push([`Optional: a /${PL(d.v4)} of your own IPv4 announced here (needs BGP): ${Math.max(0, ownFree4(l))} free`, bgp(l) && ownFree4(l) >= d.v4, true],
    [`Optional: an IPv6 /${v6Len(d.v6)} from your registry space: ${v6Free().toLocaleString()} /48s free`, v6Free() >= d.v6, true]);
  return { loc: l, rows, ok: rows.every(r => r[1] || r[2]) };
}
function tsSign(d, quiet) {
  const l = locIn(d.city);
  const s = tsAdd(l, d.kind, d.client, d.gbps, d.price, d.months, d.use);
  if (d.v4 && bgp(l) && ownFree4(l) >= d.v4) Object.assign(s, { v4: d.v4, v4p: d.v4p });
  if (d.v6 && v6Free() >= d.v6) Object.assign(s, { v6: d.v6, v6p: d.v6p });
  d.status = 'won';
  log(`<span class="good">Transit contract signed:</span> ${d.client}, ${d.gbps} Gbps in ${city(l.city).name} for ${d.months} months.`);
  if (!quiet) toast(`Transit contract with <b>${d.client}</b> · ${money(d.gbps * 1000 * d.price)}/mo`, 'coin');
}

// saves from before contracts: a cap and a $/Mbps per PoP, buyers with no term. They keep their price on 12-month terms already running.
function tsMigrate() {
  const old = l => .25 * Math.min(3, city(l.city).tr) * S.market.tr;
  for (const s of S.tsales) if (!s.kind) {
    const l = loc(s.loc), price = l?.ts?.price ?? (l ? old(l) : .25);
    Object.assign(s, { id: S.nid++, kind: 'isp', base: .6, use: .6, price, months: 12, until: day() + 1 + Math.floor(Math.random() * 360), hits: 0 });
  }
  if (S.tsales.length) S.tsFrom ??= day() - TS_BRAND; // already an established carrier
  for (const l of S.locs) if (l.ts && !('keep' in l.ts)) l.ts = { on: l.ts.cap > 0, keep: 20, pct: clamp(Math.round(l.ts.price / old(l) * 20) * 5, 50, 200) };
}
