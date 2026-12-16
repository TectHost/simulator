// IP addresses per location (Colocation and later). Data: js/data/ips.js. Registries, market and buttons: js/core/ipmarket.js.
// S.ipb = blocks: { id, v: 4, size (addresses), pfx, src: 'pa' | 'lease' | 'own', prov (PA: 'house' or a carrier key; lease: a lessor key; own: broker key or 'wait'),
//   rir, loc (location it is announced at, null if not), fac (house PA: the building), mo ($/mo), up (paid once), ready (day the transfer lands),
//   hold (day it may be sold on), dirty (on spam blocklists), delist (day a delisting request ends), out ({ mo }: leased out to someone else), until (lease minimum) }
// Use is counted, not assigned: own servers take 1 IPv4 each, customers with a dedicated IP (c.ip, paying c.ipp) 1, contracts k.ips.
// Rented and reseller servers come with their provider's IPs and use none of yours.
const ipOn = () => S.stage >= IP_STAGE;
const PL = n => 32 - Math.round(Math.log2(n)); // block size -> prefix length (256 -> 24)
const ipLive = b => !b.ready || day() >= b.ready;
// announcing your own or leased space needs your own ASN and a paid carrier to speak BGP with; PA space is announced by its provider
const asnReady = () => !!S.asn && day() >= S.asn.ready;
const bgp = l => asnReady() && paidCarriers(l) > 0;
const ipRouted = (b, l) => ipLive(b) && !b.out && (b.src === 'pa' || bgp(l));
const blocksAt = l => S.ipb.filter(b => b.v === 4 && b.loc === l.id);
const ipIncl = l => l.racks > 0 && !isOwn(l) ? IP_USABLE(IP_INCLUDED) : 0;
const ipCap = l => ipIncl(l) + sum(blocksAt(l).filter(b => ipRouted(b, l)), b => IP_USABLE(b.size));
function ipUsedBy() {
  const m = new Map(), add = (id, n) => m.set(id, (m.get(id) || 0) + n);
  for (const s of S.servers) if (s.kind === 'own') add(s.loc, 1);
  for (const c of S.customers) if (c.ip) add(c.loc, 1);
  for (const k of S.contracts) if (k.ips) add(k.loc, k.ips);
  for (const s of S.tsales) if (s.v4) add(s.loc, s.v4); // IPv4 given to transit buyers (js/core/ipdesk.js)
  return m;
}
const ipUsed = l => ipUsedBy().get(l.id) || 0;
const ipFree = l => ipCap(l) - ipUsed(l);
const ipFreeBy = () => { const u = ipUsedBy(); return new Map(S.locs.map(l => [l.id, ipCap(l) - (u.get(l.id) || 0)])); };
const regRir = reg => Object.keys(RIRS).find(k => RIRS[k].regs.includes(reg));

// ---- sign-ups: own hardware needs the location's IPv4. Short of IPs: no new customers there; Networks plans need one free ----
const ipRoom = (s, cat, f) => s.kind !== 'own' || !ipOn() || (f.get(s.loc) ?? 0) >= (IP_NEED[cat] ? 1 : 0);
const addonMarket = () => ADDON_REF * S.market.ip;
const addonTake = cat => (ADDON_TAKE[cat] ?? 0) * clamp((addonMarket() / S.ipAddon.price) ** 2, .1, 2);
function ipTake(s, cat, f) {
  if (s.kind !== 'own' || !ipOn()) return {};
  if (IP_NEED[cat]) return { ip: 1, ipp: 0 };
  if (!S.ipAddon.on || (f.get(s.loc) ?? 0) < 1 || Math.random() >= addonTake(cat)) return {};
  return { ip: 1, ipp: S.ipAddon.price };
}

