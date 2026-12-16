// Backup add-on: flat monthly fee per customer, only while a backup service runs; costs per GB of the customer's RAM.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const withCustomer = (backups = 1) => {
  const game = setup('dal', { stage: 1 });
  game.g(`S.backups = ${backups}; S.servers.push({ id: 77, loc: S.locs[0].id, kind: "rent", mo: 10, ram: 16, used: 4, st: 70, sto: "sata", name: "T #77" });
    S.customers.push({ id: 78, cat: "bud", ram: 4, price: 2, sid: 77, loc: S.locs[0].id, since: 1 })`);
  return game;
};

test('the price moves in steps inside its limits and the switch toggles selling', () => {
  const { g } = setup('dal');
  g("A.bkAddon('on')"); assert.equal(g('S.bkAddon.on'), true);
  g("A.bkAddon('on')"); assert.equal(g('S.bkAddon.on'), false);
  for (let i = 0; i < 40; i++) g("A.bkAddon('0.25')");
  assert.equal(g('S.bkAddon.price'), 6);
  for (let i = 0; i < 40; i++) g("A.bkAddon('-0.25')");
  assert.equal(g('S.bkAddon.price'), .5);
});

test('it sells only while selling is on and a backup service runs', () => {
  const { g } = withCustomer(0);
  g("A.bkAddon('on'); Math.random = () => 0"); // 0 always signs
  assert.equal(g('bkOn()'), false, 'no backups, no add-on');
  g('S.backups = 1'); assert.equal(g('bkOn()'), true);
  g("var C = S.customers[0]; bkSign(C)");
  assert.equal(g('C.bk'), 1.5);
});

test('revenue and cost follow the customers who bought it, and stop without backups', () => {
  const { g } = withCustomer(1);
  g('S.customers[0].bk = 1.5');
  assert.equal(g('bkRev()'), 1.5);
  assert.equal(g("revenues()['Backup add-ons']"), 1.5);
  assert.ok(Math.abs(g('bkCostAt(S.locs[0])') - 4 * .08) < 1e-9);
  assert.equal(g('revAt(S.locs[0])'), g('S.customers[0].ram * S.customers[0].price') + 1.5);
  g('S.backups = 0');
  assert.equal(g('bkRev()'), 0);
  assert.equal(g('bkCostAt(S.locs[0])'), 0);
});

test('a cheaper price sells to more customers, a dearer one to fewer', () => {
  const { g } = withCustomer(1);
  g("A.bkAddon('on')");
  const base = g('bkTake()');
  assert.ok(Math.abs(base - .15) < 1e-9);
  g("A.bkAddon('-0.5')"); assert.ok(g('bkTake()') > base);
  g("A.bkAddon('2')"); assert.ok(g('bkTake()') < base);
});

test('the Services card explains itself without backups and offers the switch with them', () => {
  assert.match(withCustomer(0).g('bkCard()'), /Turn one on in Infrastructure, Backups/);
  assert.match(withCustomer(1).g('bkCard()'), /Start selling/);
});
