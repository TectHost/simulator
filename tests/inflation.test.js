// Inflation on power and rent, the market's plan prices following later, and regional pay.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const near = (a, b) => Math.abs(a - b) < 1e-9;

test('the price level is 1 on day 1 and grows 2.5% a year', () => {
  const { g } = setup('dal');
  g('S.hour = 0'); assert.equal(g('infl()'), 1);
  g('S.hour = 360 * 24'); assert.ok(near(g('infl()'), 1.025));
  g('S.hour = 720 * 24'); assert.ok(near(g('infl()'), 1.025 ** 2));
});

test('power and rent follow it at once, the market price 180 days later', () => {
  const { g } = setup('dal');
  g('S.hour = 0'); const kwh = g('kwhPrice(S.locs[0])'), rent = g('rentMult(S.locs[0])'), mp = g("marketPrice('std')");
  g('S.hour = 360 * 24');
  assert.ok(near(g('kwhPrice(S.locs[0])'), kwh * 1.025));
  assert.ok(near(g('rentMult(S.locs[0])'), rent * 1.025));
  assert.ok(g("marketPrice('std')") < mp * 1.025, 'plan prices have not caught up yet');
  assert.ok(g("marketPrice('std')") > mp, 'but they are moving');
  g('S.hour = (360 + 180) * 24'); assert.ok(near(g("marketPrice('std')") / mp, 1.025));
});

test('staff pay follows the region of the first location', () => {
  const na = setup('dal').g("wage('support')"), eu = setup('lon').g("wage('support')"), br = setup('sao').g("wage('support')");
  assert.ok(near(na, 1500 * 1)); assert.ok(near(eu, 1500 * .95)); assert.ok(near(br, 1500 * .5));
});
