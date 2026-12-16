// Brand (slow) against reputation (fast), viral complaints and PR, stranded customers from a closing rival. Called daily from daily() in sim.js.
const brandNow = () => S.brand ?? BRAND.start;
const brandMult = () => clamp(1 + BRAND.slope * (brandNow() - BRAND.neutral), BRAND.min, BRAND.max);
const brandCushion = () => BRAND.cushion * brandNow() / 100; // share of an outage's reputation loss the brand soaks up
const viralOn = () => (S.viral?.until ?? 0) > day();
const viralMult = () => viralOn() ? VIRAL.mult : 1;
const prCost = () => clamp(S.customers.length * 3, VIRAL.pr[0], VIRAL.pr[1]);
const rescueOpen = () => !!S.rescue && S.rescue.until > day() && !S.rescue.left && !S.rescue.done;
const greenAt = l => FAC[l.fac].type === 'green';
const greenMult = c => c.seg === 'biz' && loc(c.loc) && greenAt(loc(c.loc)) ? 1 + GREEN.prem : 1;
// your share of all paid Minecraft RAM, and where that puts you among the four named hosts
const marketShare = () => usedAll() / MARKET.gb;
const marketRank = () => 1 + Object.values(MARKET.rivals).filter(x => x > marketShare()).length;

function extraDaily() {
  const target = clamp(BRAND.start + Math.min(BRAND.age, day() / 10) + BRAND.perChannel * Object.keys(MKT).filter(k => S.mkt[k]).length + Math.min(BRAND.custMax, S.customers.length / BRAND.custPer), 0, 100);
  S.brand = +(brandNow() + (target - brandNow()) * BRAND.ease).toFixed(3);
  const h = (S.repHist ??= []); h.unshift(S.rep); h.length = Math.min(h.length, 8);
  if (!viralOn() && day() >= (S.viralCool ?? 0) && h.length === 8 && h[7] - S.rep >= VIRAL.drop) {
    S.viral = { until: day() + VIRAL.days }; S.viralCool = day() + VIRAL.cool;
    mail('Press', 'Viral complaint', `A long post about your service is spreading. Sign-ups fall ${pct(1 - VIRAL.mult)} for ${VIRAL.days} days unless you pay for a PR campaign (${money(prCost())}, Dashboard).`);
    log('<span class="bad">Viral complaint:</span> a post about your outages is spreading.');
  }
  if (day() % MONTH === 0 && !rescueOpen() && !S.rescue?.left && S.locs.length && h01(`rescue${month()}`) < RESCUE.chance) {
    const names = Object.keys(MARKET.rivals), name = names[Math.floor(h01(`rname${month()}`) * names.length)] + ' Hosting', n = RESCUE.min + Math.floor(h01(`rn${month()}`) * (RESCUE.max - RESCUE.min + 1));
    S.rescue = { name, n, until: day() + RESCUE.days, left: 0 };
    mail(name, 'We are closing', `${name} is shutting down and ${n} of its customers need a new host. Moving them costs ${money(n * RESCUE.per)} in staff time; they sign over ${RESCUE.days} days at your normal prices (Dashboard).`);
  }
  for (let i = 0, k = S.rescue?.left ? Math.ceil(S.rescue.n / RESCUE.days) : 0; i < k && S.rescue.left > 0; i++) { newCustomer(); S.rescue.left--; if (!S.rescue.left) S.rescue.done = true; }
  buildDaily(); // js/core/power.js
}
Object.assign(A, {
  pr() { if (!viralOn() || S.money < prCost()) return; const c = prCost(); S.money -= c; pop(-c); S.viral = null; log(`PR campaign (${money(c)}) ended the viral complaint.`); },
  rescue() { const r = S.rescue, c = r ? r.n * RESCUE.per : 0; if (!rescueOpen() || S.money < c) return; S.money -= c; pop(-c); r.left = r.n; log(`Moving ${r.n} customers from ${r.name} (${money(c)}).`); },
});
