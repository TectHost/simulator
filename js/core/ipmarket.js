// Getting and selling IP space: provider blocks, registries (RIRs, ASN, waiting lists), the transfer market and lease marketplaces.
// Pools and the daily run: js/core/ips.js. Page: js/ui/ips.js and js/ui/ipmarket.js.
const ipAtLoc = () => loc(S.ipAt) ?? loc(S.at) ?? S.locs[0];
const member = k => !!S.rir[k];
const rnd = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));

// provider-assigned offers at a location, one per provider: the datacenter, then every carrier you pay for transit there (tier 1 and 2)
function paOffers(l) {
  const pu = ipUsed(l), pc = ipCap(l), justified = !pc || pu / pc >= IP_JUSTIFY;
  const held = p => sum(blocksAt(l).filter(b => b.src === 'pa' && b.prov === p), b => b.size);
  const list = [{ prov: 'house', name: `${FAC[l.fac].name} (datacenter)`, per: PA_HOUSE.mo, sizes: PA_HOUSE.sizes, max: PA_HOUSE.max }];
  for (const k of Object.keys(l.tr)) if (l.tr[k] > 0 && PA_CARRIER[CARRIERS[k].tier]) list.push({ prov: k, name: CARRIERS[k].name, per: PA_CARRIER[CARRIERS[k].tier], sizes: PA_SIZES, max: PA_MAX });
  return cheapest(list, o => o.per).map(o => ({ ...o, per: o.per * S.market.ip, held: held(o.prov), justified }));
}
const paOk = (o, size) => o.justified && o.held + size <= o.max;

// broker listings and lease offers, refreshed every IP_REFRESH days
function ipOffersTick(force) {
  if (!ipOn() || S.ipOffers && day() < S.ipOffers.next && !force) return;
  const rir = () => pickWeighted(Object.entries(RIR_W)), jig = () => .94 + Math.random() * .12;
  const big = S.stage >= 3 ? [256, 512, 1024, 2048, 4096, 16384, 65536] : [256, 256, 512, 1024, 4096];
  const buy = Array.from({ length: IP_LISTINGS }, () => {
    const k = pick(Object.keys(BROKERS)), size = pick(big), dirty = Math.random() < BROKERS[k].dirty;
    return { id: S.nid++, broker: k, rir: rir(), size, dirty, price: +(IP_PRICE[PL(size)] * S.market.ip * jig() * (dirty ? IP_DIRTY.buy : 1)).toFixed(2) };
  });
  const lease = Array.from({ length: IP_LISTINGS }, () => {
    const k = pick(Object.keys(LESSORS)), size = pick([256, 256, 512, 1024]), dirty = Math.random() < LESSORS[k].dirty;
    const per = IP_LEASE * S.market.ip * LESSORS[k].mult * (size >= 1024 ? .9 : size >= 512 ? .95 : 1) * jig() * (dirty ? IP_DIRTY.lease : 1);
    return { id: S.nid++, lessor: k, rir: rir(), size, dirty, per: +per.toFixed(3) };
  });
  S.ipOffers = { next: day() + IP_REFRESH, buy, lease };
}
const buyCost = o => o.size * o.price * (1 + BROKERS[o.broker].fee) + RIRS[o.rir].fee;
const sellValue = b => b.size * IP_PRICE[PL(b.size)] * S.market.ip * (b.dirty ? IP_DIRTY.buy : 1) * (1 - IP_SELL_FEE);
const leaseOutMo = b => b.size * IP_LEASE * S.market.ip * IP_LEASE_OUT.keep * (b.dirty ? IP_DIRTY.lease : 1);
// why a block can't be sold yet, or ''
const sellWhy = b => b.src !== 'own' ? 'not yours' : !ipLive(b) ? 'transfer pending' : day() < (b.hold ?? 0) ? `registry hold until day ${b.hold}` : b.loc != null ? 'announced: withdraw it first' : b.out ? 'leased out' : '';
// a block can leave its location only if what is left still covers what is used there
const canPull = b => { const l = loc(b.loc); return !l || !ipRouted(b, l) || ipFree(l) >= IP_USABLE(b.size); };
// ARIN's waiting list is open while you hold a /20 or less there; the others give a newcomer one block, once
const waitOk = k => member(k) && !S.rir[k].wait && (k === 'arin' ? ipHeld('arin') <= 4096 : !S.rir[k].got);
const findBlock = id => S.ipb.find(b => b.id === +id);

