// Offers with a choice, regulatory and supply-chain events, hardware lead times. Data: js/data/events2.js. Called daily from ev2Daily() (sim.js).
// State (all optional in old saves): S.ev2 { next, cur { kind, from, v, until }, last { kind: day }, excl (day it ends), regs [{ k, reg, until }], rgNext, sup [{ k, until }], spNext }.
const E2 = () => S.ev2 ??= {};
const exclMult = () => (S.ev2?.excl ?? 0) > day() ? EXCL.demand : 1; // demand() in sim.js
const avgProfit = () => { const h = S.history.slice(0, 3); return h.length ? sum(h, m => m.rev - m.cost) / h.length : 0; };
const gapOf = g => g[0] + Math.floor(Math.random() * (g[1] - g[0]));
const newsAdd = (title, text, fx) => { S.news.unshift({ id: S.nid++, day: day(), title, text, fx, read: false }); S.news.length = Math.min(S.news.length, 40); log(`<b>News:</b> ${title}`); toast(`News: <b>${title}</b>`, 'news'); };

// ---- offers ----
const offerValue = k => k === 'buyout' ? Math.round(BUYOUT.years * 12 * avgProfit()) : k === 'exclusive' ? Math.round(EXCL.months * Math.max(300, monthlyRev() * EXCL.pay)) : Math.max(SPONSOR.min, Math.round(monthlyRev() * SPONSOR.fee));
const offerOk = k => S.customers.length >= OFFERS[k].min && day() - (E2().last?.[k] ?? -999) >= OFFERS[k].again && (k !== 'buyout' || S.stage >= 2 && avgProfit() > 0);
function offerClose(k) { E2().last = { ...E2().last, [k]: day() }; E2().cur = null; E2().next = day() + gapOf(OFFER.gap); }
function offersDaily() {
  const E = E2(), c = E.cur;
  if (c && day() >= c.until) { log(`The ${OFFERS[c.kind].name.toLowerCase()} from ${c.from} expired: declined.`); return offerNo(); }
  if (c || day() < OFFER.first) return;
  if (E.next == null) E.next = day() + gapOf(OFFER.gap);
  if (day() < E.next) return;
  const k = pick(Object.keys(OFFERS).filter(offerOk));
  if (!k) return void (E.next = day() + 20);
  E.cur = { kind: k, from: pick(OFFER_FROM[k]), v: offerValue(k), until: day() + OFFER.wait };
  mail(E.cur.from, OFFERS[k].name, `${OFFERS[k].text(E.cur.from)}\n\nWorth ${money(E.cur.v)}. Answer on Business > Services within ${OFFER.wait} days.`, null, 'deal');
  toast(`${OFFERS[k].name}: <b>${E.cur.from}</b>`, 'news');
}
function offerNo() {
  const c = S.ev2?.cur; if (!c) return;
  if (c.kind === 'buyout') S.rep = Math.min(100, S.rep + 3);
  log(`Declined the ${OFFERS[c.kind].name.toLowerCase()} from ${c.from}.`);
  offerClose(c.kind);
}
function offerYes() { // returns an error text, or nothing when it went through
  const c = S.ev2?.cur; if (!c) return;
  if (c.kind === 'sponsor' && S.money < c.v) return `Not enough money: the sponsorship costs ${money(c.v)}.`;
  if (c.kind === 'buyout') {
    S.money += c.v; pop(c.v);
    const gone = S.customers.filter(() => Math.random() >= BUYOUT.keep);
    for (const x of gone) removeCustomer(x);
    S.customers = S.customers.filter(x => !gone.includes(x));
    S.rep = Math.max(0, S.rep - BUYOUT.rep);
    log(`<span class="good">Sold the customer list to ${c.from} for ${money(c.v)}.</span> ${gone.length} customers moved over.`);
  } else if (c.kind === 'exclusive') {
    S.money += c.v; pop(c.v); E2().excl = day() + EXCL.days;
    log(`<span class="good">Signed an exclusive with ${c.from}:</span> ${money(c.v)} upfront. Sign-ups are lower for ${EXCL.days} days.`);
  } else {
    S.money -= c.v; pop(-c.v); S.rep = Math.min(100, S.rep + SPONSOR.rep);
    log(`<span class="good">Sponsored ${c.from} for ${money(c.v)}.</span> Reputation +${SPONSOR.rep}.`);
  }
  offerClose(c.kind);
}

