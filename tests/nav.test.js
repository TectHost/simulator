// Navigation: sections with pages, pages hidden until their stage, "New" marks and badges.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('every page belongs to one section, and VIEWS has them all', () => {
  const { g } = setup('dal');
  const pages = g('JSON.stringify(SECTIONS.flatMap(s => s.tabs))');
  const list = JSON.parse(pages);
  assert.equal(new Set(list).size, list.length, 'no page in two sections');
  assert.ok(g(`${pages}.every(t => typeof VIEWS[t] === 'function' && PAGES[t])`));
  assert.equal(g('SECTIONS.length'), 6);
});

test('later pages stay hidden until their stage, then are marked New and announced once', () => {
  const { g } = setup('dal', { stage: 0 });
  g("S.seen = {}; seenMigrate(); S.seen = undefined; seenMigrate(); tab = 'plans'; renderNav()");
  assert.doesNotMatch(g("$('#subnav').innerHTML"), /data-tab="transit"/, 'Transit is hidden before Tier 2');
  g('S.stage = 4; renderNav()');
  assert.match(g("$('#subnav').innerHTML"), /data-tab="transit"[^>]*>Transit <i id="pb-transit" class="badge"><\/i><i class="badge new">New/);
  assert.match(g("$('#nav').innerHTML"), /Sales <i[^>]*><\/i><i class="badge new">/, 'the section shows it too');
  assert.equal(g('S.seen.transit'), 0, 'announced');
  g("tab = 'transit'; renderNav()");
  assert.equal(g('S.seen.transit'), 1);
  assert.doesNotMatch(g("$('#subnav').innerHTML"), /badge new/);
});

test('a section opens the page you used last there, and badges add up on the section', () => {
  const { g } = setup('dal', { stage: 2 });
  g("tab = 'finance'; renderNav(); tab = 'dash'; renderNav()");
  assert.match(g("$('#nav').innerHTML"), /data-tab="finance"[^>]*>Company/);
  g("S.news = [{ read: false }, { read: false }]; S.stock = [{}]; renderNav()");
  assert.equal(g("$('#nb-infra').textContent"), 1);
  assert.match(g("$('#advN').textContent"), /^\d+\/\d+$/);
});

test('each section reopens its last page, also after a reload', () => {
  const { loadGame } = require('./load');
  const { g, store } = setup('dal', { stage: 2 });
  g("tab = 'plans'; render(true); tab = 'customers'; render(true); tab = 'inbox'; render(true)");
  assert.match(g("$('#nav').innerHTML"), /data-tab="customers"[^>]*>Sales/, 'Sales opens Customers, the 2nd page');
  assert.equal(JSON.parse(store['mchost-pages']).sales, 'customers');
  const again = loadGame({ ...store });
  again.g("tab = 'dash'; renderNav()");
  assert.match(again.g("$('#nav').innerHTML"), /data-tab="customers"[^>]*>Sales/, 'remembered after a reload');
});
