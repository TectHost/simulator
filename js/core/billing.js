// Launch promotion, annual billing and late-paying contract clients (cards: js/ui/billing.js, constants: js/data/business.js).
const promoOn = () => (S.promo?.until ?? 0) > day();
const promoBoost = () => (promoOn() ? PROMO.boost : 1) * acqBoost() * reviewMult() * brandMult() * viralMult(); // js/core/acquire.js, js/ui/forecast.js
// churn factor for one customer: annual plans stay longer, coupon sign-ups leave sooner
const churnMod = c => (c.ann ? (c.cyc === 3 ? PREPAY.q : ANNUAL.churn) : 1) * (c.hunt ? PROMO.churn : 1) * supTier().churn * ovChurn(c) * segChurn(c) * (noisyAt(c.sid) ? NOISY.churn : 1) * (1 + TICKETS.churn * unanswered()) * (1 + PEAK.churn * stress(S.servers.find(s => s.id === c.sid) || { used: 0, ram: 1, loc: 0 }));
// share of tickets nobody answers: customers you cannot look after leave faster
const unanswered = () => { const n = S.customers.length; return n > supportCap() ? 1 - supportCap() / n : 0; };
// what a customer's plan costs them now (plan price, less their annual discount)
const custPrice = c => +(priceFor(c.cat, c.reg) * (1 - (c.ann || 0)) * greenMult(c)).toFixed(2);

// hash01 (js/data/facilities.js) clusters for similar strings, so mix its bits once more
const h01 = s => { let h = hash01(s) * 4294967296 >>> 0; h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
// called for every new customer from newCustomer(); draws come from a hash, not Math.random, so seeded runs keep their sequence
function onSignup(c) {
  segSign(c); c.price = +(c.price * greenMult(c)).toFixed(2); bkSign(c); exSign(c); // js/core/addons.js
  const d = S.annual || 0;
  if (d && h01(`an${c.id}`) < Math.min(ANNUAL.maxTake, d * ANNUAL.take)) { c.ann = d; c.price = +(c.price * (1 - d)).toFixed(2); if (S.term && h01(`pp${c.id}`) < PREPAY.take) { c.cyc = S.term === 1 ? 3 : 12; c.pre = c.cyc - 1; S.money += c.pre * c.ram * c.price; } }
  S.ledger.cost += acqFee(c);
  if (promoOn()) { c.hunt = 1; S.ledger.cost += PROMO.off * c.ram * c.price; S.promoCost = (S.promoCost || 0) + PROMO.off * c.ram * c.price; }
}

// Contract clients: each month some pay a month late, a few never pay (hash of client and month, no random numbers).
// A late invoice arrives with next month's revenue; an unpaid one waits in S.unpaid until you send it to collections.
function monthIncome() {
  fxMonth(); eqLoanMonth(); prepayMonth(); // js/core/finance.js, js/core/equity.js
  let add = cashInterest(); // js/core/finance.js
  add += S.late || 0; S.late = 0;
  add += receivables();
  for (const k of S.contracts) {
    const m = k.ram * k.price, h = h01(`pay${k.id}:${month()}`);
    if (h < PAY.bad) { add -= m; (S.unpaid ??= []).push({ id: S.nid++, client: k.client, amt: m }); mail(k.client, 'Invoice unpaid', `We have not received the payment of ${money(m)} for this month and are not answering. You can send it to collections in Finance.`, null, 'bank'); }
    else if (h < PAY.bad + PAY.late) { add -= m; S.late += m; }
  }
  S.ledger.rev += add;
  S.ledger.cost += investorShare(); // js/core/equity.js
}

// Prepaying customers (quarter or year) pay the months ahead of time: the cash arrives at sign-up and at each renewal, and the monthly revenue is recognised as usual.
const prepaidOwed = () => sum(S.customers, c => (c.pre || 0) * c.ram * c.price);
function prepayMonth() {
  for (const c of S.customers) if (c.cyc) { const m = c.ram * c.price; if (c.pre > 0) { S.money -= m; c.pre--; } else { c.pre = c.cyc - 1; S.money += c.pre * m; } }
}
Object.assign(A, {
  term(t) { S.term = +t; },
  promo() { if (!promoOn() && day() >= (S.promo?.cool ?? 0)) S.promo = { until: day() + PROMO.days, cool: day() + PROMO.cool }; },
  annual(d) { S.annual = clamp(Math.round(((S.annual || 0) + +d) * 100) / 100, 0, ANNUAL.max); },
  collect(id) {
    const i = (S.unpaid || []).findIndex(u => u.id === +id);
    if (i < 0) return;
    const u = S.unpaid[i], got = u.amt * PAY.recover * (1 - PAY.fee);
    S.ledger.rev += got; S.unpaid.splice(i, 1);
    log(`Collections recovered ${money(got)} from ${u.client}.`);
  },
});

// ---- wire fees and payment terms ----
// a bank wire costs $25-45 (picked from the key, no random numbers) on hardware imports and IPv4 purchases
const wireFee = key => WIRE.min + Math.floor(h01(`wire${key}`) * (WIRE.max - WIRE.min + 1));
// Contracts pay on net-30 or net-60 terms (k.net months after the work): this month's invoice arrives later, so growth needs a cash buffer.
function receivables() {
  let got = 0;
  for (const k of S.contracts) if (k.net) { const m = k.ram * k.price; got -= m; (S.recv ??= []).push({ due: month() + k.net, amt: m }); }
  for (const r of S.recv || []) if (r.due <= month()) got += r.amt;
  S.recv = (S.recv || []).filter(r => r.due > month());
  return got;
}
const owedToYou = () => sum(S.recv || [], r => r.amt);
