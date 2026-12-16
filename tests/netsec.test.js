// RPKI, BGP router limits, hosted-customer abuse, IPv6 adoption, CDN offload and maintenance windows.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const bgpSetup = () => { const game = setup('dal', { stage: 2 }); game.g(`S.asn = { rir: 'arin', ready: 0 }; S.locs[0].tr = { [Object.keys(CARRIERS)[0]]: 1 }`); return game; };

test('RPKI needs an ASN, takes its setup days, then adds to the route leak guard', () => {
  const { g } = setup('dal', { stage: 2 });
  g('A.rpki()'); assert.equal(g('S.rpki'), undefined, 'no ASN, no signing');
  g(`S.asn = { rir: 'arin', ready: 0 }; S.locs[0].red = 0`);
  const base = g('guardOf(S.locs[0], INCIDENTS.leak)');
  g('A.rpki()'); assert.equal(g('S.rpki'), g('day()') + 14);
  assert.equal(g('guardOf(S.locs[0], INCIDENTS.leak)'), base, 'not live yet');
  g('S.hour += 24 * 14');
  const live = g('guardOf(S.locs[0], INCIDENTS.leak)');
  assert.ok(Math.abs(live - (1 - (1 - base) * .15)) < 1e-9);
  assert.equal(g('guardOf(S.locs[0], INCIDENTS.power)'), g('GUARDS.red(S.locs[0])'), 'other causes are untouched');
});

test('a small edge router cannot hold the full table of a BGP location and crashes it; a core router can, for a while', () => {
  const { g } = bgpSetup();
  assert.ok(g('rtShort(S.locs[0])'));
  g('Math.random = () => 0; routerDaily()'); assert.ok(g('S.locs[0].dh') > 0, 'offline for hours');
  g(`A.router(S.locs[0].id + ',1')`); assert.ok(!g('rtShort(S.locs[0])'));
  assert.equal(g('routerMo()'), 220); assert.equal(g("trafficCosts()['BGP routers']"), 220);
  g('S.hour = 24 * 360 * 4'); assert.ok(g('rtShort(S.locs[0])'), 'the table outgrew it');
  g(`A.router(S.locs[0].id + ',2')`); assert.ok(!g('rtShort(S.locs[0])'));
  g('S.hour = 24 * 360 * 60'); assert.ok(!g('rtShort(S.locs[0])'), 'the best router always holds the table');
  g('S.locs[0].tr = {}'); g(`A.router(S.locs[0].id + ',0')`); assert.ok(!g('rtShort(S.locs[0])'), 'no BGP, no table');
});

test('abuse reports suspend hosted customers; an abuse analyst costs far less reputation', () => {
  const run = desk => {
    const { g } = setup('dal');
    g(`S.staff.abuse = ${desk}; S.customers = [1, 2, 3].map(i => ({ id: i, name: 'c' + i, cat: 'bud', ram: 4, price: 1, sid: 0, since: 1 })); S.customers.push({ id: 9, name: 'k', cat: 'bud', ram: 4, price: 1, sid: 0, contract: 1 });
      Math.random = () => 0; abuseNetDaily()`);
    return { left: g('S.customers.length'), ab: g('S.ab'), hit: g('abuseHit()'), n: g('S.abN') };
  };
  const a = run(0), b = run(1);
  assert.equal(a.left, 1, 'contract clients are exempt'); assert.equal(a.n, 3);
  assert.ok(a.ab > b.ab * 4 && a.hit > b.hit && a.hit <= 3);
});

test('the abuse score fades and the IPv6 bonus rises with adoption', () => {
  const { g } = setup('dal');
  g('S.ab = 10; abuseNetDaily()'); assert.ok(Math.abs(g('S.ab') - 9.6) < 1e-9);
  assert.ok(Math.abs(g('v6Adopt()') - 1) < 1e-9);
  g('S.hour = 24 * 360 * 5'); assert.ok(g('v6Adopt()') > 1.3 && g('v6Users()') < .86);
  g('S.hour = 24 * 360 * 50'); assert.equal(g('v6Users()'), .85);
});

test('a website CDN takes traffic off your transit', () => {
  const { g } = setup('dal');
  g(`S.customers.push({ id: 1, cat: 'bud', ram: 100, price: 1, sid: 0, loc: S.locs[0].id, since: 1 })`);
  const off = g('bwUsed(S.locs[0])'); assert.equal(g('cdnK()'), 1);
  g('S.site.feat.cdn = true');
  const k = g('cdnK()'); assert.ok(k < .9 && k > .8, 'about a sixth of the traffic: ' + k);
  assert.ok(Math.abs(g('bwUsed(S.locs[0])') - off * k) < 1e-9);
});

test('a maintenance window is one scheduled SLA hit, then fewer surprise outages for weeks', () => {
  const { g } = setup('dal');
  const id = g('S.locs[0].id'), risk = g('INC_W');
  g(`A.mwPlan(${id})`); g(`A.mwPlan(${id})`); assert.equal(g('S.locs[0].mw.at'), g('day()') + 3);
  g('mwDaily()'); assert.ok(!g('mwOn(S.locs[0])'), 'not yet');
  g('S.hour += 24 * 3; mwDaily()');
  assert.ok(g('mwOn(S.locs[0])') && g('S.locs[0].dh') === 2);
  const m = g('mwMult(S.locs[0])'); assert.ok(m < 1 && m > .7, 'about a fifth fewer outages: ' + m);
  g(`A.mwPlan(${id})`); assert.equal(g('S.locs[0].mw.until'), g('day()') + 45, 'cannot rebook while protected');
  g('S.hour += 24 * 46'); assert.equal(g('mwMult(S.locs[0])'), 1); assert.ok(!g('mwBusy(S.locs[0])'));
  assert.ok(risk > 0);
});
