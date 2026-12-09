// Private cables: { a, b, km, kind, tier, ready, lit, next } between two location ids. Numbers live in CABLE (js/data/cables.js).
// ready: hour it goes live; lit: set by cableTick() once it is. next: { tier, ready } while a capacity upgrade is being installed.
// A cable is its own pipe: it never uses your IP transit units. A location borrows the other end's spare transit up to the cable's Gbps.
const cableSea = k => city(loc(k.a).city).reg !== city(loc(k.b).city).reg;
const cableGbps = k => CABLE.caps[k.tier];
const cableMo = k => k.lit ? CABLE.kinds[k.kind].mo[k.tier] * k.km * (cableSea(k) ? CABLE.sea.mo : 1) * S.market.tr : 0;
const cablesAt = l => S.cables.filter(k => k.lit && (k.a === l.id || k.b === l.id)); // live ones only
const cablePeer = (k, l) => loc(k.a === l.id ? k.b : k.a);
const cableSpare = l => sum(cablesAt(l), k => { const p = cablePeer(k, l); return Math.min(cableGbps(k), Math.max(0, bwCap(p) - bwUsed(p))); });

// price of a new cable of this kind and tier between two locations
function cablePlan(a, b, kind, tier) {
  const K = CABLE.kinds[kind], km = Math.max(5, Math.round(kmBetween(city(a.city), city(b.city)) * CABLE.route)), sea = city(a.city).reg !== city(b.city).reg;
  const up = ((K.fix + K.up * km) * (sea ? CABLE.sea.up : 1) + (K.optics ? CABLE.optics[tier] : 0)) * S.market.hw;
  return { km, kind, tier, sea, up, mo: K.mo[tier] * km * (sea ? CABLE.sea.mo : 1) * S.market.tr, days: Math.ceil((sea ? CABLE.sea.days : K.days) + km / K.per) };
}
// every kind and tier you could build between two locations, cheapest (setup + a year) first
const cableOptions = (a, b) => cheapest(Object.entries(CABLE.kinds).flatMap(([kind, K]) =>
  K.land && city(a.city).reg !== city(b.city).reg ? [] : CABLE.caps.slice(0, K.max + 1).map((_, t) => cablePlan(a, b, kind, t))), p => p.up + 12 * p.mo);
function cableQuote(a, b) {
  const why = S.stage < 3 ? `Needs ${STAGES[3].name}` : a === b ? 'Same location'
    : FAC[a.fac].type !== 'own' && FAC[b.fac].type !== 'own' ? 'Needs your own facility at one end'
    : S.cables.some(x => [x.a, x.b].includes(a.id) && [x.a, x.b].includes(b.id)) ? 'Already linked' : '';
  return { why, options: why ? [] : cableOptions(a, b) };
}
// next capacity step of a cable, or null at the top / while one is installing
function cableUpgrade(k) {
  const K = CABLE.kinds[k.kind], t = k.tier + 1;
  if (!k.lit || k.next || t > K.max) return null;
  const sea = cableSea(k), mo = K.mo[t] * k.km * (sea ? CABLE.sea.mo : 1) * S.market.tr;
  return { tier: t, mo, up: (K.optics ? CABLE.optics[t] - CABLE.optics[k.tier] / 2 : K.fix) * S.market.hw, days: K.upd };
}
// daily: switch on finished cables and upgrades
function cableTick() {
  for (const k of S.cables) {
    const n = `${city(loc(k.a).city).name} - ${city(loc(k.b).city).name}`;
    if (!k.lit && S.hour >= k.ready) { k.lit = true; log(`<span class="good">Cable ready</span> ${n}: ${cableGbps(k)} Gbps.`); toast(`Cable ready: <b>${n}</b>`, 'cable'); }
    if (k.next && S.hour >= k.next.ready) { k.tier = k.next.tier; k.next = null; log(`<span class="good">Cable upgraded</span> ${n}: ${cableGbps(k)} Gbps.`); toast(`Cable upgraded: <b>${n}</b>`, 'cable'); }
  }
}
