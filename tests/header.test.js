// Settings > Header: each header stat can be hidden, kept per browser.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('header stats can be hidden and shown again, and the choice is remembered', () => {
  const { g, store } = setup('dal');
  assert.deepEqual(Object.keys(JSON.parse(g('JSON.stringify(HEAD_STATS)'))), ['money', 'pending', 'date', 'rep', 'custs', 'ram', 'stage']);
  assert.match(g('headStats()'), /Payday<\/span><button data-act="headStat" data-arg="pending" class="on" >Shown/);
  g("A.headStat('pending'); A.headStat('rep')");
  assert.deepEqual(JSON.parse(store['mchost-head-off']), { pending: true, rep: true });
  assert.match(g('headStats()'), /data-arg="pending" class="" >Hidden/);
  g("A.headStat('pending')");
  assert.deepEqual(JSON.parse(store['mchost-head-off']), { pending: false, rep: true });
});

test('the Dashboard Status card shows every header stat, hidden or not', () => {
  const { g } = setup('dal');
  g("A.headStat('money'); A.headStat('stage')");
  const html = g('VIEWS.dash()');
  for (const label of ['Balance', 'Payday', 'Date', 'Reputation', 'Customers', 'RAM used', 'Stage']) assert.match(html, new RegExp(`<td>${label}</td>`));
  assert.ok(html.includes(g('money(S.money)')) && html.includes(g('STAGES[S.stage].name')));
});

test('the red badges of mail, news and inventory can be turned off', () => {
  const { g } = setup('dal');
  g("S.mail = [{ read: false }, { read: false }]; S.news = [{ read: false }]; tab = 'dash'; renderNav()");
  assert.equal(g("$('#nb-inbox').textContent"), 2);
  assert.equal(g("$('#nb-overview').textContent"), 1);
  g("A.headStat('badge:inbox'); A.headStat('badge:news')");
  assert.equal(g("$('#nb-inbox').textContent"), '');
  assert.equal(g("$('#nb-overview').textContent"), '');
  assert.match(g('headStats()'), /Unread mail count<\/span><button data-act="headStat" data-arg="badge:inbox" class="" >Hidden/);
  g("A.headStat('badge:inbox')");
  assert.equal(g("$('#nb-inbox').textContent"), 2, 'back on');
});
