// Bank fee, interest on cash, owner draw and hiring costs (constants in js/data/business.js, card in js/ui/finance.js).
// Interest is paid at month end on the cash above CASH.above; it counts as revenue, so it is taxed like profit.
const cashInterest = () => Math.max(0, S.money - CASH.above) * CASH.apr / 12;
const ownerDraw = () => S.owner || 0;
// the tax office adds OWNER.penalty to the tax when a company with a big year pays its owner next to nothing
const ownerFlag = p => p > OWNER.profit && ownerDraw() < OWNER.fair;
const taxMult = p => ownerFlag(p) ? 1 + OWNER.penalty : 1;
// recruiting costs are billed with the month's costs, so they can be paid (or let go) when cash is short
const hireFee = k => wage(k) * HIRE.hire, fireFee = k => wage(k) * HIRE.fire;

Object.assign(A, {
  owner(d) { S.owner = clamp(ownerDraw() + +d, 0, OWNER.max); },
  hire(k) {
    if (S.staff[k] >= STAFF[k].max || !staffOpen(k)) return;
    S.staff[k]++; S.ledger.cost += hireFee(k); log(`Hired: ${STAFF[k].name}.`);
  },
  fire(k) { if (S.staff[k] > 0) { S.staff[k]--; S.ledger.cost += fireFee(k); } },
});

// Chargebacks: each month a share of customers dispute a card payment; each costs the payment plus a fee. Thin support attracts more; a fraud filter halves them.
const chargebacks = () => {
  const n = S.customers.length, thin = supportCap() < n ? CB.thin : 1;
  return n ? n * CB.rate * thin * (S.fraud ? 1 - CB.filterCut : 1) * (monthlyRev() / n + CB.fee) + (S.fraud ? CB.filter : 0) : 0;
};
// Cyber liability cover: a share of monthly revenue, within limits. A data-loss event then costs half the reputation and half the customers.
const cyberCost = () => S.cyber ? clamp(monthlyRev() * CYBER.rate, CYBER.min, CYBER.max) : 0;
const dataLossCut = () => S.cyber ? CYBER.cut : 1;
Object.assign(A, { fraud() { S.fraud = !S.fraud; }, cyber() { S.cyber = !S.cyber; } });

// ---- credit rating and credit line ----
// The bank prices the loan by your last 12 months: all profitable = x0.7 interest, none = x1.3 (needs 6 months of history, before that x1).
const profitShare = () => { const h = S.history.slice(0, 12); return h.length < 6 ? null : h.filter(m => m.rev > m.cost).length / h.length; };
const loanMult = () => { const p = profitShare(); return p == null ? 1 : clamp(1.3 - .6 * p, .7, 1.3); };
const ratingName = () => { const m = loanMult(); return profitShare() == null ? 'Unrated' : m <= .8 ? 'A' : m <= 1 ? 'B' : m <= 1.15 ? 'C' : 'D'; };
// the credit line: when a payday leaves you below zero it draws what you are short (up to LINE.limit of the loan limit) at a dearer rate, and repays itself from cash above LINE.keep
const lineLimit = () => LOAN_LIMIT[S.stage] * LINE.limit;
const lineInterest = () => (S.line?.drawn || 0) * LINE.rate * loanMult();
function lineMonth() {
  const L = S.line;
  if (!L?.on) return;
  if (S.money < 0 && L.drawn < lineLimit()) { const n = Math.min(-S.money, lineLimit() - L.drawn); S.money += n; L.drawn += n; log(`Credit line drew ${money(n)} to cover your balance.`); }
  else if (L.drawn && S.money > LINE.keep) { const n = Math.min(L.drawn, S.money - LINE.keep); S.money -= n; L.drawn -= n; log(`Credit line repaid ${money(n)}.`); }
}
A.line = () => { S.line = { on: !S.line?.on, drawn: S.line?.drawn || 0 }; };

// ---- sales tax compliance: an accountant files in every region where customers pay you more than TAXFILE.above a month ----
const regionRev = r => sum(S.customers.filter(c => c.reg === r), c => c.ram * c.price);
const complianceCost = () => TAXFILE.fee * Object.keys(REGIONS).filter(r => regionRev(r) > TAXFILE.above).length;

// ---- currencies: local power and rent are paid in the region's currency, which wanders against the dollar (NA is the dollar) ----
// A monthly step of up to +-FX.step drawn from a hash (no random numbers), pulled back toward 1 by FX.pull. Called from monthIncome().
const fxOf = r => S.fx?.[r] ?? 1;
function fxMonth() {
  for (const r of Object.keys(REGIONS)) {
    if (r === 'NA') continue;
    const f = fxOf(r), step = (h01(`fx${r}:${month()}`) - .5) * 2 * FX.step;
    (S.fx ??= {})[r] = clamp(+(f * (1 + step) + (1 - f) * FX.pull).toFixed(4), FX.min, FX.max);
  }
}

// ---- VAT / sales tax passes through: collected on top of every region's prices where you file, held, and paid to the tax office each VAT.every months ----
// Cash you collect is not yours: it shows in the bank balance but sits in S.vat. What the balance can't cover on the due month waits and grows by VAT.penalty.
const vatCollected = () => sum(Object.keys(REGIONS).filter(r => regionRev(r) > TAXFILE.above), r => VAT.rate[r] * regionRev(r));
function vatMonth() {
  const got = vatCollected(); S.money += got; S.vat = (S.vat || 0) + got;
  if (month() % VAT.every) return;
  const n = Math.min(S.vat, Math.max(0, S.money)); S.money -= n; S.vat -= n;
  if (n > 0) log(`Paid ${money(n)} sales tax and VAT.`);
  if (S.vat > .5) { const p = S.vat * VAT.penalty; S.vat += p; S.vatPen = (S.vatPen || 0) + p; log(`<span class="bad">Late VAT:</span> ${money(S.vat - p)} could not be paid, ${money(p)} penalty added.`); }
}
