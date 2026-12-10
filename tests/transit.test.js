// Tier 2 carrier: selling IP transit on contracts, billed at the 95th percentile.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
// a Frankfurt PoP with 3 paid carriers, so buyers are interested
const ready = g => g("FAC[S.locs[0].fac].carriers.push('he', 'ix', 'cheap'); A.sel('fra'); A.tr('he,4'); A.tr('ix,4'); A.tr('cheap,1'); var L = S.locs[0]");

test('the Sell tab is locked until Tier 2 Carrier', () => {
  const { g } = setup('fra', { stage: 3, money: 5e6 });
  assert.match(g('sellPane(S.locs[0])'), /Unlocks at/);
  assert.equal(g('STAGES[4].name'), 'Tier 2 Carrier');
});

test('bigger commits pay less per Mbps, but never less than local transit costs', () => {
  const { g } = setup('fra', { stage: 4 });
  g("var H = { id: 99, city: 'fra', fac: facOfType('fra', 'hotel'), tr: {}, racks: 0 }");
  const p = [1, 10, 100].map(n => g(`tsMarket(H, ${n})`));
  assert.ok(p[0] > p[1] && p[1] > p[2]);
  assert.ok(Math.abs(p[1] / p[0] - 10 ** -.35) < 1e-9);
  assert.ok(Math.abs(p[2] - g('tsWholesale(H) * TS_FLOOR')) < 1e-9, '100G sits on the floor');
  // a budget colo with only 1G carriers: the floor sets the price at every size
  assert.ok(g('[1, 10, 100].every(n => tsMarket(S.locs[0], n) >= tsWholesale(S.locs[0]) * TS_FLOOR - 1e-12)'));
  // no cap on the city index: Seoul prices follow its expensive transit
  g("var K = { id: 98, city: 'sel', fac: facOfType('sel', 'hotel'), tr: {}, racks: 0 }");
  assert.ok(g('tsMarket(K, 1)') > g('TS_BASE * 3'));
});

test('at the market price a typical buyer of any size makes money, and the Sell tab shows it', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  g("A.sel('dal'); A.open(facOfType('dal', 'hotel')); var H = S.locs[1]; H.tr[bestTr(H)] = 20");
  for (const n of [1, 10, 40, 100]) assert.ok(g(`tsMargin(H, ${n}, tsMarket(H, ${n}), .7)`) > 0, `${n} Gbps`);
  assert.ok(g('tsMargin(H, 100, tsMarket(H, 100) * .5, .9)') < 0, 'a deep discount on a heavy user loses money');
  g("A.sel('dal'); A.tsSet('pop:max:-1'); A.tsSet('pop:max:-1')");
  assert.equal(g('tsCfg(H).max'), 20);
  assert.match(g('sellPane(H)'), /Profit per buyer/);
  assert.match(g('sellPane(H)'), /Biggest commit that signs by itself/);
});

test('buyers sign on terms, their 95th percentile counts as traffic and stays under the headroom', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  ready(g);
  g('Math.random = () => 0'); // always sign
  g("A.tsSet('pop:on')");
  for (let i = 0; i < 40; i++) g('tsDaily()');
  const n = g('tsBuyers(L).length');
  assert.ok(n > 0, 'buyers signed');
  assert.ok(g('bwUsed(L)') <= g('bwCap(L)') * (1 - g('tsCfg(L).keep') / 100) + 1e-9, 'never past the headroom');
  assert.ok(g('tsSold(L)') > g('tsUse(L)'), 'commits are bigger than traffic: overselling is normal');
  assert.equal(g('bwUsed(L)'), g('sum(custAt(L), c => c.ram) * GBPS_PER_GB + tsUse(L)'));
  assert.equal(g('monthlyRev()'), g('tsRev(L)'));
  assert.ok(g('S.tsales.every(s => s.until > day() && [12, 24, 36].includes(s.months))'));
  assert.ok(g("S.mail.some(m => /New transit customer/.test(m.subject))"), 'each sign-up sends an email');
});

