// Company-wide IP transit sales (Transit tab): one policy for every PoP, custom PoPs, one-click transit top-ups.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('the policy sells at every PoP, keeping a share of transit free', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  g("A.sel('ams'); A.open(facilitiesIn('ams')[0][0])");
  g('S.locs.forEach(l => { for (let i = 0; i < 4; i++) A.trBest(l.id); })');
  assert.equal(g('tsCfg(S.locs[0]).cap'), 0, 'off by default');
  g('A.tsOn()');
  for (const i of [0, 1]) {
    const cap = g(`tsCfg(S.locs[${i}]).cap`), bw = g(`bwCap(S.locs[${i}])`);
    assert.ok(cap > 0 && cap <= bw * .7, `PoP ${i}: cap ${cap} of ${bw} Gbps`);
  }
  g("Math.random = () => 0");
  for (let d = 0; d < 30; d++) g('tsDaily()');
  for (const i of [0, 1]) {
    const l = `S.locs[${i}]`;
    assert.ok(g(`tsSold(${l})`) > 0, 'buyers at every PoP');
    assert.ok(g(`bwUsed(${l})`) <= g(`bwCap(${l})`) * .7 + 1e-9, 'keeps 30% free');
  }
  assert.match(g('VIEWS.transit()'), /On at every PoP/);
  assert.match(g('S.stage = 3, VIEWS.transit()'), /Unlocks at/);
});

test('price follows each local market and custom PoPs can go back to the policy', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  g('A.tsOn(); A.tsPct(10)');
  const l = 'S.locs[0]';
  assert.ok(Math.abs(g(`tsCfg(${l}).price`) - g(`tsMarket(${l})`) * 1.1) < .006);
  g("A.sel(city(S.locs[0].city).id); A.tsCap('5')");
  assert.ok(g(`!!${l}.ts`), 'changing the Sell tab makes it custom');
  g('A.tsAllPolicy()');
  assert.equal(g(`${l}.ts`), undefined);
});

test('adding transit picks the lowest $/Gbps carrier on site', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  const k = g('bestTr(S.locs[0])'), bw = g('bwCap(S.locs[0])');
  g('A.trBest(S.locs[0].id)');
  assert.equal(g('bwCap(S.locs[0])'), bw + g(`CARRIERS['${k}'].gbps`));
  assert.ok(g(`FAC[S.locs[0].fac].carriers.every(c => (CARRIERS[c].stage ?? 0) > S.stage || trMo(S.locs[0], c) / CARRIERS[c].gbps >= trMo(S.locs[0], '${k}') / CARRIERS['${k}'].gbps)`));
});
