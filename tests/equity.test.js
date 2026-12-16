// Investors take a share of profit; at the top stage the company can be sold.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const near = (a, b) => Math.abs(a - b) < 1e-6;
const earning = (stage) => {
  const x = setup('dal', { stage, money: 1000 });
  x.g(`S.servers.push({ id: 77, loc: S.locs[0].id, kind: "rent", mo: 10, ram: 64, used: 4, st: 70, sto: "sata", name: "T #77" });
    S.customers.push({ id: 78, name: "Bob", cat: "bud", ram: 4, price: 100, sid: 77, loc: S.locs[0].id, since: 1, reg: "NA" })`); // $400/mo
  return x;
};

test('investors only come in from Colocation, and pay 2x yearly revenue per 100%', () => {
  const low = earning(1);
  low.g('A.raise(.05)'); assert.equal(low.g('S.eq?.length || 0'), 0);
  const { g } = earning(2);
  const rev = g('monthlyRev()'), money0 = g('S.money');
  g('A.raise(.05)');
  assert.ok(near(g('S.money') - money0, .05 * 2 * rev * 12));
  assert.ok(near(g('eqPct()'), .05));
});

test('total stake is capped at 40%', () => {
  const { g } = earning(2);
  for (let i = 0; i < 12; i++) g('A.raise(.05)');
  assert.ok(near(g('eqPct()'), .4)); assert.equal(g('S.eq.length'), 8);
});

test('investors take their share of every profitable month, and nothing from a loss', () => {
  const { g } = earning(2);
  g('A.raise(.1)'); g('A.raise(.1)');
  g('S.ledger = { rev: 1000, cost: 400 }'); assert.ok(near(g('investorShare()'), .2 * 600));
  g('S.ledger = { rev: 300, cost: 400 }'); assert.equal(g('investorShare()'), 0);
  g('S.ledger = { rev: 1000, cost: 400 }; S.money = 0; S.history = []; S.contracts = []; monthIncome()');
  assert.ok(near(g('S.ledger.cost'), 400 + .2 * 600 - 0), 'the share is billed in the month: ' + g('S.ledger.cost'));
});

test('a buy-out costs 1.5x what they paid and needs the cash', () => {
  const { g } = earning(2);
  g('A.raise(.05)'); const paid = g('S.eq[0].paid');
  g('S.money = 10'); g('A.buyout(0)'); assert.equal(g('S.eq.length'), 1, 'not enough cash');
  g(`S.money = ${paid * 2}`); g('A.buyout(0)'); assert.equal(g('S.eq.length'), 0); assert.ok(near(g('S.money'), paid * .5));
});

test('the sale needs the top stage and 12 months of accounts, then ends the game with your share', () => {
  const { g } = earning(4);
  g('S.history = []'); assert.equal(g('canSell()'), false);
  g('S.history = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, rev: 100000, cost: 70000, customers: 1 }))');
  assert.equal(g('canSell()'), true);
  assert.equal(g('salePrice()'), 8 * 12 * 30000);
  g('S.eq = [{ pct: .25, paid: 1 }]; S.money = 5000; S.debt = 1000');
  assert.ok(near(g('saleNet()'), 8 * 12 * 30000 * .75 + 5000 - 1000));
  g('A.sell()'); assert.equal(g('S.over'), true); assert.equal(g('S.sold.price'), 2880000);
  assert.match(g('VIEWS.dash()'), /You sold the company for/);
  assert.equal(earning(3).g('canSell()'), false, 'not before the top stage');
});

test('the Finance cards render', () => {
  assert.match(earning(1).g('equityCard()'), /Investors come in at the Colocation stage/);
  assert.match(earning(2).g('equityCard()'), /Sell 5\.0% for/);
  assert.equal(earning(3).g('sellCard()'), '');
  assert.match(earning(4).g('sellCard()'), /Accept the offer/);
});

test('equipment financing: 20% down, the rest over 36 months at 8%, billed monthly', () => {
  const { g } = earning(2);
  assert.equal(g('upCash(1000)'), 1000);
  g('A.finEq()'); assert.ok(near(g('upCash(1000)'), 200));
  const before = g('S.money'), capex = g('S.capex || 0');
  g("addServer(S.locs[0], { kind: 'own', name: 'X', cpu: Object.keys(CPUS)[0], ram: 64, st: 70, sto: 'sata' }, 1000, 'k')");
  assert.ok(near(before - g('S.money'), 200)); assert.ok(near(g('S.capex') - capex, 200), 'only the down payment is written off at once');
  const pay = 800 * (.08 / 12) / (1 - (1 + .08 / 12) ** -36);
  assert.ok(near(g('eqLoanPay()'), pay)); assert.ok(near(g("costs()['Equipment loans']"), pay));
  assert.ok(near(g('eqLoanOwed()'), pay * 36));
  for (let i = 0; i < 35; i++) g('eqLoanMonth()'); assert.equal(g('S.eqLoans.length'), 1);
  g('eqLoanMonth()'); assert.equal(g('S.eqLoans.length'), 0, 'paid off after 36 months');
  g('A.finEq()'); g("addServer(S.locs[0], { kind: 'rent', name: 'R', ram: 8, st: 50, sto: 'hdd' }, 100, 'r')");
  assert.equal(g('S.eqLoans.length'), 0, 'rented servers are never financed');
});

test('an IPO raises 15% of 12x a year\'s profit once, adds a public holder and does not use the investor cap', () => {
  const { g } = earning(4);
  g('S.history = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, rev: 100000, cost: 70000, customers: 1 }))');
  const price = .15 * 12 * 360000;
  assert.ok(near(g('ipoPrice()'), price)); assert.equal(g('canIpo()'), true);
  const m = g('S.money'); g('A.ipo()');
  assert.ok(near(g('S.money') - m, price)); assert.equal(g('canIpo()'), false); g('A.ipo()'); assert.equal(g('S.eq.length'), 1, 'only once');
  assert.ok(near(g('eqPct()'), .15)); assert.equal(g('eqPrivate()'), 0);
  for (let i = 0; i < 12; i++) g('A.raise(.05)'); assert.ok(near(g('eqPrivate()'), .4), 'private investors still reach 40%');
  assert.match(g('equityCard()'), /public/);
  assert.match(g('ipoCard()'), /You are listed/);
  assert.equal(earning(3).g('ipoCard()'), '');
});
