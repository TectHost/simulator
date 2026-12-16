// Planning tools: cost per GB, scenario, refresh planner, undo, bulk actions, presets.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

const withServers = () => {
  const game = setup('dal', { stage: 2, money: 500000 });
  game.g('A.resell(pickResell(32)); A.resell(pickResell(32)); A.rack(1); A.build()');
  return game;
};

test('the cash forecast has 3 months and flags the payday the bank closes the account', () => {
  const { g } = withServers();
  assert.equal(g('forecast().length'), 3);
  g('S.money = -1e9');
  assert.match(g('forecastCard()'), /closes your account at payday 1/);
});

test('cost per GB lists each location with servers', () => {
  const { g } = withServers();
  const rows = g('gbCosts()');
  assert.equal(rows.length, 1);
  assert.ok(rows[0].perGb > 0 && rows[0].hw > 0);
  assert.match(g('VIEWS.plans()'), /Cost per GB/);
});

test('scenario: more servers cost more, break-even customers are counted', () => {
  const { g } = withServers();
  const a = g('scenario(FAC["dal-local"], city("dal"), 5)'), b = g('scenario(FAC["dal-local"], city("dal"), 50)');
  assert.ok(b.total > a.total && a.need >= 1 && b.need > a.need);
  assert.match(g('dcsPane(city("dal"))'), /Break-even/);
});

test('refresh planner flags only owned servers over 4 years old', () => {
  const { g } = withServers();
  assert.equal(g('refreshList().length'), 0);
  g('S.hour += 24 * 360 * 4.5; S.market.power = Object.fromEntries(Object.keys(S.market.power).map(k => [k, 5]))');
  const r = g('refreshList()');
  assert.equal(r.length, 1);
  assert.ok(r[0].extra > 0 && r[0].payback > 0);
  assert.match(g('refreshCard()'), /Hardware refresh/);
});

test('match all prices can be undone within 10 seconds, not after', () => {
  const { g } = withServers();
  g('S.plans.bud.price = 9.99; A.matchAll()');
  assert.notEqual(g('S.plans.bud.price'), 9.99);
  g('A.undoPrices()');
  assert.equal(g('S.plans.bud.price'), 9.99);
  g('S.plans.bud.price = 9.99; A.matchAll(); priceUndo.at -= 11000; A.undoPrices()');
  assert.notEqual(g('S.plans.bud.price'), 9.99);
});

test('bulk cancel removes the picked servers', () => {
  const { g } = withServers();
  g('bulk.grade = ""; A.bulkAll()');
  const n = g('S.servers.length');
  assert.ok(n >= 2 && g('bulk.pick.length') === n);
  g('A.bulkCancel()');
  assert.equal(g('S.servers.length'), 0);
  g('A.bulkF("age:old")');
  assert.equal(g('bulk.age'), 'old');
});

test('saved build buys again in one click', () => {
  const { g } = withServers();
  g('A.presetSave(); A.presetSave()');
  assert.equal(g('S.presets.length'), 1, 'no duplicates');
  const n = g('S.servers.length'), m = g('S.money');
  g('A.presetBuy(0)');
  assert.equal(g('S.servers.length'), n + 1);
  assert.ok(g('S.money') < m);
  g('A.presetDel(0)');
  assert.equal(g('S.presets.length'), 0);
});
