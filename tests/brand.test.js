// Brand, viral complaints and PR, stranded customers, green premium, market share, construction.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

test('brand grows slowly with age, marketing and customers, and moves sign-ups between -2% and +6%', () => {
  const { g } = setup('dal');
  assert.equal(g('brandNow()'), 20); assert.equal(g('brandMult()'), .98, 'clamped at the start');
  g('S.hour = 24 * 360; S.mkt.forum = 1; S.mkt.lists = 1; S.customers = Array.from({ length: 2000 }, (_, i) => ({ id: i, ram: 1, price: 1 }))');
  for (let i = 0; i < 400; i++) g('extraDaily()');
  assert.ok(near(g('brandNow()'), 20 + 36 + 16 + 25, .5), 'about 97 at the target');
  assert.ok(near(g('brandMult()'), 1.0555, 1e-3)); assert.ok(g('brandCushion()') > .2 && g('brandCushion()') <= .25);
  g('S.brand = 1000'); assert.equal(g('brandMult()'), 1.06);
});

test('brand soaks up part of an outage\'s reputation loss', () => {
  const { g } = setup('dal'); g('S.brand = 0; S.rep = 60; hitRep(10, "x")'); const low = g('S.rep');
  g('S.brand = 100; S.rep = 60; hitRep(10, "x")'); assert.ok(g('S.rep') > low, 'with a strong brand the same outage costs less');
});

test('a fall of 8 reputation points in a week starts a viral complaint; PR ends it and costs $3 a customer between $500 and $5,000', () => {
  const { g } = setup('dal', { money: 20000 });
  g('S.money = 20000; S.rep = 70'); for (let i = 0; i < 8; i++) g('extraDaily()');
  assert.equal(g('viralOn()'), false);
  g('S.rep = 60'); g('extraDaily()'); assert.equal(g('viralOn()'), true); assert.equal(g('viralMult()'), .85);
  assert.equal(g('prCost()'), 500); g('S.customers = Array.from({ length: 1000 }, (_, i) => ({ id: i }))'); assert.equal(g('prCost()'), 3000);
  g('S.customers = Array.from({ length: 5000 }, (_, i) => ({ id: i }))'); assert.equal(g('prCost()'), 5000);
  const m = g('S.money'); g('A.pr()'); assert.equal(g('viralOn()'), false); assert.equal(m - g('S.money'), 5000);
  g('S.rep = 40'); g('extraDaily()'); assert.equal(g('viralOn()'), false, 'a cool-down of 60 days stops back-to-back complaints');
});

test('a closing rival offers 30-70 customers you can take for $15 each; they arrive over 30 days', () => {
  const { g } = setup('dal', { stage: 1 });
  g("S.money = 20000; S.rescue = { name: 'PixelHaven Hosting', n: 40, until: day() + 30, left: 0 }");
  assert.equal(g('rescueOpen()'), true); const m = g('S.money'); g('A.rescue()');
  assert.equal(m - g('S.money'), 600); assert.equal(g('S.rescue.left'), 40); assert.equal(g('rescueOpen()'), false);
  for (let i = 0; i < 30; i++) g('extraDaily()'); assert.equal(g('S.rescue.left'), 0); assert.ok(g('S.rescue.done'));
});

test('business customers at a green campus pay 5% more, and the market share shows rank among the named hosts', () => {
  const { g } = setup('dal');
  g("S.locs[0].fac = Object.keys(FAC).find(k => FAC[k].type === 'green' && FAC[k].city === S.locs[0].city) || S.locs[0].fac");
  const green = g("FAC[S.locs[0].fac].type === 'green'");
  const c = g("var C = { id: 9, cat: 'std', ram: 4, price: 5, reg: 'NA', loc: S.locs[0].id, seg: 'biz' }; greenMult(C)");
  assert.equal(c, green ? 1.05 : 1); assert.equal(g("greenMult({ seg: 'hobby', loc: S.locs[0].id })"), 1);
  assert.ok(g('marketShare()') < .001); assert.equal(g('marketRank()'), 5);
  g('S.servers.push({ id: 5, loc: S.locs[0].id, kind: "rent", ram: 200000, used: 200000 })'); assert.equal(g('marketRank()'), 1, '200k GB of 1.2M is 16.7%, above the largest named host');
});

test('an own building takes 300 days times the city permit factor, blocks racks and servers, and the bill overruns', () => {
  const { g } = setup('dal', { stage: 3, money: 5e6 });
  g("S.money = 5e6; S.sel = 'kc'; A.open('kc-own')");
  const l = g('S.locs.find(x => x.fac === "kc-own")'); assert.ok(l, 'opened');
  assert.equal(g('S.locs.find(x => x.fac === "kc-own").built'), g('day()') + 180, 'Kansas City: permits take 0.6x');
  assert.equal(g('building(S.locs.find(x => x.fac === "kc-own"))'), true);
  g('S.at = S.locs.find(x => x.fac === "kc-own").id'); g('A.rack(1)'); assert.equal(g('S.locs.find(x => x.fac === "kc-own").racks'), 0, 'no racks yet');
  const over = g('S.locs.find(x => x.fac === "kc-own").over'); assert.ok(over >= 0 && over <= .2 * g("openCost(FAC['kc-own'], city('kc'))"));
  g('S.hour = 24 * 200'); const m = g('S.money'); g('buildDaily()'); assert.equal(m - g('S.money'), over); assert.equal(g('building(S.locs.find(x => x.fac === "kc-own"))'), false);
  assert.equal(g("PERMIT.lon"), 1.5);
});

test('the Dashboard card shows brand, share and a closing rival', () => {
  const { g } = setup('dal');
  assert.match(g('brandCard()'), /Brand 20/);
  g("S.rescue = { name: 'NodeNook Hosting', n: 30, until: day() + 20, left: 0 }"); assert.match(g('brandCard()'), /NodeNook Hosting<\/b> is closing/);
});
