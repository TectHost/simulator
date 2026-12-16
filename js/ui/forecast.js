// Dashboard card: the bank balance after the next 3 paydays if revenue and costs stay as they are today.
// This month pays what the ledger has plus the days still to run; later months pay the full run-rate (no growth, no one-off purchases).
function forecast(n = 3) {
  const net = monthlyRev() - monthlyCosts();
  let bal = S.money + S.ledger.rev - S.ledger.cost + net * (MONTH - dayOfMonth()) / MONTH;
  return Array.from({ length: n }, (_, i) => (i && (bal += net), (month() + i) % 12 || (bal -= taxEstimate()), bal)); // the year's tax lands on the 12th payday
}
// the support desk in numbers: tickets a month, how many your team answers, the rest pile up and cost reputation
function ticketLine() {
  const t = tickets(), late = t.month - t.answered;
  return `<span class="muted">Tickets ${t.month.toFixed(0)}/mo · answered ${t.answered.toFixed(0)}</span>${late > .5 ? ` <span class="bad">· ${late.toFixed(0)} a month go unanswered: hire support</span>` : ''}`;
}
// Demand card: where the school year stands and when the next big Minecraft update lands (RELEASE_FIRST, RELEASE_EVERY in js/data/market.js)
const nextUpdateIn = () => Math.max(0, RELEASE_FIRST + RELEASE_EVERY * (S.release ?? 0) - day());
const seasonLine = () => `Season ${chg(seasonal(day()))} · next Minecraft update ${nextUpdateIn() ? `in ${nextUpdateIn()} days` : 'today'}`;
function forecastCard() {
  const f = forecast(), dead = f.findIndex(b => b < BANKRUPT);
  return `<div class="card"><h3>Cash forecast</h3>${f.map((b, i) => `After payday ${i + 1}: <b class="${b >= 0 ? 'good' : 'bad'}">${money(b)}</b><br>`).join('')}
    <span class="muted">Corporate tax at the end of month ${Math.ceil(month() / 12) * 12}: about <b>${money(taxEstimate())}</b>${S.taxDue ? ` · ${money(S.taxDue)} still unpaid` : ''}${S.taxLoss ? ` · ${money(S.taxLoss)} loss carried` : ''}.</span><br>
    ${dead < 0 ? '<span class="muted">At today\'s run-rate, with no new purchases.</span>' : `<span class="bad">At this rate the bank closes your account at payday ${dead + 1}.</span>`}</div>`;
}

// extra lines for the bank statement: net margin, and how long the cash lasts when the month lost money
const runway = (profit, cash) => profit < 0 && cash > 0 ? cash / -profit : null;
const statementExtra = (rev, cost, cash) => {
  const r = runway(rev - cost, cash);
  // EBITDA: profit before loan interest (there is no depreciation line: hardware is written off against tax when bought)
  return `\nEBITDA: ${money(rev - cost + costs().Interest)}\nNet margin: ${rev ? pct((rev - cost) / rev) : '-'}` + (r != null ? `\nCash runway: ${r.toFixed(1)} months at this loss` : '');
};

// Review score, 1-5 stars, from what customers feel: uptime (35%), support cover (25%), lag (25%) and value for money (15%). Display only, reputation already counts these.
function reviews() {
  const up = S.locs.length ? sum(S.locs, uptime) / S.locs.length : 1, n = S.customers.length || 1;
  const parts = {
    Uptime: clamp((up - .95) / .05, 0, 1),
    Support: Math.min(1, (S.staff.support * 500 + 150) / n),
    Lag: clamp((avgTps() - 12) / 8, 0, 1),
    Value: clamp(1.4 - sum(S.customers, c => c.price / marketPrice(c.cat)) / n * .4, 0, 1),
  };
  const w = { Uptime: .35, Support: .25, Lag: .25, Value: .15 };
  return { stars: 1 + 4 * sum(Object.keys(w), k => w[k] * parts[k]), parts };
}
// customers' mean TPS, weighted by RAM; reviews move sign-ups by from -3% to +5% around a 4.5 star neutral point
const avgTps = () => { const ram = sum(S.customers, c => c.ram); return ram ? sum(S.customers, c => c.ram * tps(S.servers.find(s => s.id === c.sid) || { used: 0, ram: 1 })) / ram : 20; };
const reviewMult = () => S.customers.length < 20 ? 1 : clamp((reviews().stars / 4.5) ** .5, .97, 1.05);
const reviewLine = () => { const r = reviews(); return `<span class="muted">Reviews ${r.stars.toFixed(1)}/5 · ${Object.entries(r.parts).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(' · ')}</span>`; };
