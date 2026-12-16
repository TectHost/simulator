// Seasonal cooling (PUE), hardware ageing, power contracts (metered or flat, fixed-price PPA), overage and spare-parts kits.
// The price per kWh (kwhPrice, js/core/state.js) includes the PUE of the day, so every power cost follows it.
const season = l => Math.sin(2 * Math.PI * (day() - 80) / 360) * (city(l.city).lat < 0 ? -1 : 1); // +1 at midsummer, -1 at midwinter
const coolAdj = l => { const a = Math.abs(city(l.city).lat); return COOL.swing * clamp(a / 40, 0, 1) * season(l) + (a < COOL.hotLat ? COOL.hot : a > COOL.freeLat ? COOL.free : 0); };
const pueNow = l => Math.max(COOL.min, FAC[l.fac].pue + coolAdj(l));
const ageY = s => (S.hour - (s.since ?? S.hour)) / 8640;
const old = s => Math.max(0, ageY(s) - GEN.free);
const genWatts = s => clamp(1 + GEN.watts * old(s), 1, GEN.cap);
const effSt = s => s.kind === 'own' ? s.st * (1 - GEN.slow * old(s)) : s.st; // single-thread score against today's parts
const aged = s => s.kind === 'own' && old(s) > 0 ? { ...s, st: effSt(s) } : s;
const ppaOn = l => (l.ppa?.until ?? 0) > day();
const ppaPrice = l => city(l.city).kwh * FAC[l.fac].pue * infl() * fxOf(city(l.city).reg) * (1 + PPA.prem);
// the monthly power bill of a location's own servers: metered, or flat on the committed kW; kW beyond the commitment cost OVER.mult x
const powerLoad = l => { const c = rackCap(l).w; return c ? rackUse(l).w / c : 0; };
function powerBill(l) {
  if (!srvAt(l).some(s => s.kind === 'own')) return 0;
  const u = rackUse(l).w, c = rackCap(l).w, k = kwhPrice(l) * 720 / 1000;
  return (l.flat ? c * FLAT.rate : u) * k + Math.max(0, u - c) * k * (OVER.mult - (l.flat ? 0 : 1));
}
Object.assign(A, {
  flat(id) { const l = loc(id); if (l) l.flat = !l.flat; },
  ppa(id) { const l = loc(id); if (!l || ppaOn(l) || !srvAt(l).some(s => s.kind === 'own')) return; l.ppa = { price: +ppaPrice(l).toFixed(4), until: day() + PPA.years * 360 }; log(`${city(l.city).name}: power price fixed at $${l.ppa.price.toFixed(3)}/kWh for ${PPA.years} years.`); },
  spare(id) { const l = loc(id); if (!l || (l.spares || 0) >= SPARES.max || S.money < SPARES.cost) return; S.money -= SPARES.cost; pop(-SPARES.cost); l.spares = (l.spares || 0) + 1; },
});

// ---- own buildings take time: permits by city, then the build; the bill overruns when it opens ----
const building = l => (l.built ?? 0) > day();
function buildDaily() {
  for (const l of S.locs) if (l.built && l.built <= day() && l.over) { S.money -= l.over; pop(-l.over); log(`<span class="good">${FAC[l.fac].name} is built</span> in ${city(l.city).name}; the bill ran ${money(l.over)} over.`); delete l.over; }
}
