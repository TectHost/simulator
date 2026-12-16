// Launch promotion, annual billing and late-paying contract clients.
const test = require('node:test'), assert = require('node:assert/strict');
const near = (a, b) => Math.abs(a - b) < 1e-9;
const { setup } = require('./load');
const withServer = () => {
  const x = setup('dal', { stage: 1 });
  x.g(`S.servers.push({ id: 77, loc: S.locs[0].id, kind: "rent", mo: 10, ram: 64, used: 0, st: 70, sto: "sata", name: "T #77" })`);
  return x;
};
const cust = (id = 5) => `{ id: ${id}, name: "Bob", cat: "bud", ram: 4, price: 2, sid: 77, loc: S.locs[0].id, since: day(), reg: "NA" }`;

test('the promotion runs 30 days, boosts demand, then waits 90 days', () => {
  const { g } = withServer();
  assert.ok(near(g('promoBoost()'), g('brandMult()')));
  g('A.promo()'); assert.equal(g('promoOn()'), true); assert.ok(near(g('promoBoost()'), 1.4 * g('brandMult()')));
  g('S.hour += 29 * 24'); assert.equal(g('promoOn()'), true);
  g('S.hour += 24'); assert.equal(g('promoOn()'), false);
  const until = g('S.promo.until'); g('A.promo()'); assert.equal(g('S.promo.until'), until, 'cooling down');
  g('S.hour += 61 * 24'); g('A.promo()'); assert.ok(g('S.promo.until') > until);
});

test('a coupon sign-up costs 30% of its first month and churns 1.5x', () => {
  const { g } = withServer();
  g(`A.promo(); var C = ${cust()}; S.customers.push(C); S.ledger.cost = 0; onSignup(C)`);
  assert.equal(g('C.hunt'), 1);
  assert.ok(Math.abs(g('S.ledger.cost') - .3 * 4 * 2) < 1e-9);
  assert.ok(Math.abs(g('churnMod(C)') / g('segChurn(C)') - 1.5) < 1e-9);
});

test('annual billing: a discount in the price, 0.6x churn, and the discount survives a reprice', () => {
  const { g } = withServer();
  g('S.annual = .15; S.plans.bud.price = 2');
  let n = 0;
  for (let i = 0; i < 100; i++) { g(`var C = ${cust(i + 100)}; onSignup(C)`); if (g('C.ann')) { n++; assert.ok(Math.abs(g('C.price') - 1.7) < 1e-9); assert.ok(Math.abs(g('churnMod(C)') / g('segChurn(C)') - .6) < 1e-9); } }
  assert.ok(n > 40 && n < 80, `about 60% take it: ${n}`);
  g(`var A1 = ${cust(1)}; A1.ann = .15; A1.price = 1.7; S.customers.push(A1)`);
  g('reprice()'); assert.ok(Math.abs(g('A1.price') - 1.7) < 1e-9, 'unchanged when the plan did not move');
});

test('with annual billing off nobody is affected', () => {
  const { g } = withServer();
  for (let i = 0; i < 30; i++) { g(`var C = ${cust(i + 200)}; onSignup(C)`); assert.equal(g('C.ann'), undefined); }
});

test('contract clients: a few invoices arrive a month late, a few go unpaid and can be sent to collections', () => {
  const { g } = withServer();
  g('S.money = 0; S.contracts = []; for (let i = 0; i < 4000; i++) S.contracts.push({ id: 1000 + i, client: "C" + i, ram: 10, price: 2 })');
  g('S.ledger = { rev: 0, cost: 0 }; monthIncome()');
  const late = g('S.late'), bad = g('S.unpaid.length');
  assert.ok(late > 4000 * .03 * 20 && late < 4000 * .08 * 20, 'about 5% late: ' + late);
  assert.ok(bad > 4000 * .002 && bad < 4000 * .009, 'about 0.5% unpaid: ' + bad);
  assert.ok(Math.abs(g('S.ledger.rev') + late + bad * 20) < 1e-6, 'revenue is reduced by exactly what is late or unpaid');
  g('S.late = 0'); g('S.contracts = []; S.ledger = { rev: 0, cost: 0 }; monthIncome()');
  const id = g('S.unpaid[0].id'); g(`S.ledger.rev = 0; A.collect(${id})`);
  assert.ok(Math.abs(g('S.ledger.rev') - 20 * .5 * .8) < 1e-9);
  assert.equal(g('S.unpaid.length'), bad - 1);
});

test('an invoice that was late shows up in the next month\'s revenue', () => {
  const { g } = withServer();
  g('S.money = 0; S.late = 50; S.contracts = []; S.ledger = { rev: 0, cost: 0 }; monthIncome()');
  assert.equal(g('S.ledger.rev'), 50); assert.equal(g('S.late'), 0);
});

test('the cards render', () => {
  const { g } = withServer();
  assert.match(g('billingCard()'), /Start discount[\s\S]*Annual billing/);
  g("S.unpaid = [{ id: 9, client: 'Acme', amt: 40 }]");
  assert.match(g('unpaidCard()'), /Acme[\s\S]*Collections/);
});
