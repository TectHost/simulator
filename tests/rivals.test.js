// Competitor hosts: their prices average to the market price, and the Plans tab lists them cheapest first.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('in every plan the rivals average exactly the market price', () => {
  const { g } = setup('dal', { stage: 1 });
  for (const k of ['bud', 'std', 'bed', 'mod', 'pre', 'net']) {
    const avg = g(`RIVALS.reduce((a, r) => a + rivalPrice(r, '${k}'), 0) / RIVALS.length`);
    assert.ok(Math.abs(avg - g(`marketPrice('${k}')`)) < 1e-9, k);
  }
});

test('the Plans tab lists the rivals cheapest first, after you', () => {
  const { g } = setup('dal', { stage: 1 });
  const html = g('rivalsCard()');
  assert.ok(html.indexOf('(you)') < html.indexOf('PixelHaven'));
  assert.ok(html.indexOf('PixelHaven') < html.indexOf('NodeNook') && html.indexOf('NodeNook') < html.indexOf('StoneStack') && html.indexOf('StoneStack') < html.indexOf('CubeCloud'));
  g("S.plans.bud.price = .5; S.plans.std.price = .5; S.plans.bed.price = .5; S.plans.mod.price = .5; S.plans.pre.price = .5; S.plans.net.price = .5");
  assert.match(g('rivalsCard()'), /cheapest on \d of \d plans/);
});
