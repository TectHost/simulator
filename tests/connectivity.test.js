// Network-full alerts, customers lost to bad connectivity, payday display and the default name.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame, setup } = require('./load');

const busy = () => {
  const game = setup('fra', { stage: 1 });
  game.g('A.resell(pickResell(32)); Math.random = () => 0; for (let i = 0; i < 8; i++) newCustomer(); Math.random = () => .99; var l = S.locs[0]');
  return game;
};

test('the network alert fires once per threshold crossing and resets when fixed', () => {
  const { g } = busy();
  g('l.netWarn = 0; S.log = []; CARRIERS.house.gbps = bwUsed(l) / .9; netAlert(l)');
  assert.equal(g('l.netWarn'), 1);
  assert.match(g('S.log[0]'), /network at 90/);
  g('netAlert(l)');
  assert.equal(g('S.log.length'), 1, 'no repeat while it stays there');
  g('CARRIERS.house.gbps = bwUsed(l) / 1.2; netAlert(l)');
  assert.match(g('S.log[0]'), /network is full/);
  assert.match(g('VIEWS.dash()'), /add IP transit/);
  g('CARRIERS.house.gbps = bwUsed(l) * 10; netAlert(l)');
  assert.equal(g('l.netWarn'), 0);
});

test('outages and congestion cost customers, contracts stay', () => {
  const { g } = busy();
  const n = g('S.customers.length');
  g('S.customers[0].contract = 1; lostAt(l, 0, "nothing")');
  assert.equal(g('S.customers.length'), n);
  g('Math.random = () => 0; lostAt(l, OUTAGE_LOSS, "the outage")');
  assert.equal(g('S.customers.length'), 1);
  assert.equal(g('S.servers[0].used'), g('S.customers[0].ram'));
});

test('a congested day makes customers leave', () => {
  const { g } = busy();
  const n = g('S.customers.length');
  // traffic far above capacity, every random roll a "yes" except facility outages and carrier failures
  g('CARRIERS.house.gbps = bwUsed(l) / 4; Math.random = () => .02; FAC[l.fac].risk = 0; city(l.city).risk = 0; daily()');
  assert.ok(g('S.customers.length') < n);
});

test('payday shows in the header and the default name is generated', () => {
  const { g } = loadGame();
  g('renderStats()');
  assert.match(g("$('#pending').textContent"), /in 30d/);
  assert.match(g('suggestName()'), /^[A-Z][a-z]+(Host|Nodes|Servers|Cloud|Hosting|Racks)$/);
  assert.doesNotMatch(g("modal.toString() + $('#modal').innerHTML"), /BlockHost/);
});
