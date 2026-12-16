// Glossary tooltips, colour-blind mode, chart toggles, stage tips, share summary and sandbox mode.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame, setup } = require('./load');

test('term() wraps a label in a tooltip and every glossary entry has text', () => {
  const { g } = loadGame();
  assert.match(g("term('PUE', 'Power')"), /<abbr class="gl" tabindex="0" title="Power usage effectiveness[^"]*">Power<\/abbr>/);
  for (const k of ['PUE', '95th percentile', 'ASN', 'PNI', 'BGP', 'RPKI', 'SLA']) assert.ok(g(`GLOSS['${k}'].length`) > 40, k);
  g('A.glossary()');
  assert.match(g("$('#modal').innerHTML"), /Glossary[\s\S]*<dt>ASN<\/dt>/);
});

test('colour-blind mode is remembered per browser', () => {
  const { g, store } = loadGame();
  g('A.cbMode()');
  assert.equal(store['mchost-cb'], '1');
  g('A.cbMode()');
  assert.equal(store['mchost-cb'], '0');
});

test('chart toggles hide a cost category and switch to 24 months', () => {
  const { g } = setup('dal');
  g("S.history = Array.from({ length: 24 }, (_, i) => ({ month: 24 - i, rev: 500, cost: 300, customers: 5 }))");
  assert.match(g('dashCharts()'), /last 12 months/);
  g('A.chartSpan(24)');
  assert.match(g('dashCharts()'), /last 24 months[\s\S]*Month 1</);
  g("A.chartCat('Power')");
  assert.equal(g("chartHide.includes('Power')"), true);
  assert.equal(g("costBars({ Power: 100, Staff: 50 }).includes('<span>Power</span>')"), false);
  assert.equal(g("costBars({ Power: 100, Staff: 50 }).includes('<span>Staff</span>')"), true);
});

test('each stage unlock shows its tip once', () => {
  const { g } = setup('dal');
  g('S.money = 1e7; S.customers = Array.from({ length: 6000 }, () => ({}))');
  g('A.stage()');
  assert.match(g("$('#modal').innerHTML"), /Colocation: racks and IP addresses/);
  g('closeModal(); stageTip(2)');
  assert.doesNotMatch(g("$('#modal').innerHTML"), /Colocation: racks and IP addresses/, 'shown once');
  assert.equal(g('S.tips[2]'), 1);
});

test('share summary names the company, day, peak revenue and customers', () => {
  const { g } = setup('dal');
  g('S.name = "Cubes"; S.peak = 4321; S.peakCust = 99');
  assert.match(g('shareText()'), /^Cubes on BlockHost: day 1, .*peak revenue \$4321\/mo, 99 customers/);
  g('S.ledger = { rev: 800, cost: 100 }; monthEnd()');
  assert.ok(g('S.peak') >= 4321);
});

test('sandbox: unlimited money and no bankruptcy; normal games still go bankrupt', () => {
  const sb = setup('dal'), n = setup('dal');
  sb.g('S.sandbox = true; S.money = -1e6; monthEnd(); sandboxDaily()');
  assert.equal(sb.g('S.over'), false);
  assert.equal(sb.g('S.money'), 5e6);
  n.g('S.money = -1e6; monthEnd()');
  assert.equal(n.g('S.over'), true);
});

test('a New game chosen as sandbox is flagged when the company is founded', () => {
  const { g, store } = loadGame({ 'mchost-name': 'Old Co' });
  store['mchost-sandbox'] = '1';
  g('S = fresh(); sandboxStart()');
  assert.equal(g('S.sandbox'), true);
  assert.equal(store['mchost-sandbox'], undefined);
});

test('New game stores the sandbox choice for the next boot', () => {
  const { g, store } = loadGame({ 'mchost-name': 'Old Co' });
  g('A.newGame(); dlg.onOk({ name: "Sandy", sandbox: "1" })');
  assert.equal(store['mchost-sandbox'], '1');
});
