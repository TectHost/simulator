// Churn and price changes for existing customers.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

const withCustomers = () => {
  const game = setup('fra', { stage: 1 });
  game.g('A.resell(pickResell(32)); Math.random = () => 0; for (let i = 0; i < 6; i++) newCustomer(); Math.random = () => .99; S.customers.forEach(c => c.cat = "bud")');
  return game;
};

test('cheaper and long-time customers churn less', () => {
  const { g } = withCustomers();
  const base = g('churnChance(S.customers[0])');
  assert.ok(g('S.customers[0].price = marketPrice("bud") * .8; churnChance(S.customers[0])') < base);
  assert.ok(g('S.customers[0].price = marketPrice("bud") * 1.2; churnChance(S.customers[0])') > base);
  const fresh = g('churnChance(S.customers[0])');
  assert.ok(g('S.hour = 24 * 400; churnChance(S.customers[0])') < fresh, 'loyal after six months');
});

test('a price rise reaches customers at month end and some leave', () => {
  const { g } = withCustomers();
  g('S.customers.forEach(c => c.price = S.plans.bud.price = marketPrice("bud"))');
  g('S.plans.bud.price *= 1.3');
  const chance = g('hikeChance(S.customers[0])');
  assert.ok(chance > .2 && chance < .9, `30% rise above market: ${chance}`);
  assert.match(g('VIEWS.plans()'), /may leave at month end/);
  g('S.customers[0].contract = 1; Math.random = () => 0; reprice()');
  assert.equal(g('S.customers.length'), 1, 'everyone but the contract client left on a worst-case roll');
  assert.equal(g('S.servers[0].used'), g('S.customers[0].ram'), 'RAM freed for the leavers');
});

test('stayers pay the new price; a price drop costs nobody', () => {
  const { g } = withCustomers();
  g('S.plans.bud.price = +(S.plans.bud.price + .5).toFixed(2); Math.random = () => .99; reprice()');
  assert.ok(g('S.customers.every(c => c.price === S.plans.bud.price)'));
  const n = g('S.customers.length');
  g('S.plans.bud.price = +(S.plans.bud.price - 1).toFixed(2); Math.random = () => 0; reprice()');
  assert.equal(g('S.customers.length'), n);
  assert.ok(g('S.customers.every(c => c.price === S.plans.bud.price)'));
});
