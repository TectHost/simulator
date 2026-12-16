// Corporate income tax, settled at the end of every 12th month on the year's profit (the last 12 paydays), after the hardware you bought that year (written off at once) and losses carried forward.
// The first TAX.small of taxable profit pays half rate (small-business relief). The rate follows the region of your first location (the head office).
// Tax is only paid from cash you have: what the bank balance cannot cover waits (S.taxDue) for the next payday, so tax alone never bankrupts you.
const taxRate = () => TAX.rate[S.locs.length ? city(S.locs[0].city).reg : 'NA'];
const taxOn = n => { n = Math.max(0, n); return taxRate() * (Math.min(n, TAX.small) * TAX.relief + Math.max(0, n - TAX.small)); };
const yearProfit = () => sum(S.history.filter(h => Math.ceil(h.month / 12) === Math.ceil(month() / 12)), h => h.rev - h.cost);
// tax expected at this year's end if the rest of the year earns today's run-rate (S.history already holds the finished months)
const taxEstimate = () => taxOn(yearProfit() + (monthlyRev() - monthlyCosts()) * (12 - S.history.filter(h => Math.ceil(h.month / 12) === Math.ceil(month() / 12)).length) - (S.capex || 0) - (S.taxLoss || 0));

function taxMonth() {
  vatMonth(); // js/core/finance.js
  if (month() % 12) return payTax();
  const p = sum(S.history.slice(0, 12), h => h.rev - h.cost), loss = S.taxLoss || 0, capex = S.capex || 0, base = p - capex - loss;
  S.capex = 0;
  S.taxLoss = Math.max(0, -base);
  const tax = taxOn(base) * taxMult(p);
  S.taxDue = (S.taxDue || 0) + tax;
  mail('Tax office', `Corporate tax, year ${month() / 12}`, `Profit for the year: ${money(p)}${capex ? `\nHardware written off: ${money(capex)}` : ''}${loss ? `\nLosses carried forward: ${money(loss)}` : ''}\nTaxable: ${money(Math.max(0, base))}\nTax at ${pct(taxRate())} (half rate on the first ${money(TAX.small)}): ${money(tax)}\n${S.taxLoss ? `Loss carried to next year: ${money(S.taxLoss)}` : ''}`, null, 'bank');
  payTax();
}
function payTax() {
  const n = Math.min(S.taxDue || 0, Math.max(0, S.money));
  if (n <= 0) return;
  S.money -= n; S.taxDue -= n; pop(-n);
  log(`Paid ${money(n)} corporate tax${S.taxDue > 0 ? `, ${money(S.taxDue)} still due next payday` : ''}.`);
}

// refund request from a customer in their first week (no random numbers: the draw comes from the customer id and the day)
function refunds(c, over) {
  if (day() - c.since >= REFUND.days) return false;
  const p = REFUND.daily * clamp(2 - S.rep / 50, .5, 2) * (1 + 4 * over);
  if (hash01(`rf${c.id}:${day()}`) >= p) return false;
  const back = c.ram * c.price;
  removeCustomer(c);
  S.ledger.cost += back; S.refunded = (S.refunded || 0) + back;
  log(`<span class="bad">Refund:</span> <span>${c.name} asked for their money back,</span> <b class="bad">${money(back)}</b>.`);
  return true;
}
