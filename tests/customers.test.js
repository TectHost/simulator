// Customers tab: filter by location and kick customers.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

// two locations with one walk-in customer each, plus a contract client in Dallas
function twoSites() {
  const game = setup('dal', { stage: 1, money: 1e6 });
  const { g } = game;
  g(`A.resell(pickResell(16)); A.sel('ash'); A.open('ash-local'); S.at = S.locs[1].id; A.resell(pickResell(16));
    const mk = (l, name, extra = {}) => { const s = S.servers.find(x => x.loc === l.id); s.used += 4;
      S.customers.push({ id: S.nid++, name, cat: 'bud', ram: 4, reg: 'NA', price: 1, sid: s.id, loc: l.id, since: 1, ...extra }); };
    mk(S.locs[0], 'DalPlayer'); mk(S.locs[1], 'AshPlayer'); mk(S.locs[0], 'DealClient', { contract: 99 });`);
  return game;
}

test('the location filter shows only the customers hosted there', () => {
  const { g } = twoSites();
  assert.match(g('VIEWS.customers()'), /DalPlayer[\s\S]*AshPlayer|AshPlayer[\s\S]*DalPlayer/);
  g('A.custLoc(String(S.locs[1].id))');
  const html = g('VIEWS.customers()');
  assert.match(html, /AshPlayer/);
  assert.doesNotMatch(html, /DalPlayer|DealClient/);
  g('custLoc = 12345'); // a location that was closed since: the filter falls back to everyone
  assert.match(g('VIEWS.customers()'), /DalPlayer/);
});

test('ending a contract early costs half of what is left, frees its servers and the client emails', () => {
  const { g } = twoSites();
  // DealClient: 4 GB at $1/GB, 60 days left -> 2 months x $4 x 0.5 = $4
  g(`S.contracts.push({ id: 99, client: 'DealClient', cat: 'bud', ram: 4, price: 1, gbps: 0, loc: S.locs[0].id, months: 3, until: day() + 60 })`);
  assert.equal(g('exitFee(S.contracts[0])'), 4);
  const money = g('S.money'), used = g("S.servers.find(s => s.loc === S.locs[0].id).used");
  g('A.endDeal("99"); dlg.onOk({})');
  assert.equal(g('S.money'), money - 4);
  assert.equal(g('S.contracts.length'), 0);
  assert.equal(g("S.customers.some(c => c.name === 'DealClient')"), false);
  assert.equal(g("S.servers.find(s => s.loc === S.locs[0].id).used"), used - 4);
  assert.equal(g("S.mail[0].subject"), 'Contract terminated');
});

test('a contract cannot be ended without the money for the fee', () => {
  const { g } = twoSites();
  g(`S.contracts.push({ id: 99, client: 'DealClient', cat: 'bud', ram: 4, price: 1, gbps: 0, loc: S.locs[0].id, months: 3, until: day() + 60 }); S.money = 1`);
  assert.match(g('A.endDeal("99"); dlg.onOk({})'), /Not enough money/);
  assert.equal(g('S.contracts.length'), 1);
});

test('kicking frees the RAM; contract clients have no kick button and cannot be kicked', () => {
  const { g } = twoSites();
  const used = () => g("S.servers.find(s => s.loc === S.locs[0].id).used");
  const before = used();
  g("A.kick(String(S.customers.find(c => c.name === 'DalPlayer').id))");
  assert.equal(g("S.customers.some(c => c.name === 'DalPlayer')"), false);
  assert.equal(used(), before - 4);
  assert.doesNotMatch(g('VIEWS.customers()'), new RegExp(`data-act="kick" data-arg="${g("S.customers.find(c => c.contract).id")}"`));
  g("A.kick(String(S.customers.find(c => c.contract).id))");
  assert.equal(g("S.customers.some(c => c.contract)"), true);
});
