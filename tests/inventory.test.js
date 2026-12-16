// Inventory: owned servers keep their value, can be installed in another location, or sold for 40%.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

function own() {
  const game = setup('dal', { stage: 2, money: 1e6 });
  game.g("A.rack(1); S.build = { cpu: 'r5x', ram: 64, sto: 'hdd' }; A.build();");
  return game;
}

test('storing keeps the server and costs nothing; installing puts it back', () => {
  const { g } = own(), m = g('S.money'), id = g('S.servers[0].id');
  g(`A.store(${id})`);
  assert.equal(g('S.servers.length'), 0); assert.equal(g('S.stock.length'), 1); assert.equal(g('S.money'), m);
  g(`A.install(${id})`);
  assert.equal(g('S.servers.length'), 1); assert.equal(g('S.stock.length'), 0); assert.equal(g('S.servers[0].loc'), g('S.at'));
});

test('selling from the inventory pays 55% of what was paid when new; a server with customers or a repair cannot be stored', () => {
  const { g } = own(), id = g('S.servers[0].id'), up = g('S.servers[0].up');
  g('S.servers[0].used = 4'); g(`A.store(${id})`); assert.equal(g('S.stock.length'), 0);
  g('S.servers[0].used = 0; S.servers[0].down = { fault: "ram", days: 2 }'); g(`A.store(${id})`); assert.equal(g('S.stock.length'), 0);
  g('delete S.servers[0].down'); g(`A.store(${id})`);
  const m = g('S.money'); g(`A.sellStock(${id})`);
  assert.equal(Math.round(g('S.money') - m), Math.round(up * .55)); assert.equal(g('S.stock.length'), 0);
});

test('install needs rack space in the picked location', () => {
  const { g } = own(), id = g('S.servers[0].id');
  g(`A.store(${id})`); g('A.rack(-1)');
  g(`A.install(${id})`);
  assert.equal(g('S.stock.length'), 1, 'no rack, no install');
});

test('moveTo sends an empty owned server to another location, only if it fits', () => {
  const { g } = own(), id = g('S.servers[0].id'), first = g('S.at');
  g("A.sel('chi'); A.open('chi-local'); var L2 = S.locs[1];");
  assert.match(g(`A.moveTo(${id}); dlg.onOk({ to: String(L2.id) })`), /No rack space/, 'no rack there yet');
  assert.equal(g('S.servers[0].loc'), first);
  g('S.at = L2.id; A.rack(1)');
  g(`A.moveTo(${id}); dlg.onOk({ to: String(L2.id) })`);
  assert.equal(g('S.servers[0].loc'), g('L2.id'));
});

test('the Inventory tab renders empty and with stock', () => {
  const { g } = own();
  assert.match(g('VIEWS.inventory()'), /Empty/);
  g('A.store(S.servers[0].id)');
  assert.match(g('VIEWS.inventory()'), /Install in/);
});

test('shipping scales with distance, adds duty into dearer-import cities, and is free back where it came from', () => {
  const { g } = own();
  const q = c => g(`shipQuote(S.servers[0], { id: 99, city: '${c}' })`);
  assert.ok(q('dal').total > 0 && q('dal').freight < q('fra').freight, 'town is cheaper than overseas');
  assert.equal(q('fra').customs, 0);
  assert.ok(q('sao').customs > 0, 'Sao Paulo charges the import-duty gap');
  assert.equal(g('shipQuote(S.servers[0], S.locs[0]).total'), 0, 'already there');
});

test('each location has its own inventory; Move to... ships it there without installing and charges shipping', () => {
  const { g } = own(), id = g('S.servers[0].id');
  g("A.sel('chi'); A.open('chi-local'); var L2 = S.locs[1], L1 = S.locs[0]; S.at = L1.id");
  g(`A.store(${id})`);
  assert.match(g('VIEWS.inventory()'), /Install in Dallas/);
  g('S.at = L2.id');
  assert.match(g('VIEWS.inventory()'), /Empty here[\s\S]*1 more in your other locations/, 'Chicago does not list Dallas servers');
  g('S.at = L1.id');
  const m = g('S.money'), q = g('shipQuote(S.stock[0], L2).total');
  assert.ok(q > 0);
  g(`A.invMove(${id}); dlg.onOk({ to: String(L2.id) })`);
  assert.equal(g('S.servers.length'), 0, 'not auto installed');
  assert.equal(g('S.stock[0].fromLoc'), g('L2.id'));
  assert.equal(m - g('S.money'), q);
  assert.doesNotMatch(g('VIEWS.inventory()'), /Install in/, 'it left Dallas');
  g('S.at = L2.id; A.rack(1)');
  assert.match(g('VIEWS.inventory()'), /Install in Chicago/);
  const m2 = g('S.money'); g(`A.install(${id})`);
  assert.equal(g('S.servers[0].loc'), g('L2.id')); assert.equal(g('S.money'), m2, 'installing where it sits is free');
});

test('a location with stock in its inventory cannot be closed; broke players cannot ship', () => {
  const { g } = own(), id = g('S.servers[0].id');
  g("A.sel('chi'); A.open('chi-local'); var L2 = S.locs[1]; S.at = S.locs[0].id");
  g(`A.store(${id}); A.sel('dal'); A.close()`);
  assert.equal(g('S.locs.length'), 2, 'Dallas still holds a stored server');
  g(`S.money = 0; A.invMove(${id})`);
  assert.match(g('dlg.onOk({ to: String(L2.id) })'), /costs/);
});
