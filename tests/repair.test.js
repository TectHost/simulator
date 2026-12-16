// Hardware faults (downtime, backups) and BidBay used/broken servers.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

// two own servers with room; one customer on the first
function rack() {
  const game = setup('dal', { stage: 2, money: 1e6 });
  game.g(`LEAD.local = LEAD.cross = [0, 0]; A.rack(1); S.build = { cpu: 'r5x', ram: 64, sto: 'hdd' }; A.build(); A.build();
    S.customers.push({ id: 999, name: 'C', cat: 'bud', ram: 4, reg: 'NA', price: 2, sid: S.servers[0].id, loc: S.at, since: 1 }); S.servers[0].used = 4`);
  return game;
}

test('a fault takes the server offline; backups move its customers to a server with room', () => {
  const { g } = rack();
  g("S.backups = 1; hwFault(S.servers[0], 'ram')");
  assert.equal(g('S.servers[0].down.days'), 1);
  assert.equal(g('S.servers[0].used'), 0);
  assert.equal(g('S.servers[1].used'), 4);
  assert.equal(g('S.customers[0].sid'), g('S.servers[1].id'));
  g('hwDaily()');
  assert.equal(g('S.servers[0].down'), undefined, 'back online after the repair days');
});

test('lost drives without backups lose the data and most customers; spares and fans cause no downtime', () => {
  const { g } = rack();
  const money = g('S.money');
  g("Math.random = () => 0; hwFault(S.servers[0], 'disk')");
  assert.ok(g('S.money') < money, 'owned servers pay for the parts');
  assert.equal(g('S.customers.length'), 0);
  assert.equal(g('S.servers[0].used'), 0);
  g("hwFault(S.servers[1], 'fan')");
  assert.ok(g('online(S.servers[1])'));
});

test('offline servers get no new customers', () => {
  const { g } = rack();
  g("S.servers.forEach(s => s.down = { fault: 'cpu', days: 3 }); Math.random = () => 0; newCustomer()");
  assert.equal(g('S.customers.length'), 1);
  assert.equal(g('S.lost'), 1);
});

test('BidBay: a working listing is cheaper than new; a broken one is repaired or scrapped', () => {
  const { g } = rack();
  g('S.bidbay = null; usedRefresh()');
  assert.equal(g('S.bidbay.items.length'), 8);
  assert.match(g('VIEWS.servers()'), /BidBay used hardware/);
  const it = "S.bidbay.items[0]";
  g(`Object.assign(${it}, { cpu: 'r5x', ram: 64, sto: 'hdd', broken: null, fix: 1, cut: .5, rating: 100 })`);
  const money = g('S.money'), price = g(`usedPrice(${it})`);
  assert.ok(Math.abs(price - g("partsCost('r5x', 64, 'hdd')") / 2) < 1e-6);
  g(`A.bid(${it}.id)`); // Math.random .99: not dead on arrival
  assert.ok(Math.abs(g('S.money') - (money - price)) < 1e-6);
  const s = 'S.servers[S.servers.length - 1]';
  assert.ok(g(`online(${s}) && ${s}.worn`));

  g(`Object.assign(${s}, { broken: 'psu', fix: .5 }); Math.random = () => .1; A.fix(${s}.id); dlg.onOk({})`);
  assert.equal(g(`${s}.down.days`), 1, 'repaired: back after the repair time');
  const n = g('S.servers.length');
  g(`Object.assign(${s}, { broken: 'cpu', fix: .05 }); delete ${s}.down; A.fix(${s}.id); dlg.onOk({})`);
  assert.equal(g('S.servers.length'), n - 1, 'beyond repair: scrapped');
});

test('identical servers share one fleet card; offline ones stay single', () => {
  const { g } = rack();
  g("S.build = { cpu: 'r5x', ram: 64, sto: 'hdd' }; A.build()");
  assert.equal(g('srvGroups(srvAt(loc(S.at))).length'), 1, 'three identical servers, one card');
  assert.match(g('VIEWS.servers()'), /×3/);
  g("S.servers[2].down = { fault: 'ram', days: 1 }");
  assert.equal(g('srvGroups(srvAt(loc(S.at))).map(x => x.length).sort().join()'), '1,2');
});
