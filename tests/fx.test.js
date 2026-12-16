// Tax compliance per active region, and currencies that wander against the dollar.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const near = (a, b) => Math.abs(a - b) < 1e-9;

test('an accountant is paid for every region whose customers pay more than $2,000 a month', () => {
  const { g } = setup('dal');
  g("S.customers = [{ id: 1, reg: 'NA', ram: 100, price: 10 }, { id: 2, reg: 'EU', ram: 100, price: 25 }, { id: 3, reg: 'AS', ram: 10, price: 5 }]");
  assert.equal(g('complianceCost()'), 25, 'NA pays $1,000 and AS $50: only EU ($2,500) is over');
  g("S.customers.push({ id: 4, reg: 'NA', ram: 100, price: 11 })"); assert.equal(g('complianceCost()'), 50);
  assert.equal(g("costs()['Tax compliance']"), 50);
});

test('currencies start at 1, stay inside their limits for years and never move NA', () => {
  const { g } = setup('lon');
  assert.equal(g("fxOf('EU')"), 1);
  for (let m = 1; m <= 240; m++) { g(`S.hour = ${m} * 720; fxMonth()`); for (const r of ['EU', 'AS', 'SA', 'OC', 'AF']) { const f = g(`fxOf('${r}')`); assert.ok(f >= .75 && f <= 1.3, `${r} ${f}`); } }
  assert.equal(g("fxOf('NA')"), 1);
  assert.notEqual(g("fxOf('EU')"), 1, 'it moved');
});

test('the same month always gives the same currency move (no random numbers)', () => {
  const run = () => { const { g } = setup('lon'); for (let m = 1; m <= 12; m++) g(`S.hour = ${m} * 720; fxMonth()`); return g("JSON.stringify(S.fx)"); };
  assert.equal(run(), run());
});

test('power and rent follow the local currency', () => {
  const { g } = setup('lon');
  const kwh = g('kwhPrice(S.locs[0])'), rent = g('rentMult(S.locs[0])');
  g("S.fx = { EU: 1.1 }");
  assert.ok(near(g('kwhPrice(S.locs[0])'), kwh * 1.1)); assert.ok(near(g('rentMult(S.locs[0])'), rent * 1.1));
});
