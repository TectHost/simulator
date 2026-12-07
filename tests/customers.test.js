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
