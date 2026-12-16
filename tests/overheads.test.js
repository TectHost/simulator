// Payment fees, payroll taxes and the school-year demand curve.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('card fees start at Rented Dedicated and fall with each stage', () => {
  const { g } = setup('dal', { stage: 0 });
  assert.equal(g("costs()['Payment fees']"), 0);
  assert.ok(g('FEES.card.every((r, i) => i < 2 || r <= FEES.card[i - 1])'));
  assert.ok(g('FEES.card[1] === .029'));
});

test('payroll taxes are 12% on top of salaries', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.staff.support = 2');
  assert.ok(Math.abs(g("costs()['Payroll taxes']") - 3000 * .12) < 1e-9);
});

test('seasonal demand averages 1 over a year and peaks in summer', () => {
  const { g } = setup('dal');
  const avg = g('Array.from({ length: 360 }, (_, i) => seasonal(i + 1)).reduce((a, b) => a + b) / 360');
  assert.ok(Math.abs(avg - 1) < 1e-9);
  assert.ok(g('seasonal(195) > 1.11 && seasonal(15) < .89'));
});

test('resale value falls 10 points a year to a 10% floor', () => {
  const { g } = setup('dal', { stage: 2, money: 1e5 });
  g('var X = { up: 1000, since: S.hour }');
  assert.equal(g('resale(X)'), 550);
  g('S.hour += 360 * 24 * 2');
  assert.ok(Math.abs(g('resale(X)') - 350) < 1e-6);
  g('S.hour += 360 * 24 * 10');
  assert.equal(g('resale(X)'), 100);
});

test('carrier hotels bill a cross-connect per paid carrier; budget colos do not', () => {
  const { g } = setup('fra', { stage: 2, money: 1e6 });
  g("var H = { id: 99, city: 'fra', fac: facOfType('fra', 'hotel'), tr: { cheap: 2, he: 1 }, racks: 0, ddos: 0 }");
  assert.equal(g("locCosts(H)['Cross-connects']"), 300);
  assert.equal(g("locCosts(S.locs[0])['Cross-connects']"), 0);
});

test('a server card shows what its customers pay against what it costs', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.servers.push({ id: 77, loc: S.locs[0].id, kind: "rent", mo: 50, ram: 16, used: 4, st: 70, sto: "sata", name: "T #77", cpuName: "x", cores: "x", ramType: "x", disks: "x" }); S.customers.push({ id: 78, cat: "bud", ram: 4, price: 2, sid: 77, loc: S.locs[0].id })');
  assert.equal(g('srvRev(S.servers.find(s => s.id === 77))'), 8);
});

function ownServer() {
  const game = setup('dal', { stage: 2, money: 1e6 });
  game.g("A.rack(1); S.build = { cpu: 'r5x', ram: 64, sto: 'hdd' }; A.build();");
  return game;
}

test('new owned servers repair parts for free for 3 years; a rented colo still bills remote hands', () => {
  const { g } = ownServer();
  const hands = g('REMOTE_HANDS * rentMult(S.locs[0])');
  let m = g('S.money'); g("hwFault(S.servers[0], 'ram')");
  assert.ok(Math.abs(m - g('S.money') - hands) < 1e-6, 'warranty covers the parts, not the visit');
  g('S.staff.sysadmin = 1'); m = g('S.money'); g("hwFault(S.servers[0], 'ram')");
  assert.equal(g('S.money'), m, 'a sysadmin goes to the rack himself');
  g('S.staff.sysadmin = 0; S.hour += 1100 * 24'); m = g('S.money'); g("hwFault(S.servers[0], 'ram')");
  assert.ok(m - g('S.money') > hands + 1, 'out of warranty the parts cost money');
});

test('cash forecast follows the run-rate and warns before the bank closes the account', () => {
  const { g } = setup('dal', { stage: 1, money: 1000 });
  g('S.ledger = { rev: 0, cost: 0 }');
  const f = g('forecast()');
  assert.equal(f.length, 3);
  assert.ok(Math.abs(f[1] - f[0] - g('monthlyRev() - monthlyCosts()')) < 1e-6);
  g('S.money = -1e6');
  assert.match(g('forecastCard()'), /bank closes your account/);
});

test('uptime drops with offline hours and recovers as they fade', () => {
  const { g } = setup('dal');
  g('var L = S.locs[0]; L.t0 = day() - 100; L.dh = 0');
  assert.equal(g('uptime(L)'), 1);
  g('offline(L, 24, "x", "x", 3)');
  assert.ok(Math.abs(g('uptime(L)') - (1 - 24 / 2400)) < 1e-9);
  g('L.dh *= .4');
  assert.ok(g('uptime(L)') > .995);
});