test('when selling is off, buyers ask in the Inbox and accepting signs them', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  ready(g);
  g('Math.random = () => 0');
  g('tsDaily()');
  assert.equal(g('S.tsales.length'), 0);
  const id = g('S.mail.find(m => m.deal?.tr).id');
  assert.ok(g(`dealCheck(findMail(${id}).deal).ok`));
  g(`A.accept(${id})`);
  assert.equal(g('S.tsales.length'), 1);
  assert.equal(g(`findMail(${id}).deal.status`), 'won');
});

test('outages give SLA credits, and chronic ones lose the buyer', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  ready(g);
  g("tsAdd(L, 'isp', 'X Net', 5, .2, 12, .5)");
  const bill = g('tsBill(S.tsales[0])'), cost = g('S.ledger.cost');
  g('slaBreach(L)');
  assert.ok(Math.abs(g('S.ledger.cost') - cost - bill * .1) < 1e-9);
  g('slaBreach(L); slaBreach(L)');
  assert.equal(g('S.tsales.length'), 0);
});

test('at the end of the term buyers renew at your price, or leave if it is too high', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  ready(g);
  g("tsAdd(L, 'isp', 'A Net', 5, .2, 12, .95); S.tsales[0].until = day(); Math.random = () => .5; tsDaily()");
  assert.equal(g('S.tsales.length'), 1, 'renewed');
  assert.equal(g('S.tsales[0].gbps'), 10, 'traffic outgrew the commit: upgraded');
  g("A.tsSet('pop:pct:200'); tsAdd(L, 'host', 'B Cloud', 5, .2, 12, .4); S.tsales[1].until = day(); tsDaily()");
  assert.ok(!g("S.tsales.some(s => s.name === 'B Cloud')"), 'a price-hungry host leaves at 2x market');
});

test('old saves keep their buyers on running terms', () => {
  const { g } = setup('fra', { stage: 4 });
  g("S.locs[0].ts = { cap: 10, price: .25 }; S.tsales = [{ loc: S.locs[0].id, name: 'Old Net', gbps: 2 }]; tsMigrate()");
  assert.equal(g('S.tsales[0].price'), .25);
  assert.ok(g('S.tsales[0].until > day()'));
  assert.equal(g('S.locs[0].ts.on'), true);
  assert.ok(g('S.locs[0].ts.pct') >= 50);
});

test('the transit market is shared: more PoPs widen your reach but do not multiply buyers', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  ready(g);
  const one = g('Math.sqrt(tsDraw(L))');
  g("A.sel('ams'); A.open(facilitiesIn('ams').find(([, F]) => F.type === 'hotel')[0]); var M = locIn('ams'); M.tr = { ...L.tr }");
  const two = g('Math.sqrt(tsDraw(L) + tsDraw(M))');
  assert.ok(two > one && two < one + g('Math.sqrt(tsDraw(M))') - .1, 'two PoPs draw more buyers than one, but less than two separate markets');
  g('S.tsFrom = day()');
  assert.equal(g('tsBrand()'), .4, 'a new carrier starts at 40% of the buyers');
  g('S.tsFrom = day() - TS_BRAND');
  assert.equal(g('tsBrand()'), 1);
});

test('selling transit has carrier costs: edge routers per PoP and a port per buyer', () => {
  const { g } = setup('fra', { stage: 4, money: 5e6 });
  ready(g);
  assert.equal(g('tsCostMo(L)'), 0, 'nothing while you do not sell');
  g("A.tsSet('pop:on')");
  assert.equal(g('tsCostMo(L)'), g('TS_POP_MO'));
  g("tsAdd(L, 'isp', 'X Net', 10, .15, 12, .5)");
  assert.equal(g('tsCostMo(L)'), g('TS_POP_MO + TS_PORT[10]'));
  assert.equal(g("locCosts(L)['Carrier ops']"), g('tsCostMo(L)'));
});
