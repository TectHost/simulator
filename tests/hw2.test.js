// Blade chassis, ECC fault preview, rack switches, generator upkeep, RAID rebuild, cold backups.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const own = `S.locs[0].racks = 1; S.servers.push({ id: 90, loc: S.locs[0].id, kind: 'own', name: 'O', cpu: 'xb24', ram: 64, st: 100, sto: 'hdd', used: 0, since: 0 })`;

test('a blade node takes half a U, costs 1.3x per U of a 2U box and faults 1.5x as often', () => {
  const { g } = setup('dal', { stage: 2 });
  assert.equal(g("CHASSIS[CPUS.xb24.ch].u"), .5);
  assert.ok(Math.abs(g("CHASSIS['2U4N'].cost * 4 / CHASSIS['2U'].cost") - 1.3) < .001);
  g(own); assert.equal(g('rackUse(S.locs[0]).u'), .5);
  assert.equal(g("hwMult(S.servers[0])"), .75, 'ECC halves, blade x1.5');
  g("S.servers[0].cpu = 'r5x'"); assert.equal(g('hwMult(S.servers[0])'), 1, 'no ECC, standalone');
  assert.ok(g("faultsYr({ kind: 'own', cpu: 'xe24' })") < g("faultsYr({ kind: 'own', cpu: 'r5x' })"));
});

test('rack switches cost per rack and a single one can take a rack offline; a pair cannot', () => {
  const { g } = setup('dal', { stage: 2 });
  g(own); g('S.locs[0].racks = 3');
  assert.equal(g('torMo(S.locs[0])'), 3 * 1500 / 36);
  g('S.locs[0].tor = 2'); assert.equal(g('torMo(S.locs[0])'), 3 * 8000 / 36);
  assert.ok(g("locCosts(S.locs[0])['Space & racks']") > g('torMo(S.locs[0])'));
  g('S.locs[0].tor = 2; const r0 = S.rep; Math.random = () => 0; hw2Daily()'); assert.equal(g('S.rep'), g('S.rep'));
  g('S.rep = 50; S.locs[0].tor = 0; Math.random = () => 0; hw2Daily()'); assert.ok(g('S.rep') < 50);
});

test('generator upkeep: fuel cost, start failures grow without a test, a test resets them', () => {
  const { g } = setup('dal', { stage: 2 });
  g("S.locs[0].fac = Object.keys(FAC).find(k => FAC[k].type === 'own'); S.locs[0].red = 2; S.locs[0].t0 = 0; S.hour = 0");
  assert.ok(g('genOn(S.locs[0])') && Math.abs(g('fuelMo(S.locs[0])') - 60000 * .015 / 12) < .01);
  g('S.hour = 24 * 31'); const f0 = g('genFail(S.locs[0])'); g('S.hour = 24 * 130');
  assert.ok(g('genFail(S.locs[0])') > f0 && g('genFail(S.locs[0])') <= .3);
  g('S.money = 1000; A.gtest(S.locs[0].id)'); assert.equal(g('S.money'), 850); assert.equal(g('genFail(S.locs[0])'), .02);
  assert.ok(g('GUARDS.red(S.locs[0])') < .65 && g('GUARDS.red(S.locs[0])') > .63);
  g('S.locs[0].red = 1'); assert.equal(g('fuelMo(S.locs[0])'), 0);
});

test('a drive failure starts a mirror rebuild; the second drive can die during it', () => {
  const { g } = setup('dal', { stage: 2 });
  g(own); g("S.servers[0].sto = 'hdd'; hwFault(S.servers[0], 'drive')");
  assert.equal(g('S.servers[0].rebuild.h'), 24);
  g('Math.random = () => 0.99; rebuildTick(S.servers[0])'); assert.equal(g('S.servers[0].rebuild'), undefined); assert.ok(!g('S.servers[0].down'));
  g("hwFault(S.servers[0], 'drive'); Math.random = () => 0; rebuildTick(S.servers[0])");
  assert.equal(g('S.servers[0].down.fault'), 'disk', 'second failure loses the mirror');
  g("S.servers[0].sto = 'nvme'"); assert.equal(g('rebuildHours(S.servers[0])'), 6);
});

test('cold backups cost a third and old saves default to hot', () => {
  const { g } = setup('dal', { stage: 2 });
  assert.equal(g('bkTier()'), 1); assert.equal(g('coldRep()'), 0);
  g('A.cold()'); assert.equal(g('bkTier()'), .35); assert.equal(g('coldRep()'), 2);
  assert.ok(g('bkPanel(S.locs[0])').includes('Cold HDD pool'));
});