test('break-even is the cost share of the market price, and the Plans tab flags plans under it', () => {
  const { g } = setup('dal', { stage: 1 });
  assert.equal(g('costShare()'), 0);
  g('S.servers.push({ id: 77, loc: S.locs[0].id, kind: "rent", mo: 100, ram: 16, used: 10, st: 70, sto: "sata", name: "T #77" }); S.customers.push({ id: 78, cat: "std", ram: 10, price: 2, sid: 77, loc: S.locs[0].id, since: 1 }); S.plans.bud.price = .1');
  const f = g('monthlyCosts() / monthlyRev()');
  assert.ok(Math.abs(g('costShare()') - f) < 1e-9);
  assert.ok(Math.abs(g("breakEven('bud')") - f * g("marketPrice('bud')")) < 1e-9);
  assert.match(g('VIEWS.plans()'), /below break-even \$\d+\.\d\d</);
  g('S.plans.bud.price = 99; S.plans.std.price = 99');
  assert.ok(!/below break-even/.test(g('VIEWS.plans()')));
});

test('the big Minecraft update lands on day 60 and every 180 days, and is never a random event', () => {
  const { g } = setup('dal');
  g('S.hour = 58 * 24; S.nextNews = 1e9; announce()');
  assert.equal(g('S.news.length'), 0, 'not yet');
  g('S.hour = 59 * 24; announce()');
  assert.equal(g('S.news[0].title'), 'Big Minecraft update released');
  g('announce()');
  assert.equal(g('S.news.length'), 1, 'once per cycle');
  g('S.hour = 239 * 24; announce()');
  assert.equal(g('S.news.length'), 2);
  assert.ok(g('Array.from({ length: 200 }, () => { S.release = 99; S.nextNews = 0; announce(); return S.news[0].title; }).every(t => !/Minecraft update/.test(t))'));
});

test('a built server shows its age, warranty and resale value', () => {
  const { g } = setup('dal', { stage: 2, money: 1e6 });
  g("A.rack(1); S.build = { cpu: 'r5x', ram: 64, sto: 'hdd' }; A.build(); S.hour += 400 * 24");
  assert.match(g('VIEWS.servers()'), /1\.1 yr old · warranty 1\.9 yr left · resale/);
});

test('retention table: GB signed per month against what is still hosted', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.coh = { 1: 20 }; S.customers.push({ id: 90, cat: "bud", ram: 8, price: 2, sid: 0, loc: S.locs[0].id, since: 3 }, { id: 91, cat: "bud", ram: 4, price: 2, sid: 0, loc: S.locs[0].id, since: 40 })');
  assert.equal(g('JSON.stringify(cohorts().map(c => [c.m, c.joined, c.left]))'), '[[1,20,8]]');
  assert.match(g('cohortCard()'), /40\.0%/);
});

test('insurance: premium on owned hardware, pays 80% of a repair above the deductible, nothing under warranty', () => {
  const { g } = ownServer();
  const up = g('S.servers[0].up');
  g('A.insure()'); assert.equal(g('S.insured'), true);
  assert.ok(Math.abs(g("costs().Insurance") - up * .01 / 12) < 1e-9);
  g('S.hour += 1100 * 24; S.staff.sysadmin = 1'); // out of warranty
  const cost = g("faultCost(S.servers[0], 'cpu')");
  const m = g('S.money'); g("hwFault(S.servers[0], 'cpu')");
  assert.ok(Math.abs(m - g('S.money') - (cost - (cost - 200) * .8)) < 1e-6);
  g('A.insure()'); assert.equal(g('costs().Insurance'), 0);
});

test('insurance needs Colocation', () => {
  const { g } = setup('dal', { stage: 1 });
  g('A.insure()'); assert.ok(!g('S.insured'));
});