// ---- money ----
const ipBill = c => c.ip ? c.ipp || 0 : 0;
const kIps = k => (k.ips || 0) * (k.ipp || 0);
const ipRevAt = l => sum(custAt(l), ipBill) + sum(S.contracts.filter(k => k.loc === l.id), kIps);
const ipLeaseRev = () => sum(S.ipb, b => b.out?.mo || 0);
const ipRev = () => sum(S.customers, ipBill) + sum(S.contracts, kIps) + ipLeaseRev();
const ipMoAt = l => sum(S.ipb.filter(b => b.loc === l.id), b => b.mo || 0);
const ipHeld = k => sum(S.ipb.filter(b => b.src === 'own' && b.rir === k), b => b.size);
const rirYr = k => k === 'arin' ? ARIN_FEE.find(([n]) => ipHeld('arin') <= n)[1] : RIRS[k].yr;
// registry fees, and leases not announced anywhere (no location carries them)
const rirMo = () => sum(Object.keys(S.rir), k => rirYr(k) / 12) + sum(S.ipb.filter(b => !loc(b.loc)), b => b.mo || 0);

// ---- IPv6: counted in /64s, one per server and per customer ----
const v6Ok = l => !!l.v6 && (l.v6.src === 'house' ? l.v6.fac === l.fac : l.v6.src === 'carrier' ? l.tr[l.v6.prov] > 0 : bgp(l) && !!S.rir[l.v6.prov]);
const v6Cap = l => v6Ok(l) ? V6[l.v6.src] : 0;
// customers whose server has IPv6: up to what the location's block holds after the servers' own /64s
function v6Share() {
  if (!S.customers.length) return 0;
  const n = new Map();
  for (const c of S.customers) n.set(c.loc, (n.get(c.loc) || 0) + 1);
  return sum(S.locs, l => clamp(v6Cap(l) - srvAt(l).length, 0, n.get(l.id) || 0)) / S.customers.length;
}
// players notice IPv6 a little; blocklisted ranges in use hurt more (game servers unreachable from some networks, mail bounced)
const dirtyUsed = () => S.ipb.filter(b => b.dirty && loc(b.loc) && ipRouted(b, loc(b.loc))).length;
const ipRep = () => (ipOn() ? V6.rep * v6Share() * v6Adopt() - Math.min(IP_DIRTY.repMax, IP_DIRTY.rep * dirtyUsed()) : 0) - abuseHit(); // js/core/netsec.js

// ---- prefixes (made up, in each registry's usual ranges) ----
function ipPfx(rir, size) {
  const R = RIRS[rir], a = pick(R.first), b = 1 + Math.floor(Math.random() * 254), r = n => Math.floor(Math.random() * n);
  if (size >= 65536) return `${a}.${b}.0.0/${PL(size)}`;
  if (size >= 256) { const n = size / 256; return `${a}.${b}.${r(256 / n) * n}.0/${PL(size)}`; }
  return `${a}.${b}.${r(256)}.${r(256 / size) * size}/${PL(size)}`;
}
const v6Pfx = (rir, len) => `${RIRS[rir].v6}${Math.floor(Math.random() * 0xfff).toString(16)}::/${len}`;
function addBlock(b) { b = { id: S.nid++, v: 4, loc: null, ...b }; b.pfx ??= ipPfx(b.rir, b.size); S.ipb.push(b); return b; }

