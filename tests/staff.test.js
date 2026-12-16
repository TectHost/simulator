// Automation staff (js/core/staff.js): stage locks and what each one does.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('automation staff unlock by stage', () => {
  const { g } = setup('dal');
  g("S.stage = 0; A.hire('pricing')");
  assert.equal(g('S.staff.pricing'), 0, 'locked at Reseller');
  g("S.stage = 1; A.hire('pricing'); A.hire('pricing')");
  assert.equal(g('S.staff.pricing'), 1, 'max one');
});

test('pricing analyst matches the market on the last day of the month', () => {
  const { g } = setup('dal');
  g("S.stage = 1; A.hire('pricing'); S.plans.bud.price = 9; S.hour = (MONTH - 1) * 24; staffDaily()");
  assert.equal(g('S.plans.bud.price'), g('+marketPrice("bud").toFixed(2)'));
});

// a busy location at Colocation stage in a carrier hotel (every carrier sold): demand fills `gbps`
const busy = (g, gbps, noc) => g(`S.stage = 2; A.hire('noc'); A.rent('r9'); L = S.locs[0]; L.fac = Object.keys(FAC).find(f => FAC[f].type === 'hotel' && FAC[f].city === L.city) ?? L.fac;
  L.tr = {}; S.contracts.push({ loc: L.id, gbps: ${gbps} }); Object.assign(S.noc, ${noc}); staffDaily()`);

test('NOC operator buys until the free room it was told to keep', () => {
  const { g } = setup('dal');
  busy(g, 5, '{ free: 30 }');
  assert.ok(g('bwUsed(L) <= .7 * (bwCap(L) + cableSpare(L))'));
});

test('NOC operator follows port size, carrier and max share', () => {
  let { g } = setup('dal');
  busy(g, 30, '{ size: 10 }');
  assert.ok(g('Object.keys(L.tr).every(k => CARRIERS[k].gbps === 10)'), '10 Gbps ports only');
  ({ g } = setup('dal'));
  busy(g, 4, "{ size: 1, pick: 't1', share: 100 }");
  assert.equal(g('Object.keys(L.tr).join()'), 't1', 'the chosen carrier first');
  ({ g } = setup('dal'));
  busy(g, 8, '{ size: 1, share: 50 }');
  assert.ok(g('Object.keys(L.tr).length') >= 2, 'spread over two or more');
  assert.ok(g('Object.keys(L.tr).every(k => paidGbps(L, k) <= .5 * paidGbps(L) + 1)'), 'no carrier far over 50%');
});

test('NOC operator cancels spare ports, but not the last of a carrier or during a term', () => {
  const { g } = setup('dal');
  busy(g, 5, '{ free: 20, share: 100 }');
  g('L.tr = { t1: 30, cheap: 1 }; L.tm = 12; L.te = day() + 99; staffDaily()');
  assert.equal(g('L.tr.t1'), 30, 'locked in a term');
  g('L.tm = 0; staffDaily(); staffDaily()');
  assert.ok(g('L.tr.t1') < 30, 'sold the spare ports');
  assert.equal(g('L.tr.cheap'), 1, 'kept the last port of a carrier');
  assert.ok(!g('nocFull(L)'), 'still has the free room');
  const left = g('L.tr.t1'); g('staffDaily()');
  assert.equal(g('L.tr.t1'), left, 'settles');
});

test('NOC rules dialog rejects bad values', () => {
  const { g } = setup('dal');
  g("S.stage = 2; A.nocCfg(); r = dlg.onOk({ free: '99', size: '0', pick: 'cheap', share: '100' })");
  assert.match(g('r'), /between 5 and 80/);
  g("dlg.onOk({ free: '25', size: '10', pick: 'spread', share: '40' })");
  assert.deepEqual({ ...g('S.noc') }, { free: 25, size: 10, pick: 'spread', share: 40 });
});

test('field technician repairs likely fixes and leaves long shots', () => {
  const { g } = setup('dal');
  g("S.stage = 2; A.hire('tech'); A.rent('r9'); S.money = 1e6; a = S.servers[0]; a.kind = 'own'; a.cpu = 'r7x'; a.up = 1000; Object.assign(a, { broken: 'psu', fix: 1 })");
  g("A.rent('r9'); b = S.servers[1]; b.kind = 'own'; b.cpu = 'r7x'; b.up = 1000; Object.assign(b, { broken: 'psu', fix: .3 }); staffDaily()");
  assert.equal(g('!!a.broken'), false, 'repaired');
  assert.equal(g('b.broken'), 'psu', 'long shot untouched');
});

// a block of your own on the leasing desk, leased to a tenant of kind `kind`
const leased = (g, kind) => g(`S.stage = 2; A.hire('abuse'); S.money = 1e6; b = addBlock({ src: 'own', prov: 'wait', rir: 'ripe', size: 256, hold: 0 }); b.rent = true;
  ipdLet(b, '${kind}', 'Spammy VPN', .5, 12)`);

test('abuse desk catches spam before the block is listed and evicts the spammer', () => {
  const { g } = setup('dal');
  leased(g, 'vpn');
  g('Math.random = () => 0; IPD_KINDS.vpn.abuse = 1; ipdDaily()'); // caught in time
  assert.equal(g('!!b.dirty'), false);
  assert.notEqual(g('b.out?.name'), 'Spammy VPN', 'evicted by the default rules (a new tenant may take it)');
});

test('abuse desk rules: evict and delist a listed spammer, turn away banned kinds', () => {
  const { g } = setup('dal');
  leased(g, 'vpn');
  g('b.dirty = true; b.out.spam = true; staffDaily()');
  assert.equal(g('!!b.out'), false, 'evicted');
  assert.ok(g('b.delist > 0'), 'delisting requested');
  g("S.abuse.ban = 'vpn'");
  assert.equal(g('abuseBan("vpn")'), true);
  assert.equal(g('abuseBan("isp")'), false);
  g("S.abuse = { evict: false, delist: 'off', ban: '' }; c = addBlock({ src: 'own', prov: 'wait', rir: 'ripe', size: 256, hold: 0 }); ipdLet(c, 'isp', 'Fine ISP', .5, 12); c.dirty = true; staffDaily()");
  assert.equal(g('!!c.out && !c.delist'), true, 'rules off: kept and not delisted');
});

test('staff keep their last 3 actions and warn about being stuck only once', () => {
  const { g } = setup('dal');
  g("for (let i = 1; i <= 4; i++) staffLog('noc', 'NOC: did ' + i)");
  assert.equal(g("S.sact.noc.length"), 3);
  g("staffLog('tech', 'Field technician: stuck', true); staffLog('tech', 'Field technician: stuck', true)");
  assert.equal(g("S.sact.tech.length"), 1, 'same stuck message is not repeated');
});
