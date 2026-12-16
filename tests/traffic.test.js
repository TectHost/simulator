// Fair use, 95th percentile, commit and terms, peering, traffic mix, latency and anycast.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const withTransit = () => {
  const x = setup('dal', { stage: 2 });
  x.g(`var L = S.locs[0]; L.tr.cheap = 4; S.sel = L.city; S.customers.push({ id: 5, name: 'B', cat: 'bud', ram: 4, price: 2, sid: 0, loc: L.id, since: day(), reg: 'NA' })`);
  return x;
};

test('fair use: overage is billed past the cap and those customers churn 1.25x', () => {
  const { g } = withTransit();
  g('C = S.customers[0]; C.bw = 400'); // 100 GB per GB of RAM
  assert.equal(g('overageRev()'), 0, 'off by default');
  g("A.fair('on')"); assert.equal(g('S.fair.cap'), 75);
  assert.equal(g('bwOver(C)'), 100); assert.ok(Math.abs(g('overageRev()') - 1) < 1e-9);
  assert.equal(g('ovChurn(C)'), 1.25); g('C.bw = 100'); assert.equal(g('ovChurn(C)'), 1);
  g("A.fair('cap:1'); A.fair('fee:1')"); assert.equal(g('S.fair.cap'), 100); assert.equal(g('S.fair.fee'), .02);
  g("A.fair('on')"); assert.equal(g('overageRev()'), 0);
});

test('the 95th percentile ignores one attack day but the peak shows it', () => {
  const { g } = withTransit();
  g('L.pw = Array(30).fill(1); L.pw[29] = 9');
  assert.equal(g('p95(L)'), 1); assert.equal(g('peakBw(L)'), 9);
  g('L.pw[28] = 9'); assert.equal(g('p95(L)'), 9, 'two bad days in 30 do count');
  g('L.pw = [1]; bwSpike(L, 50)'); assert.ok(g('peakBw(L)') >= 50 - g('ddosCap(L)'));
});

test('commit billing: pay for the commit, burst at 1.6x; flat ports have no burst', () => {
  const { g } = withTransit();
  const P = g('trPaid(L)'); // 4 x 1 Gbps
  g('L.pw = Array(30).fill(1.25)'); // 1 Gbps billable after the free uplink
  assert.equal(g('burstFee(L)'), 0); assert.equal(g('discounts(L)'), 0);
  g("A.commit(-20); A.commit(-20)"); assert.equal(g('commitOf(L)'), 60);
  assert.ok(Math.abs(g('commitBill(L)') - P * .6 * 1.1) < 1e-6);
  assert.ok(Math.abs(g('burstG(L)') - (1 - 4 * .6)) < 1e-9 || g('burstG(L)') === 0, 'billable 1 Gbps is under the 2.4 Gbps commit');
  g('L.pw = Array(30).fill(3.25)'); // 3 Gbps billable, commit 2.4
  assert.ok(Math.abs(g('burstG(L)') - .6) < 1e-9); assert.ok(Math.abs(g('burstFee(L)') - .6 * P / 4 * 1.6) < 1e-6);
  assert.ok(Math.abs(g("trafficCosts()['Burst fees']") - g('burstFee(L)')) < 1e-9);
});

test('terms: discount, early-exit fee on shortening or dropping a port', () => {
  const { g } = withTransit();
  const P = g('trPaid(L)');
  g("A.tterm(24)"); assert.equal(g('L.tm'), 24); assert.ok(Math.abs(g('discounts(L)') - P * .12) < 1e-6);
  assert.ok(Math.abs(g("trafficCosts()['Transit discounts']") + P * .12) < 1e-6);
  const m = g('S.money'); g("A.tr('cheap,-1')");
  const fee = .5 * 24 * (P * .88) * .25; assert.ok(Math.abs(m - g('S.money') - fee) < 1, 'one of four ports');
  assert.equal(g('L.tr.cheap'), 3);
  const m2 = g('S.money'); g("A.tterm(12)"); assert.ok(m2 - g('S.money') > 0); assert.equal(g('L.tm'), 12);
  g('S.money = 0'); g("A.tterm(0)"); assert.equal(g('L.tm'), 12, 'cannot pay the fee');
  g('S.hour += 13 * 30 * 24'); g('trafficDaily()'); assert.ok(g('L.te') > g('day()'), 'renews itself');
  g("S.money = 1e6; A.tterm(0)"); g("A.tr('cheap,-1')"); assert.equal(g('L.tr.cheap'), 2, 'no fee once monthly');
});

test('peering needs an ASN, an IX port and 5 peers; traffic mix follows backups', () => {
  const { g } = withTransit();
  const setPeers = n => g(`TS_FAC[FAC[L.fac].type] = ${n} / (10 * tsHub(L))`);
  assert.equal(g('peerShare(L)'), 0);
  g("L.tr.ix = 1; S.asn = { ready: 0 }"); g('S.hour += 24');
  setPeers(4); assert.equal(g('peerShare(L)'), 0);
  setPeers(5); assert.equal(g('peerShare(L)'), .2);
  setPeers(99); assert.equal(g('peerShare(L)'), .4);
  g('S.backups = 0'); const a = g('trafficMix(L).map(r => r[0])'); assert.ok(!a.includes('Backups'));
  g('S.backups = 1'); assert.ok(g('trafficMix(L).map(r => r[0])').includes('Backups'));
  assert.ok(Math.abs(g('sum(trafficMix(L), r => r[1])') - g('bwUsed(L)')) < 1e-9);
});

test('latency: ~1 ms per 100 km plus 10 ms, full reach under 50 ms, far regions fall off', () => {
  const { g } = withTransit();
  assert.ok(g("latMs('NA', city('dal'))") < 30); assert.equal(g("reachTo('NA', city('dal'))"), 1);
  const eu = g("reachTo('EU', city('dal'))"); assert.ok(eu > .2 && eu < .5, 'Dallas to Europe');
  assert.ok(g("reachTo('OC', city('dal'))") < eu); assert.ok(g("reachTo('AS', city('lon'))") > g("reachTo('AS', city('dal'))"));
  assert.ok(g('coverage()') > 0 && g('coverage()') <= 1);
});

test('anycast: 3+ BGP sites split an attack and cost per site', () => {
  const { g } = withTransit();
  g("S.asn = { ready: 0 }; for (const c of ['lon', 'tyo']) { const l = { id: S.nid++, city: c, fac: S.locs[0].fac, tr: { cheap: 1 }, racks: 0, ddos: 0 }; S.locs.push(l); }");
  assert.equal(g('S.locs.filter(bgp).length'), 3);
  assert.equal(g('anyShare(L, 30)'), 30, 'off'); assert.equal(g('trafficCosts().Anycast'), 0);
  g('A.anycast()'); assert.equal(g('anyShare(L, 30)'), 10); assert.equal(g('trafficCosts().Anycast'), 1050);
  g('S.locs.pop()'); assert.equal(g('anyShare(L, 30)'), 30, 'two sites are not enough'); assert.equal(g('trafficCosts().Anycast'), 0);
});
