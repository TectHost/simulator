// Finance tab: the bank, cash interest and owner draw card.
function bankCard() {
  const y = yearProfit() + (S.ledger.rev - S.ledger.cost);
  return `<div class="card"><h3>Bank and owner</h3><table class="kv"><tr><td>Account fee</td><td>${money(BANK_FEE)}/mo</td></tr>${S.vat > .5 ? `<tr><td>VAT held for the tax office</td><td>${money(S.vat)}</td></tr>` : ''}${prepaidOwed() ? `<tr><td>Prepaid by customers (service owed)</td><td>${money(prepaidOwed())}</td></tr>` : ''}${owedToYou() ? `<tr><td>Contract invoices not yet paid</td><td>${money(owedToYou())}</td></tr>` : ''}
    <tr><td>Savings interest</td><td>${pct(CASH.apr)} a year above ${money(CASH.above)}${S.money > CASH.above ? ` · +${money(cashInterest())}/mo now` : ''}</td></tr>
    <tr><td>Owner draw</td><td>${btn('owner', '-' + OWNER.step, '-', ownerDraw() > 0)} <b>${money(ownerDraw())}/mo</b> ${btn('owner', String(OWNER.step), '+', ownerDraw() < OWNER.max)}</td></tr></table>
    <p class="muted">What you pay yourself is a cost, so it lowers your tax too.${ownerFlag(y) ? ` <span class="bad">With a profit this big, paying yourself under ${money(OWNER.fair)}/mo costs ${pct(OWNER.penalty)} extra tax.</span>` : ''}</p></div>`;
}

function riskCard() {
  return `<div class="card"><h3>Fraud and cyber cover</h3>Chargebacks cost about ${money(chargebacks())}/mo now: ${pct(CB.rate)} of customers dispute a payment and each costs the bill plus ${money(CB.fee)}; thin support makes it ${CB.thin}x.<br>
    ${btn('fraud', '', S.fraud ? `Fraud filter · on (${money(CB.filter)}/mo) · stop` : `Fraud filter (${money(CB.filter)}/mo, halves them)`, true, S.fraud ? 'on' : '')}<br><br>
    Cyber cover (${pct(CYBER.rate)} of revenue, ${money(CYBER.min)}-${money(CYBER.max)}/mo) halves what a data-loss event costs you: reputation and customers lost.<br>
    ${btn('cyber', '', S.cyber ? `Cyber cover · on (${money(cyberCost())}/mo) · stop` : 'Buy cyber cover', true, S.cyber ? 'on' : '')}</div>`;
}
// $ / $$ / $$$ next to a city's cost level: corporate tax of its region (it applies when it holds your first location)
const taxTier = c => TAX.rate[c.reg] <= .22 ? 1 : TAX.rate[c.reg] < .3 ? 2 : 3;

function lineCard() {
  const L = S.line || { on: false, drawn: 0 };
  return `<div class="card"><h3>Credit line</h3>When a payday leaves you below zero it draws the shortfall, up to ${money(lineLimit())}, at ${pct(LINE.rate * loanMult())} a month. It repays itself from cash above ${money(LINE.keep)}.<br>
    Drawn <b>${money(L.drawn)}</b> · interest ${money(lineInterest())}/mo<br>${btn('line', '', L.on ? 'On · switch off' : 'Switch on', true, L.on ? 'on' : '')}</div>`;
}

// Finance: investors, and the sale offer once you are a carrier
function equityCard() {
  const rows = (S.eq || []).map((e, i) => `<tr><td>${pct(e.pct)} of profit</td><td>paid ${money(e.paid)}</td><td>${e.ipo ? '<span class="muted">public</span>' : btn('buyout', i, `Buy out ${money(buyoutCost(e))}`, S.money >= buyoutCost(e))}</td></tr>`).join('');
  const locked = S.stage < EQUITY.stage;
  return `<div class="card"><h3>Investors</h3>${locked ? `<span class="muted">Investors come in at the ${STAGES[EQUITY.stage].name} stage.</span>` : `Sell a share of your future profit for cash now: ${money(EQUITY.mult)} of cash per $1 of yearly revenue, per 100%. Investors hold ${pct(eqPrivate())} of ${pct(EQUITY.max)} allowed.
    <table class="kv">${rows}</table>${btn('raise', EQUITY.step, `Sell ${pct(EQUITY.step)} for ${money(eqOffer(EQUITY.step))}`, monthlyRev() > 0 && eqPrivate() + EQUITY.step <= EQUITY.max + 1e-9)}
    <p class="muted">They take their share of every profitable month. Buying one out costs ${EQUITY.buyback}x what they paid.</p>`}</div>`;
}
function sellCard() {
  if (S.stage < EXIT.stage) return '';
  return `<div class="card"><h3>Sell the company</h3>A buyer offers ${EXIT.mult}x your last 12 months' profit: <b>${money(salePrice())}</b>. After investors and debt you take home <b>${money(saleNet())}</b>. It ends the game.<br>
    ${btn('sell', '', 'Accept the offer', canSell(), 'primary')}${S.history.length < 12 ? '<p class="muted">The buyer wants 12 months of accounts first.</p>' : ''}</div>`;
}

function financeEqCard() {
  const owed = eqLoanOwed();
  return `<div class="card"><h3>Equipment financing</h3>Pay ${pct(1 - EQLOAN.share)} of a server you build now and spread the rest over ${EQLOAN.months} months at ${pct(EQLOAN.apr)} a year.<br>
    ${owed ? `Still to pay <b>${money(owed)}</b> · ${money(eqLoanPay())}/mo<br>` : ''}${btn('finEq', '', S.finEq ? 'On · switch off' : 'Switch on', true, S.finEq ? 'on' : '')}</div>`;
}
function ipoCard() {
  if (S.stage < EXIT.stage) return '';
  return `<div class="card"><h3>Go public</h3>${S.ipo ? 'You are listed. Public shareholders take their share of every profitable month and cannot be bought out.' : `List the company and sell ${pct(IPO.pct)} of it to the public at ${IPO.mult}x a year's profit: <b>${money(ipoPrice())}</b> in cash now, once. Needs ${money(IPO.min)} of profit a year.`}<br>
    ${S.ipo ? '' : btn('ipo', '', 'List the company', canIpo(), 'primary')}</div>`;
}
