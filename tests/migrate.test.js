// Moving clients off a server before cancelling it.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

const twoServers = () => {
  const game = setup('fra', { stage: 1 });
  game.g(`A.resell(pickResell(32)); A.resell(pickResell(32)); var a = S.servers[0], b = S.servers[1];
    Math.random = () => 0; for (let i = 0; i < 4; i++) newCustomer(); Math.random = () => .99;
    S.customers.forEach(c => { if (c.sid !== a.id) moveCustomer(c, a); })`);
  return game;
};

test('clients move to a server with room and the old one is cancelled', () => {
  const { g } = twoServers();
  const n = g('S.customers.length'), ram = g('a.used');
  assert.ok(n > 0 && ram > 0);
  g('A.migrate(a.id); dlg.onOk({})');
  assert.equal(g('S.servers.length'), 1);
  assert.equal(g('S.customers.length'), n, 'nobody lost');
  assert.ok(g('S.customers.every(c => c.sid === b.id)'));
  assert.equal(g('b.used'), ram, 'RAM counter followed the clients');
});

test('without room nothing moves and the player is told why', () => {
  const { g } = twoServers();
  g('b.used = b.ram; A.migrate(a.id)');
  assert.match(g("$('#modal').innerHTML"), /No room/);
  g('A.modalOk()');
  assert.equal(g('S.servers.length'), 2);
  assert.match(g('VIEWS.servers()'), /No room to move clients/);
});

test('contract clients only move within their location', () => {
  const { g } = twoServers();
  g("A.sel('ams'); A.open(facOfType('ams', 'budget')); S.at = S.locs[1].id; A.resell(pickResell(64)); b.used = b.ram; S.customers[0].contract = 1");
  assert.equal(g('migrationPlan(a)'), null);
  g('S.customers[0].contract = undefined');
  assert.ok(g('migrationPlan(a).every(([, x]) => x.loc === S.locs[1].id)'));
});

test('contract RAM splits over several servers when no single one has room; usage stays in sync', () => {
  const { g } = setup('fra', { stage: 1 });
  g(`A.resell(pickResell(32)); A.resell(pickResell(32)); A.resell(pickResell(32)); var [a, b, c] = S.servers;
    S.customers.push({ id: 900, name: 'Big Co', cat: 'bud', ram: 32, reg: 'EU', price: 2, sid: a.id, loc: S.at, since: 1, contract: 7 }); a.used = 32;
    b.used = 12; c.used = 12;`); // 20 GB free on each: neither fits 32 alone
  g('A.migrate(a.id); dlg.onOk({})');
  assert.equal(g('S.servers.length'), 2, 'cancelled');
  assert.equal(g("S.customers.filter(x => x.contract === 7).map(x => x.ram).sort().join()"), '12,20');
  assert.equal(g('sum(S.customers, x => x.ram)'), 32, 'no RAM lost');
  assert.equal(g('b.used + c.used'), 24 + 32);
});

test('a game server never splits; the notice says which client needs one bigger gap', () => {
  const { g } = setup('fra', { stage: 1 });
  g(`A.resell(pickResell(16)); A.resell(pickResell(16)); A.resell(pickResell(16)); var [a, b, c] = S.servers;
    S.customers.push({ id: 900, name: 'Gap SMP', cat: 'bud', ram: 4, reg: 'EU', price: 2, sid: a.id, loc: S.at, since: 1 }); a.used = 4;
    b.used = 13; c.used = 13;`); // 6 GB free in total, but only 3 GB per server
  assert.equal(g('migrationPlan(a)'), null);
  g('A.migrate(a.id)');
  assert.match(g("$('#modal').innerHTML"), /Gap SMP[\s\S]*needs 4 GB[\s\S]*biggest free space is 3 GB/);
});
