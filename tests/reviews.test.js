// Review score (display) and wholesale reseller clients.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const crowd = (g, n) => g(`S.customers = Array.from({ length: ${n} }, (_, i) => ({ id: i, cat: 'std', ram: 4, price: marketPrice('std') }))`);

test('a clean company with enough support reads 4.8-5.0 stars, and each part pulls it down', () => {
  const { g } = setup('dal');
  g('S.locs.forEach(l => { l.dh = 0; l.t0 = day() - 200; })'); crowd(g, 400); g('S.staff.support = 1');
  const base = g('reviews().stars');
  assert.ok(base > 4.4 && base <= 5, 'stars ' + base);
  g('S.staff.support = 0'); assert.ok(g('reviews().stars') < base, 'less support, fewer stars');
  g('S.staff.support = 1; S.locs.forEach(l => { l.dh = 24 * 200 * .02; })'); assert.ok(g('reviews().stars') < base - .4, 'a 2% outage record costs stars');
});

test('lag and prices move the score, and it stays between 1 and 5', () => {
  const { g } = setup('dal');
  crowd(g, 10); g('S.staff.support = 5');
  const a = g('reviews().parts.Value');
  g("S.customers.forEach(c => c.price *= 2)"); assert.ok(g('reviews().parts.Value') < a);
  g('S.customers = []; S.staff.support = 0'); const r = g('reviews().stars'); assert.ok(r >= 1 && r <= 5);
  assert.match(g('reviewLine()'), /Reviews \d\.\d\/5 · Uptime \d+% · Support \d+% · Lag \d+% · Value \d+%/);
});

test('the Reputation card shows the line', () => assert.match(setup('dal').g('VIEWS.dash()'), /Reviews \d\.\d\/5/));

test('resellers pay 40% under market and are part of the deal mix', () => {
  const { g } = setup('dal', { stage: 2 });
  assert.ok(g("CLIENT_KINDS.some(k => k.res)"));
  let found = 0;
  for (let i = 0; i < 600 && !found; i++) {
    g(`Math.random = (() => { let n = ${i} * 104729 + 5; return () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647); })(); S.mail = []; S.hour = ${i} * 24; maybeDeal()`);
    const d = g('S.mail.find(m => m.deal?.res)?.deal');
    if (d) { found++; const m = g(`marketPrice('${d.cat}')`); assert.ok(d.price < m * 1.35 * .6 + .02 && d.price > m * .95 * .6 - .02, `price ${d.price} vs market ${m}`); }
  }
  assert.ok(found, 'a reseller offer appears');
});

test('a reseller contract can end suddenly, other contracts cannot', () => {
  const { g } = setup('dal', { stage: 2 });
  g("S.contracts = []; for (let i = 0; i < 3000; i++) S.contracts.push({ id: 5000 + i, client: 'R' + i, cat: 'std', ram: 8, price: 2, months: 6, until: 1e9, loc: S.locs[0].id, res: i % 2 ? 1 : undefined })");
  g('dailyMail()');
  const left = g('S.contracts.length'), plain = g('S.contracts.filter(k => !k.res).length');
  assert.equal(plain, 1500, 'plain contracts stay');
  assert.ok(left < 3000 && left > 3000 - 1500 * .01, `about 0.13% of 1500 resellers leave: ${3000 - left}`);
});

test('customers nobody can look after leave faster: churn x (1 + 0.4 x unanswered share)', () => {
  const { g } = setup('dal');
  crowd(g, 1000); g('S.staff.support = 0');
  const share = 1 - 150 / 1000;
  assert.ok(Math.abs(g('unanswered()') - share) < 1e-9);
  assert.ok(Math.abs(g('churnMod({})') - (1 + .4 * share)) < 1e-9);
  g('S.staff.support = 2'); assert.equal(g('unanswered()'), 0); assert.equal(g('churnMod({})'), 1);
});

test('reviews move demand by -3% to +5% and the Lag part follows TPS', () => {
  const { g } = setup('dal');
  g('S.locs.forEach(l => { l.dh = 0; l.t0 = day() - 200; })');
  g("S.servers = [{ id: 1, loc: S.locs[0].id, kind: 'rent', mo: 1, ram: 100, used: 100, st: 70, sto: 'sata', name: 'a' }]");
  crowd(g, 50); g("S.customers.forEach(c => { c.sid = 1; c.ram = 2; })"); g('S.staff.support = 1');
  assert.ok(g('reviewMult()') >= 1 && g('reviewMult()') <= 1.05, 'a good company gets the bonus');
  assert.ok(Math.abs(g('avgTps()') - 17.5) < 1e-6, 'a full server at the evening peak');
  g('S.servers[0].used = 130'); assert.ok(g('avgTps()') < 13); assert.ok(g('reviews().parts.Lag') < .2, 'an oversold server hurts the Lag part');
  g('S.customers = []; S.staff.support = 0'); assert.equal(g('reviewMult()'), 1, 'fewer than 20 customers: no effect');
});