Object.assign(A, {
  ipAt(id) { S.ipAt = +id; },
  ipPa(arg) { // "provider,size" at the selected location
    const [p, n] = arg.split(','), size = +n, l = ipAtLoc(), o = l && paOffers(l).find(o => o.prov === p);
    if (!ipOn() || !o || !o.sizes.includes(size) || !paOk(o, size)) return;
    const b = addBlock({ src: 'pa', prov: p, fac: p === 'house' ? l.fac : undefined, loc: l.id, rir: regRir(city(l.city).reg), size, mo: +(size * o.per).toFixed(2) });
    log(`${city(l.city).name}: ${o.name} assigned ${b.pfx} (${IP_USABLE(size)} usable IPv4) for ${money(b.mo)}/mo.`);
    sfx('buy');
  },
  ipRelease(id) { // give back a PA block, or end a lease after its minimum term
    const b = findBlock(id);
    if (!b || b.src === 'own' || !canPull(b) || b.src === 'lease' && day() < b.until) return;
    S.ipb = S.ipb.filter(x => x !== b);
    log(`Returned ${b.pfx}${b.src === 'lease' ? ` to ${LESSORS[b.prov].name}` : ''}.`);
  },
  ipBuy(id) {
    const o = S.ipOffers?.buy.find(x => x.id === +id), cost = o && buyCost(o);
    if (!ipOn() || !o || !member(o.rir) || S.money < cost) return;
    S.money -= cost; pop(-cost);
    const ready = day() + Math.max(5, rnd(RIRS[o.rir].days) + BROKERS[o.broker].days);
    const b = addBlock({ src: 'own', prov: o.broker, rir: o.rir, size: o.size, dirty: o.dirty, up: cost, ready, hold: ready + RIRS[o.rir].hold[1] });
    S.ipOffers.buy = S.ipOffers.buy.filter(x => x !== o);
    log(`Bought ${b.pfx} through ${BROKERS[o.broker].name} for ${money(cost)}: the ${RIRS[o.rir].name} transfer lands on day ${ready}.`);
    sfx('buy');
  },
  ipLease(id) {
    const o = S.ipOffers?.lease.find(x => x.id === +id), mo = o && +(o.size * o.per).toFixed(2);
    if (!ipOn() || !o || S.money < mo) return;
    S.money -= mo; pop(-mo); // first month up front, as a deposit
    const b = addBlock({ src: 'lease', prov: o.lessor, rir: o.rir, size: o.size, dirty: o.dirty, mo, until: day() + LESSORS[o.lessor].term * 30 });
    S.ipOffers.lease = S.ipOffers.lease.filter(x => x !== o);
    log(`Leased ${b.pfx} from ${LESSORS[o.lessor].name} for ${money(mo)}/mo.`);
    sfx('buy');
  },
  ipMove(id) {
    const b = findBlock(id);
    if (!b || b.src === 'pa' || b.out) return;
    if (!canPull(b)) return notice('Block in use', `${b.pfx} carries IPs in use at ${city(loc(b.loc).city).name}. Free them first, or announce another block there.`);
    modal({ title: `Announce ${b.pfx}`, ok: 'Save', fields: [{ name: 'to', label: 'Location', value: String(b.loc ?? ''),
      options: [['', 'Not announced'], ...S.locs.map(l => [String(l.id), `${city(l.city).name}${bgp(l) ? '' : ' (no BGP yet)'}`])] }],
      onOk({ to }) { b.loc = to ? +to : null; log(`${b.pfx} ${to ? `announced at ${city(loc(+to).city).name}` : 'withdrawn'}.`); } });
  },
  ipSell(id) {
    const b = findBlock(id);
    if (!b || sellWhy(b)) return;
    const v = sellValue(b);
    ask(`Sell ${b.pfx}?`, `A broker sells its ${b.size.toLocaleString()} addresses for about ${money(v)} after a ${Math.round(IP_SELL_FEE * 100)}% commission.`, 'Sell', () => {
      S.ipb = S.ipb.filter(x => x !== b); S.money += v; pop(v); sfx('sell');
      log(`<span class="good">Sold ${b.pfx} for ${money(v)}.</span>`);
    });
  },
  ipLeaseOut(id) {
    const b = findBlock(id);
    if (!b || b.src !== 'own' || !ipLive(b) || b.loc != null && !b.out) return;
    if (b.out) { delete b.out; log(`${b.pfx}: lease to a tenant ended.`); return; }
    b.out = { mo: +leaseOutMo(b).toFixed(2) };
    log(`${b.pfx} leased out for ${money(b.out.mo)}/mo.`);
  },
  ipSplit(id) { // own blocks of /23 or bigger split into two halves, to announce at two places
    const b = findBlock(id);
    if (!b || b.src !== 'own' || b.size < 512 || b.out || !ipLive(b)) return;
    const half = b.size / 2, [ip, len] = b.pfx.split('/'), o = ip.split('.').map(Number);
    o[2] += half / 256;
    b.size = half; b.pfx = `${ip}/${+len + 1}`; b.up = (b.up || 0) / 2;
    S.ipb.push({ ...b, id: S.nid++, pfx: `${o.join('.')}/${+len + 1}`, loc: null });
  },
  ipDelist(id) {
    const b = findBlock(id);
    if (!b?.dirty || b.delist || S.money < IP_DIRTY.delist) return;
    S.money -= IP_DIRTY.delist; b.delist = day() + rnd(IP_DIRTY.days);
    log(`${b.pfx}: delisting requested, answer by day ${b.delist}.`);
  },
  rirJoin(k) {
    const R = RIRS[k];
    if (!ipOn() || !R || member(k) || S.money < R.join) return;
    S.money -= R.join; if (R.join) pop(-R.join);
    S.rir[k] = { since: day(), v6: v6Pfx(k, 32) };
    log(`Joined ${R.name} as a LIR, with the IPv6 block ${S.rir[k].v6}.`);
    sfx('buy');
  },
  rirLeave(k) {
    if (!member(k) || ipHeld(k) || S.asn?.rir === k || S.locs.some(l => l.v6?.src === 'own' && l.v6.prov === k)) return;
    delete S.rir[k]; log(`Left ${RIRS[k].name}.`);
  },
  asn(k) {
    if (!member(k) || S.asn) return;
    S.asn = { rir: k, n: 200000 + Math.floor(Math.random() * 199999), ready: day() + rnd(ASN_DAYS) };
    log(`Requested an AS number from ${RIRS[k].name}: AS${S.asn.n}, ready on day ${S.asn.ready}.`);
  },
  ipWait(k) {
    if (!waitOk(k)) return;
    S.rir[k].wait = day() + rnd(RIRS[k].wait);
    log(`Joined the ${RIRS[k].name} IPv4 waiting list for a /${PL(RIRS[k].waitSize)}: expected around day ${S.rir[k].wait}.`);
  },
  v6(arg) { // "house", "carrier,key" or "own,rir" at the selected location
    const [src, p] = arg.split(','), l = ipAtLoc();
    if (!ipOn() || !l) return;
    const v = { src, prov: p, fac: src === 'house' ? l.fac : undefined };
    const old = l.v6; l.v6 = v;
    if (!v6Ok(l)) { l.v6 = old; return; }
    log(`${city(l.city).name}: IPv6 from ${src === 'house' ? FAC[l.fac].name : src === 'carrier' ? CARRIERS[p].name : `your ${RIRS[p].name} block`}.`);
  },
  ipAddon(arg) {
    const a = S.ipAddon;
    if (arg === 'on') a.on = !a.on;
    else a.price = arg === 'market' ? +addonMarket().toFixed(2) : clamp(+(a.price + +arg).toFixed(2), .5, 15);
  },
});
