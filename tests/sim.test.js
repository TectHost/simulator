// Customers, monthly billing, market news.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('a new customer is placed on a fitting server and RAM usage is tracked', () => {
  const { g } = setup('dal');
  g("A.resell(pickResell(32)); Math.random = () => 0; newCustomer()");
  assert.equal(g('S.customers.length'), 1);
  const c = g('S.customers[0]');
  assert.equal(c.cat, 'bud');
  assert.equal(g('S.servers[0].used'), c.ram);
  g('removeCustomer(S.customers[0])');
  assert.equal(g('S.servers[0].used'), 0);
});

test('a sale is lost when no server meets the plan requirements', () => {
  const { g } = setup('dal');
  g("A.resell(pickResell(32)); for (const k in S.plans) S.plans[k].on = k === 'pre'; Math.random = () => 0; newCustomer()");
  assert.equal(g('S.customers.length'), 0);
  assert.equal(g('S.lost'), 1);
  assert.match(g('S.log[0]'), /no hardware for Premium/);
});

test('days accrue into the ledger; money only moves at month end', () => {
  const { g } = setup('dal');
  g("A.resell(pickResell(32)); Math.random = () => 0; newCustomer(); Math.random = () => .99");
  const before = g('S.money');
  g('S.hour = 24; daily()');
  assert.equal(g('S.money'), before);
  assert.ok(Math.abs(g('S.ledger.rev') - g('monthlyRev()') / 30) < 1e-9);
  g(`S.hour = 24 * (MONTH - 1); daily()`); // day 30: settle
  assert.ok(Math.abs(g('S.money') - (before + g('S.history[0].rev - S.history[0].cost'))) < 1e-6);
  assert.equal(g('S.ledger.rev + S.ledger.cost'), 0);
  assert.equal(g('S.history.length'), 1);
  assert.match(g('S.mail[0].subject'), /Statement for month 1/);
});

test('ending a month deep in debt is bankruptcy', () => {
  const { g } = setup('dal');
  g('S.money = -3000; S.hour = 24 * (MONTH - 1); daily()');
  assert.equal(g('S.over'), true);
});

test('cheaper prices than the market bring more demand', () => {
  const { g } = setup('dal');
  const normal = g('demand()');
  g('S.plans.bud.price = 1; S.plans.std.price = 2');
  assert.ok(g('demand()') > normal);
});

test('news events move the market and fade back', () => {
  const { g } = setup('dal');
  g('S.nextNews = 0; Math.random = () => 0; announce()'); // EVENTS[0]: budget price war
  assert.equal(g('S.news[0].title'), g('EVENTS[0].title'));
  assert.ok(Math.abs(g('marketPrice("bud")') - g('CATS.bud.ref') * .85) < 1e-9);
  assert.equal(g('S.nextNews'), g('day() + NEWS_GAP[0]'));
  g('S.market.cat.mod.d = 2; fadeMarket()');
  assert.ok(Math.abs(g('S.market.cat.mod.d') - (2 - g('MARKET_FADE'))) < 1e-9);
});

test('outages hurt reputation less with backups and sysadmins', () => {
  const { g } = setup('dal');
  g('S.rep = 50; hitRep(10, "test")');
  assert.equal(g('S.rep'), 40);
  g('S.rep = 50; S.backups = 2; S.staff.sysadmin = 5; hitRep(10, "test")');
  assert.equal(g('S.rep'), 50 - Math.ceil(10 * .25 * .5));
});

test('dashboard trend keeps one point a day for the last 90 days, and old saves without it still render', () => {
  const { g } = setup('dal');
  g('delete S.trend; for (let i = 0; i < 100; i++) { S.hour += 24; daily(); }');
  assert.equal(g('S.trend.length'), 90);
  assert.equal(g('S.trend.at(-1).d'), g('day()'));
  assert.match(g('VIEWS.dash()'), /Cash, last 90 days/);
});

test('equally close locations share new customers instead of the first filling up', () => {
  const { g } = setup('fra', { stage: 1 });
  g(`A.resell(pickResell(32)); A.sel('ams'); A.open(facilitiesIn('ams')[0][0]); S.at = S.locs[1].id; A.resell(pickResell(32));
    let x = 0; Math.random = () => (x = (x * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 400 && S.customers.length < 8; i++) newCustomer();`);
  const [a, b] = g('S.locs.map(l => S.customers.filter(c => c.loc === l.id).length)');
  assert.ok(a > 0 && b > 0, `fra ${a}, ams ${b}`);
});
