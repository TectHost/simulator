// Every tab renders, in an empty game and in a busy one.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame, setup } = require('./load');

test('every tab renders in a fresh game', () => {
  const { g } = loadGame();
  for (const t of g('Object.keys(VIEWS)')) assert.equal(typeof g(`VIEWS.${t}()`), 'string', t);
});

test('every tab renders in a busy game, and the map lists the city\'s own datacenters', () => {
  const { g } = setup('fra', { stage: 2 });
  g(`A.resell(pickResell(32)); A.rent('r9'); A.rack(1); A.build();
    Math.random = () => 0; for (let i = 0; i < 5; i++) newCustomer();
    S.nextNews = 0; announce(); S.hour = 24 * (MONTH - 1); Math.random = () => .99; daily();`);
  for (const t of g('Object.keys(VIEWS)')) assert.ok(g(`VIEWS.${t}()`).length > 50, t);
  g("S.sel = 'hel'");
  const panel = g('cityPanel()');
  assert.match(panel, /Vernal Global/);
  assert.doesNotMatch(panel, /Rack Central/);
});

test('priced lists render cheapest first', () => {
  const { g } = setup('fra', { stage: 2 });
  const order = (html, names) => names.map(n => html.indexOf(n));
  const inc = a => a.every((x, i) => x >= 0 && (i === 0 || x > a[i - 1]));
  g("tab = 'servers'");
  const nodes = g("[...resellNodesAt(loc(S.at))].sort((a, b) => a.perGb - b.perGb).map(n => n.cpu + ' node')");
  assert.ok(nodes.length >= 6 && inc(order(g('VIEWS.servers()'), nodes)));
  assert.ok(inc(order(g('VIEWS.staff()'), ['Support agents', 'Sales', 'Sysadmins', 'Network engineers'])));
  const p = g("S.sel = 'fra'; S.locs = []; cityPanel()");
  assert.ok(inc(order(p, ['OVA Cloud', 'Equilux FR'])));
});

test('user text is escaped in the UI', () => {
  const { g } = loadGame();
  g('S.name = "<img src=x onerror=alert(1)>"; S.domain = "evil.com"; S.web = 2');
  assert.doesNotMatch(g('VIEWS.site()') + g('VIEWS.business()'), /<img src=x/);
});

test('domain and website unlock at Rented Dedicated; resellers use the upstream marketplace', () => {
  const { g } = loadGame({ 'mchost-name': 'X' });
  assert.match(g('VIEWS.business()'), /Upstream marketplace[\s\S]*Unlocks at/);
  assert.match(g('VIEWS.site()'), /Unlocks at/);
  g('S.web = 3; S.domain = "old.com"');
  assert.equal(g('presence()'), g('MARKETPLACE'), 'reseller demand ignores domain and site');
  g('S.domain = null; S.web = 0; S.stage = 1');
  assert.equal(g('presence()'), .6, 'without a domain after leaving the marketplace');
  assert.match(g('VIEWS.business()'), /Register domain/);
});
