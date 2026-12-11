// Transit tab: one company policy for every PoP, custom PoPs, one-click transit top-ups.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('the policy turns selling on at every PoP without custom settings', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  g("A.sel('ams'); A.open(facilitiesIn('ams')[0][0])");
  assert.equal(g('S.locs.some(l => tsCfg(l).on)'), false, 'off by default');
  g("A.tsSet('co:on'); A.tsSet('co:pct:10')");
  assert.ok(g('S.locs.every(l => tsCfg(l).on === tsHubBldg(l) && tsCfg(l).pct === 110)'), 'on at hubs only');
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
  assert.match(g('VIEWS.transit()'), /If .* fails/);
  g(`A.trPick('${cid}')`);
  const html = g("$('#modal').innerHTML");
  assert.match(html, /Carriers in/, 'opens a dialog');
  assert.doesNotMatch(g('VIEWS.transit()'), /Carriers in/, 'not under the table any more');
  const k = g('cheapest(FAC[S.locs[0].fac].carriers.filter(k => !CARRIERS[k].stage), k => trMo(S.locs[0], k) / CARRIERS[k].gbps).at(-1)');
  assert.notEqual(k, g('bestTr(S.locs[0])'));
  assert.ok(html.includes(`data-arg="${k},1"`), 'a pricier carrier can be added too');
  g(`A.tr('${k},1'); render()`);
  assert.equal(g(`S.locs[0].tr['${k}']`), 1);
  assert.match(g("$('#modal .dlg-body').innerHTML"), new RegExp(`data-arg="${k},-1" class="" >`), 'the dialog redraws: its - button is enabled now');
});

test('long lists are split into pages', () => {
  const { g } = setup('fra', { stage: 4 });
  g("for (let i = 0; i < 60; i++) tsAdd(S.locs[0], 'isp', 'N' + i, 1, .2, 12, .5)");
  const p1 = g('VIEWS.transit()');
  assert.match(p1, /Page 1 of 3/);
  g("A.page('tsbuy:2')");
  assert.match(g('VIEWS.transit()'), /Page 3 of 3 · 51-60 of 60/);
  g("A.page('tsbuy:9')");
  assert.match(g('VIEWS.transit()'), /Page 3 of 3/, 'out of range pages clamp');
});

test('the policy sells from carrier hotels only; a budget colo sells when turned on there, and every PoP shows its profit', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  const open = (c, type) => g(`A.sel('${c}'); A.open(Object.keys(FAC).find(f => FAC[f].city === '${c}' && FAC[f].type === '${type}'))`);
  open('ams', 'hotel'); open('lon', 'budget');
  g("A.tsSet('co:on'); H = locIn('ams'); B = locIn('lon')");
  assert.equal(g('tsCfg(H).on'), true);
  assert.equal(g('tsCfg(B).on'), false, 'budget colo stays off');
  assert.equal(g('tsCostMo(B)'), 0, 'and pays no edge routers');
  g("A.sel('lon'); A.tsSet('pop:on')");
  assert.equal(g('tsCfg(B).on'), true, 'turned on in its Sell tab');
  g("tsAdd(H, 'isp', 'X Net', 1, .3, 12, .5)");
  assert.ok(Math.abs(g('tsProfit(H)') - g('tsRev(H) - tsCostMo(H) - .5 * tsCostG(H)')) < 1e-9);
  assert.match(g('VIEWS.transit()'), /Profit/);
});
