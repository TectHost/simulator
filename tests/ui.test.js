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
  assert.ok(inc(order(g('VIEWS.staff()'), ['Support agents', 'Sales', 'Account manager', 'Sysadmins', 'Network engineers'])));
  assert.ok(inc(order(g('VIEWS.staff()'), ['Network engineers', 'Pricing analyst', 'CFO', 'Capacity planner', 'Abuse desk analyst', 'Field technician', 'NOC operator', 'Facility manager'])), 'then by the stage they unlock at');
  const p = g("S.sel = 'fra'; S.locs = []; cityPanel()");
  assert.ok(inc(order(p, ['OVA Cloud', 'Equilux FR'])));
});

test('user text is escaped in the UI', () => {
  const { g } = loadGame();
  g('S.name = "<img src=x onerror=alert(1)>"; S.domain = "evil.com"; S.site.builder = "studio"');
  assert.doesNotMatch(g('VIEWS.site()') + g('VIEWS.business()'), /<img src=x/);
});

test('domain and website unlock at Rented Dedicated; resellers use the upstream marketplace', () => {
  const { g } = loadGame({ 'mchost-name': 'X' });
  assert.match(g('VIEWS.business()'), /Upstream marketplace[\s\S]*Unlocks at/);
  assert.match(g('VIEWS.site()'), /Unlocks at/);
  g('S.site.builder = "agency"; S.domain = "old.com"');
  assert.equal(g('presence()'), g('MARKETPLACE'), 'reseller demand ignores domain and site');
  g('S.domain = null; S.site.builder = null; S.stage = 1');
  assert.equal(g('presence()'), .6, 'without a domain after leaving the marketplace');
  assert.match(g('VIEWS.business()'), /Register domain/);
});

test('servers tab: sections fold, stock shows free GB per category and flags low ones', () => {
  const { g, store } = setup('dal');
  g("S.servers.push({ id: 900, name: 'T', loc: S.locs[0].id, sto: 'sata', st: 80, ram: 64, used: 60, kind: 'rent', cpuName: '', cores: '', ramType: '', disks: '' })");
  assert.match(g('stockTable()'), /class="t3">4</, 'Standard: 4 GB free < biggest 8 GB plan');
  assert.match(g('VIEWS.servers()'), /class="srv"/);
  g(`A.fold('loc' + S.locs[0].id); A.fold('resell')`);
  const v = g('VIEWS.servers()');
  assert.doesNotMatch(v, /class="srv"|data-act="resell"/, 'folded sections hide their body');
  assert.match(v, /Budget 0 GB|Standard 4 GB/, 'folded location still shows its stock');
  assert.equal(JSON.parse(store['mchost-fold']).resell, true, 'fold state persists in this browser');
  g("A.fold('resell')");
  assert.match(g('VIEWS.servers()'), /data-act="resell"/);
});

test('the city drawer shows one tab at a time and every tab renders', () => {
  const { g } = setup('fra', { stage: 3 });
  g("A.sel('fra')");
  for (const [t, text] of [['status', 'Manage servers here'], ['transit', 'IP transit'], ['protect', 'Power redundancy'], ['backups', 'Stored on'], ['cables', 'Private cables'], ['move', 'Move to another datacenter']]) {
    const p = g(`A.dtab('${t}'), cityPanel()`);
    assert.ok(p.includes(text), t);
    assert.equal((p.match(/<h2>/g) || []).length <= 2, true, `${t} shows one topic`);
  }
  assert.match(g("A.sel('hel'), A.dtab('move'), cityPanel()"), /Pick your first location|Expand to/, 'a tab a city does not have falls back to its first');
  assert.match(g("A.dtab('city'), cityPanel()"), /Hardware import/);
});

test('servers tab: plan tags filter by every chosen category and clear', () => {
  const { g } = setup('fra', { stage: 2 });
  g("A.resell(pickResell(32)); S.servers.push({ id: 901, name: 'Weak', loc: S.locs[0].id, sto: 'sata', st: 1, ram: 1, used: 0, kind: 'rent', cpuName: '', cores: '', ramType: '', disks: '' })");
  const cats = g("Object.keys(CATS).filter(k => !fits(S.servers.find(s => s.id === 901), k))");
  assert.match(g('VIEWS.servers()'), /<b>Weak<\/b>/);
  g(`A.catF('${cats[0]}')`);
  const v = g('VIEWS.servers()');
  assert.doesNotMatch(v, /<b>Weak<\/b>/);
  assert.match(v, /Clear filters/);
  g("A.catF('')");
  assert.match(g('VIEWS.servers()'), /<b>Weak<\/b>/);
  assert.equal(g('catF.length'), 0);
});