test('corporate tax: half rate on the first $50k, losses carry forward, paid at the 12th payday from cash', () => {
  const { g } = setup('dal', { stage: 1, money: 1e6 });
  const year = (rev, cost) => g(`S.history = Array.from({ length: 12 }, (_, i) => ({ month: 12 - i, rev: ${rev}, cost: ${cost}, customers: 0 })); S.hour = 11 * 30 * 24; taxMonth()`);
  assert.ok(Math.abs(g('taxOn(100000)') - .21 * (25000 + 50000)) < 1e-6);
  assert.equal(g('taxOn(-5)'), 0);
  const m = g('S.money'); year(2000, 1000); // $12,000 profit
  assert.ok(Math.abs(m - g('S.money') - .21 * .5 * 12000) < 1e-6);
  year(1000, 2000); // a $12,000 loss
  assert.equal(g('S.taxLoss'), 12000);
  const m2 = g('S.money'); year(3000, 1000); // $24,000 profit, $12,000 absorbed by the loss
  assert.ok(Math.abs(m2 - g('S.money') - .21 * .5 * 12000) < 1e-6);
  assert.equal(g('S.taxLoss'), 0);
  g('S.money = 100; S.taxDue = 0; S.hour = 11 * 30 * 24'); year(5000, 1000);
  assert.equal(g('S.money'), 0, 'only what is in the bank is paid');
  assert.ok(g('S.taxDue') > 0);
});

test('no tax before the 12th payday', () => {
  const { g } = setup('dal', { stage: 1, money: 1e6 });
  const m = g('S.money'); g('S.history = [{ month: 5, rev: 9e5, cost: 0, customers: 0 }]; S.hour = 4 * 30 * 24; taxMonth()');
  assert.equal(g('S.money'), m);
});

test('hardware bought during the year is written off against its profit', () => {
  const { g } = setup('dal', { stage: 1, money: 1e6 });
  g('S.history = Array.from({ length: 12 }, (_, i) => ({ month: 12 - i, rev: 2000, cost: 1000, customers: 0 })); S.hour = 11 * 30 * 24; S.capex = 5000');
  const m = g('S.money'); g('taxMonth()');
  assert.ok(Math.abs(m - g('S.money') - .21 * .5 * 7000) < 1e-6, '$12,000 profit minus $5,000 of hardware is taxed at half rate'); assert.equal(g('S.capex'), 0);
});

test('support desk: 0.15 tickets per customer a month, the owner covers 150 customers and each agent 500 more', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.customers = Array.from({ length: 400 }, (_, i) => ({ id: i, cat: "bud", ram: 1, price: 1, sid: 0, loc: 0, since: 1 }))');
  assert.equal(g('supportCap()'), 150);
  assert.ok(Math.abs(g('tickets().month') - 60) < 1e-6);
  assert.ok(Math.abs(g('tickets().answered') - 22.5) < 1e-6);
  assert.match(g('ticketLine()'), /38 a month go unanswered: hire support/);
  g('S.staff.support = 1');
  assert.equal(g('supportCap()'), 650);
  assert.ok(!/unanswered/.test(g('ticketLine()')));
});

test('regional pricing: a price factor per region, clamped, and the plan price follows it', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.plans.bud.price = 2');
  assert.equal(g("priceFor('bud', 'SA')"), 2);
  g("A.regPrice('SA,-0.2')"); g("A.regPrice('SA,-0.2')");
  assert.equal(g('regMult("SA")'), .6);
  assert.equal(g("priceFor('bud', 'SA')"), 1.2);
  assert.equal(g("priceFor('bud', 'EU')"), 2);
  for (let i = 0; i < 20; i++) g("A.regPrice('SA,-0.05')");
  assert.equal(g('regMult("SA")'), .5, 'floor');
  for (let i = 0; i < 40; i++) g("A.regPrice('SA,0.05')");
  assert.equal(g('regMult("SA")'), 1.5, 'ceiling');
  g("A.regPrice('SA,-0.5')");
  assert.ok(g('!("SA" in S.reg)'), 'back at 100% the entry is dropped');
});

test('a cheaper region draws a bigger share of sign-ups; the month-end bill moves its customers to the regional price', () => {
  const { g } = setup('dal', { stage: 1, money: 1e5 });
  g("A.regPrice('SA,-0.2'); S.customers = [{ id: 1, cat: 'bud', ram: 2, price: 2, reg: 'SA', sid: 0, loc: S.locs[0].id, since: 1 }, { id: 2, cat: 'bud', ram: 2, price: 2, reg: 'EU', sid: 0, loc: S.locs[0].id, since: 1 }]; S.plans.bud.price = 2; S.hour = 400 * 24; reprice()");
  assert.equal(g('S.customers.find(c => c.id === 1).price'), 1.6);
  assert.equal(g('S.customers.find(c => c.id === 2).price'), 2);
  assert.ok(Math.abs(g('clamp(regMult("SA") ** -2, .15, 3)') - 1 / .64) < 1e-9);
  assert.match(g('regionCard()'), /80\.0%/);
});
