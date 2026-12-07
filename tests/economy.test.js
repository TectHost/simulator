// Buying, building and the money math.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame, setup } = require('./load');

test('the page boots and its built-in self-checks pass', () => {
  const { g, failed } = loadGame();
  assert.deepEqual(failed, []);
  assert.equal(g('dlg.onOk({ name: "TestHost" })'), undefined, 'first visit asks for the name');
  assert.equal(g('S.name'), 'TestHost');
  assert.ok(g('S.mail.length') >= 1, 'welcome email');
});

test('opening a facility charges its own price times the local space cost', () => {
  const { g } = loadGame();
  g("S = fresh(); S.money = 10000; A.sel('fra'); A.open('fra-equilux')");
  assert.equal(g('S.money'), 10000 - g("FAC['fra-equilux'].open * city('fra').rent"));
  assert.equal(g('S.locs[0].fac'), 'fra-equilux');
});

test('a facility from another city or a second one in the same city is refused', () => {
  const { g } = loadGame();
  g("S = fresh(); S.money = 10000; A.sel('fra'); A.open('dal-local')");
  assert.equal(g('S.locs.length'), 0);
  g("A.open('fra-local'); A.open('fra-hertzberg')");
  assert.equal(g('S.locs.length'), 1);
});

test('reseller and rented servers keep their full specs and local price', () => {
  const { g } = setup('lon');
  const before = g('S.money');
  g("A.resell(pickResell(16)); A.rent('r9')");
  const [rs, rent] = g('S.servers');
  const offer = g('resellAt(loc(S.at)).find(r => r.id === pickResell(16))');
  for (const k of ['cpuName', 'ramType', 'disks', 'ram', 'mo', 'by']) assert.equal(rs[k], offer[k], k);
  assert.equal(rs.ram, 16);
  assert.equal(rent.cpuName, 'Ryzen 9 7950X');
  assert.equal(g('S.money'), before - 100, 'reseller is free upfront, rent charges only the setup fee');
});

test('reseller offers are local: hardware and prices differ by city', () => {
  const { g } = setup('fra');
  const nodes = c => g(`RESELL_BY_CITY.${c}.map(n => n.cpu + n.perGb.toFixed(2)).join()`);
  assert.notEqual(nodes('fra'), nodes('sin'));
  assert.notEqual(nodes('ash'), nodes('bue'));
  assert.ok(g("RESELL_BY_CITY.bue.every(n => n.st < 95)"), 'small markets have no premium nodes');
  assert.ok(g("RESELL_BY_CITY.ash.some(n => n.st >= 95)"), 'big hubs have premium nodes');
  const ash = g("RESELL.find(r => r.city === 'ash').id");
  assert.ok(g("resellAt(S.locs[0]).every(r => r.city === 'fra')"));
  g(`A.resell('${ash}')`);
  assert.equal(g('S.servers.length'), 0, "cannot buy another city's offer");
});

test('rented servers need the Rented Dedicated stage', () => {
  const { g } = setup('dal', { stage: 0 });
  g("A.rent('r9')");
  assert.equal(g('S.servers.length'), 0);
});

test('building your own server needs rack space and power', () => {
  const { g } = setup('dal', { stage: 2 });
  g("S.build = { cpu: 'e9', ram: 1024, sto: 'gen5' }; A.build()");
  assert.equal(g('S.servers.length'), 0, 'no rack yet');
  g("A.rack(1); A.build()");
  const s = g('S.servers[0]');
  assert.equal(s.kind, 'own');
  assert.equal(s.cpuName, 'EPYC 9454');
  assert.match(s.disks, /Micron 9550/);
  assert.ok(g('srvMo(S.servers[0])') > 0, 'owned servers pay for power');
});

test('power bills follow city power price and the facility PUE', () => {
  const { g } = setup('dal', { stage: 2 });
  assert.ok(Math.abs(g('kwhPrice(S.locs[0])') - g("city('dal').kwh * FAC['dal-local'].pue")) < 1e-9);
  g("S.market.power.NA = 2");
  assert.ok(Math.abs(g('kwhPrice(S.locs[0])') - 2 * g("city('dal').kwh * FAC['dal-local'].pue")) < 1e-9, 'regional power events apply');
});

test('hardware market index changes builder prices', () => {
  const { g } = setup('dal', { stage: 2 });
  const base = g('buildSpec().cost');
  g('S.market.hw = 1.3');
  assert.ok(Math.abs(g('buildSpec().cost') - base * 1.3) < 1e-6);
});

test('loans respect the stage limit', () => {
  const { g } = setup('dal', { stage: 0 });
  g('S.money = 0');
  g('A.borrow(25000)');
  assert.equal(g('S.debt'), g('LOAN_LIMIT[0]'));
  g('A.repay(0)');
  assert.equal(g('S.debt'), 0);
});

test('reset wipes the save and nothing writes it back', () => {
  const { g, ctx, store } = setup();
  g('save()');
  assert.ok(store['mchost-save-v6:1']);
  g('A.reset(); dlg.onOk({}); save()');
  assert.equal(store['mchost-save-v6:1'], undefined);
  assert.ok(ctx.reloaded);
});