// ---- regulatory events ----
const regsOn = () => (S.ev2?.regs ?? []).filter(r => r.until > day());
const regLocal = (reg, c) => regsOn().some(r => r.k === 'local' && r.reg === reg) && c.reg !== reg ? REGS.local.local : 1; // signChance() in sim.js
function regsDaily() {
  const E = E2(), m = S.market;
  if (day() >= REG_FIRST && day() >= (E.rgNext ??= day() + gapOf(REG_GAP))) {
    const k = pick(Object.keys(REGS).filter(x => !regsOn().some(r => r.k === x)));
    if (k) {
      const R = REGS[k], reg = pick(R.regs), name = REGIONS[reg][0];
      (E.regs ??= []).push({ k, reg, until: day() + R.days });
      newsAdd(`${R.name}: ${name}`, R.text(name), [`About ${Math.round(R.days / 30)} months`]);
    }
    E.rgNext = day() + gapOf(REG_GAP);
  }
  E.regs = regsOn();
  for (const r of E.regs) { const R = REGS[r.k]; if (R.tax) m.power[r.reg] = Math.max(m.power[r.reg], 1 + R.tax); if (R.hw) m.hw = Math.max(m.hw, R.hw); }
}

// ---- supply-chain events ----
const supOn = () => (S.ev2?.sup ?? []).filter(x => x.until > day());
function supplyDaily() {
  const E = E2();
  if (day() >= SUPPLY_FIRST && day() >= (E.spNext ??= day() + gapOf(SUPPLY_GAP))) {
    const k = pick(Object.keys(SUPPLY).filter(x => !SUPPLY[x].hidden && !supOn().some(r => r.k === x)));
    if (k) { (E.sup ??= []).push({ k, until: day() + SUPPLY[k].days }); newsAdd(SUPPLY[k].name, SUPPLY[k].text, [`About ${Math.round(SUPPLY[k].days / 30)} months`]); }
    E.spNext = day() + gapOf(SUPPLY_GAP);
  }
  E.sup = supOn();
  for (const x of E.sup) S.market.hw = Math.max(S.market.hw, SUPPLY[x.k].hw);
}

// ---- hardware lead time: own builds and BidBay purchases ship (s.ship = arrival day); online() is false until then ----
const leadFar = (l, key, id) => key.startsWith('bid:') ? h01(`far${id}`) < LEAD.bidFar : (city(l.city).imp ?? 1) > 1;
function leadDays(l, key, id) {
  const far = leadFar(l, key, id), [a, b] = LEAD[far ? 'cross' : 'local'];
  return a + Math.round(h01(`ld${key}${id}`) * (b - a)) + sum(supOn(), x => SUPPLY[x.k].lead[far ? 1 : 0]);
}
function shipOrder(s, l, key) { // addServer() in actions.js; a first server is instant, so the opening is not slowed
  if (s.kind !== 'own' || S.servers.length < 2) return;
  const d = leadDays(l, key, s.id);
  if (d <= 0) return;
  s.ship = day() + d;
  log(`${s.name} ships to ${city(l.city).name}: arrives in ${d} day(s).`);
}
function leadDaily() {
  for (const s of S.servers) if (s.ship && day() >= s.ship) {
    delete s.ship;
    log(`<span class="good">${s.name} arrived</span> in ${city(loc(s.loc).city).name} and is online.`);
    toast(`<b>${s.name}</b> arrived`, 'build');
  }
}

function ev2Daily() { netsecDaily(); offersDaily(); regsDaily(); supplyDaily(); leadDaily(); hz2Daily(); } // hz2Daily: js/core/hz2.js
Object.assign(A, {
  ofYes() {
    const c = S.ev2?.cur; if (!c) return;
    ask(OFFERS[c.kind].name, `${OFFERS[c.kind].text(c.from)}<br><br>Worth <b>${money(c.v)}</b>.`, OFFERS[c.kind].yes, offerYes);
  },
  ofNo() { offerNo(); },
});
