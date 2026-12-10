// Transit tab: one company policy for every PoP, custom PoPs, one-click transit top-ups.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('the policy turns selling on at every PoP without custom settings', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  g("A.sel('ams'); A.open(facilitiesIn('ams')[0][0])");
  assert.equal(g('S.locs.some(l => tsCfg(l).on)'), false, 'off by default');
  g("A.tsSet('co:on'); A.tsSet('co:pct:10')");
  assert.ok(g('S.locs.every(l => tsCfg(l).on && tsCfg(l).pct === 110)'));
  assert.ok(Math.abs(g('tsOffer(S.locs[0], 10)') - g('tsMarket(S.locs[0], 10)') * 1.1) < 1e-12);
  g("A.sel(city(S.locs[0].city).id); A.tsSet('pop:keep:5')");
  assert.ok(g('!!S.locs[0].ts'), 'changing the Sell tab makes it custom');
  assert.match(g('VIEWS.transit()'), /Use the policy everywhere/);
  g('A.tsAllPolicy()');
  assert.equal(g('S.locs[0].ts'), undefined);
  assert.match(g('S.stage = 3, VIEWS.transit()'), /Unlocks at/);
});

test('buyer interest needs upstream carriers and prefers carrier hotels', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  assert.equal(g('tsDraw(S.locs[0])'), 0, 'no paid carrier: nobody buys');
  g("A.sel('fra'); A.tr(FAC[S.locs[0].fac].carriers[0] + ',1')");
  assert.ok(g('tsDraw(S.locs[0])') > 0);
  assert.ok(g('TS_FAC.hotel > TS_FAC.green && TS_FAC.green > TS_FAC.budget'));
});

test('adding transit picks the lowest $/Gbps carrier on site', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  const k = g('bestTr(S.locs[0])'), bw = g('bwCap(S.locs[0])');
  g('A.trBest(S.locs[0].id)');
  assert.equal(g('bwCap(S.locs[0])'), bw + g(`CARRIERS['${k}'].gbps`));
});

test('the Transit tab lists every carrier of a PoP, not only the cheapest', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  const cid = g('S.locs[0].city');
  g(`A.trPick('${cid}')`);
  const html = g('VIEWS.transit()');
  assert.match(html, /Carriers in/);
  assert.match(html, /If .* fails/);
  const k = g('cheapest(FAC[S.locs[0].fac].carriers.filter(k => !CARRIERS[k].stage), k => trMo(S.locs[0], k) / CARRIERS[k].gbps).at(-1)');
  assert.notEqual(k, g('bestTr(S.locs[0])'));
  assert.ok(html.includes(`data-arg="${k},1"`), 'a pricier carrier can be added too');
  g(`A.tr('${k},1')`);
  assert.equal(g(`S.locs[0].tr['${k}']`), 1);
});
