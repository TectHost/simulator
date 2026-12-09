// Tier 2 carrier: selling IP transit.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('the Sell tab is locked until Tier 2 Carrier', () => {
  const { g } = setup('fra', { stage: 3, money: 5e6 });
  assert.match(g('sellPane(S.locs[0])'), /Unlocks at/);
  assert.equal(g('STAGES[4].name'), 'Tier 2 Carrier');
});

test('buyers reserve transit, pay per Mbps and never exceed your cap or spare transit', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  g("FAC[S.locs[0].fac].carriers.push('he'); A.sel('fra'); A.tr('he,4')");
  g('Math.random = () => 0'); // always sign, never churn
  g('tsDaily()');
  assert.equal(g('S.tsales.length'), 0, 'nothing is sold while the cap is 0');
  g("A.tsCap('10')");
  const spare = g('bwCap(S.locs[0]) - bwUsed(S.locs[0])');
  for (let i = 0; i < 20; i++) g('tsDaily()');
  const sold = g('tsSold(S.locs[0])');
  assert.ok(sold > 0 && sold <= 10 && sold <= spare, `sold ${sold} Gbps`);
  assert.equal(g('bwUsed(S.locs[0])'), g('sum(custAt(S.locs[0]), c => c.ram) * GBPS_PER_GB + tsSold(S.locs[0])'));
  assert.equal(g('tsRev(S.locs[0])'), sold * 1000 * g('tsCfg(S.locs[0]).price'));
  assert.equal(g('monthlyRev()'), g('tsRev(S.locs[0])'));
  assert.match(g('sellPane(S.locs[0])'), /Sold<\/td><td>\d+ Gbps/);
});

test('a price above the market scares buyers away', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  g("FAC[S.locs[0].fac].carriers.push('he'); A.sel('fra'); A.tr('he,4'); A.tsCap('10'); A.tsPrice('-.01')");
  assert.ok(g('tsCfg(S.locs[0]).price') < g('tsMarket(S.locs[0])'));
  g("S.tsales.push({ loc: S.locs[0].id, name: 'X Networks', gbps: 1 }); S.locs[0].ts.price = tsMarket(S.locs[0]) * 5; Math.random = () => .5; tsDaily()");
  assert.equal(g('S.tsales.length'), 0, 'at 5x market the churn chance is above 100% a day');
});