// ---- daily ----
function ipDaily() {
  if (!ipOn()) return;
  for (const b of S.ipb) if (b.ready && day() >= b.ready) {
    delete b.ready;
    log(`<span class="good">IP transfer done:</span> ${b.pfx} is registered to you at ${RIRS[b.rir].name}.`);
    toast(`<b>${b.pfx}</b> is yours: announce it at a location on the IP page`, 'good');
  }
  // the provider takes PA space back when you leave its building or stop paying that carrier; closed locations drop their announcements
  S.ipb = S.ipb.filter(b => {
    const l = loc(b.loc);
    if (b.src !== 'pa') { if (b.loc != null && !l) b.loc = null; return true; }
    if (l && (b.prov === 'house' ? b.fac === l.fac : l.tr[b.prov] > 0)) return true;
    log(`<span class="bad">${b.pfx} returned:</span> provider-assigned IPs only work with their provider.`);
    return false;
  });
  for (const l of S.locs) if (l.v6 && l.v6.src !== 'own' && !v6Ok(l)) { delete l.v6; log(`${city(l.city).name}: provider IPv6 returned.`); }
  for (const [k, r] of Object.entries(S.rir)) if (r.wait && day() >= r.wait) {
    delete r.wait; r.got = true;
    const b = addBlock({ src: 'own', prov: 'wait', rir: k, size: RIRS[k].waitSize, up: 0, hold: day() + RIRS[k].hold[0] });
    mail(RIRS[k].name, `IPv4 allocation: ${b.pfx}`, `Your request on the IPv4 waiting list has been fulfilled: ${b.pfx} (${b.size} addresses) is now registered to ${esc(S.name)}.\n\nAllocations from the waiting list cannot be transferred for ${Math.round(RIRS[k].hold[0] / 30)} months.`);
  }
  for (const b of S.ipb) {
    if (b.delist && day() >= b.delist) {
      delete b.delist;
      if (Math.random() < IP_DIRTY.ok) { b.dirty = false; log(`<span class="good">${b.pfx} delisted:</span> it is off the spam blocklists.`); }
      else log(`<span class="bad">${b.pfx} still blocklisted:</span> one list refused to remove it. Try again.`);
    }
  }
  ipOffersTick();
  ipdDaily(); // leasing desk (js/core/ipdesk.js)
  for (const l of S.locs) ipReconcile(l);
}

// a location using more IPv4 than it has: dedicated IPs go first (newest customers), Networks customers have to leave; servers short of IPs take nobody new
function ipReconcile(l) {
  let over = ipUsed(l) - ipCap(l);
  if (over <= 0) { l.ipWarn = 0; return; }
  const gone = new Set();
  let lost = 0;
  for (const c of cheapest(custAt(l).filter(c => c.ip && !c.contract), c => -c.since)) {
    if (over-- <= 0) break;
    if (IP_NEED[c.cat]) { removeCustomer(c); gone.add(c); } else { c.ip = 0; c.ipp = 0; lost++; }
  }
  if (gone.size) S.customers = S.customers.filter(c => !gone.has(c));
  const name = city(l.city).name, left = ipUsed(l) - ipCap(l);
  if (gone.size || lost) log(`<span class="bad">${name} ran out of IPv4:</span> ${lost} dedicated IP(s) taken back, ${gone.size} Networks customer(s) left.`);
  if (gone.size || lost || !l.ipWarn) toast(`${name} is out of IPv4 addresses: order more on the IP page`, 'alarm');
  l.ipWarn = left > 0 ? 1 : 0;
  if (left > 0) S.rep = Math.max(0, S.rep - 1);
}

// saves from before IP addresses: locations with own servers get the datacenter IPs they would have needed
function ipMigrate() {
  S.market.ip ??= 1; S.rir ??= {}; S.asn ??= null; S.ipAddon ??= { on: false, price: ADDON_REF };
  // anonymous tenants from before the leasing desk become named month-to-month leases
  for (const b of S.ipb ?? []) if (b.out && !b.out.name) { b.rent = true; b.out = { name: 'Marketplace tenant', kind: 'host', per: +(b.out.mo / b.size).toFixed(3), mo: b.out.mo, months: 1, until: day() + 30 }; }
  if (S.ipb) return;
  S.ipb = [];
  for (const l of S.locs) {
    const need = srvAt(l).filter(s => s.kind === 'own').length - ipIncl(l);
    if (need <= 0) continue;
    const size = 2 ** Math.ceil(Math.log2(need * 1.25 + 3 * Math.ceil(need / 250)));
    addBlock({ src: 'pa', prov: 'house', fac: l.fac, loc: l.id, rir: regRir(city(l.city).reg), size: Math.max(8, size), mo: Math.max(8, size) * PA_HOUSE.mo });
  }
}
