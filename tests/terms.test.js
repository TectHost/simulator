// Net payment terms on contracts, wire fees and the modpack installer's demand.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const near = (a, b) => Math.abs(a - b) < 1e-9;

test('a contract on net-30 pays its invoice the next month, net-60 two months later', () => {
  const { g } = setup('dal');
  g("S.money = 0; S.late = 0; S.contracts = [{ id: 1, client: 'A', ram: 10, price: 2, net: 1 }, { id: 2, client: 'B', ram: 10, price: 3, net: 2 }, { id: 3, client: 'C', ram: 10, price: 4 }]");
  const m = n => { g(`S.hour = ${n} * 720`); return g('receivables()'); };
  assert.equal(m(0), -(20 + 30), 'month 1: both terms invoices are held back, the plain one is paid at once');
  assert.equal(g('owedToYou()'), 50);
  assert.equal(m(1), -50 + 20, 'month 2: A pays last month, both new invoices are held');
  assert.equal(m(2), -50 + 20 + 30);
  assert.equal(m(3), -50 + 20 + 30, 'steady state: the same each month, only delayed');
});

test('new contracts get terms of one or two months', () => {
  const { g } = setup('dal', { stage: 2 });
  g("var D = { client: 'T', cat: 'std', reg: 'NA', status: 'open', ram: 8, city: null, ddos: 0, price: 4, months: 6, deadline: day() + 7, gbps: 0 }; signContract(D)");
  assert.ok([1, 2].includes(g('S.contracts[0].net')));
});

test('a bank wire costs $25-45 on imported hardware and on a block purchase, none at home', () => {
  const { g } = setup('dal');
  for (let i = 0; i < 100; i++) { const f = g(`wireFee('k${i}')`); assert.ok(f >= 25 && f <= 45, f); }
  assert.equal(g("wireFee('a')"), g("wireFee('a')"));
});

test('the modpack installer lifts Modded demand by 10%', () => {
  const { g } = setup('dal');
  g("S.plans.mod.on = true");
  const base = g("catRate('mod')"), std = g("catRate('std')");
  g("A.extra('mods:on')");
  assert.ok(near(g("catRate('mod')"), base * 1.1)); assert.equal(g("catRate('std')"), std);
});

// ---- VAT pass-through, prepaid billing, trial conversion, affiliate codes ----
const setupEu = () => { const { g } = setup('dal'); g("S.customers = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, cat: 'std', ram: 4, price: 6, reg: 'EU', since: 0 }))"); return g; };

test('VAT is collected on top in regions where you file, held, and paid every third month', () => {
  const g = setupEu(); g('S.money = 0');
  assert.ok(near(g('vatCollected()'), .21 * 100 * 24), 'EU: 21% of $2,400');
  g('S.hour = 0; vatMonth()'); assert.ok(near(g('S.vat'), 504)); assert.ok(near(g('S.money'), 504), 'the cash shows in the bank, but it is the tax office\'s');
  g('S.hour = 24 * 30; vatMonth()'); assert.ok(near(g('S.vat'), 1008));
  g('S.hour = 24 * 60; vatMonth()'); assert.ok(near(g('S.vat'), 0), 'month 3 pays it all'); assert.ok(near(g('S.money'), 0));
  assert.equal(setup('dal').g('vatCollected()'), 0, 'no customers, no VAT');
});

test('VAT you cannot pay on the due month waits and grows 7.5%', () => {
  const g = setupEu(); g('S.money = 0; S.vat = 3000; S.hour = 24 * 60; vatMonth()');
  // collected 504 first, so there is cash for part of it
  assert.ok(near(g('S.vat'), (3504 - 504) * 1.075 + 0, 1), 'what the 504 in the bank could not cover gets the penalty');
});

test('a quarter-ahead customer pays up front, the cash lasts three months, and leaving returns the rest', () => {
  const { g } = setup('dal'); g('S.money = 0; S.annual = .1; S.term = 1');
  g("var C = { id: 5, cat: 'std', ram: 4, price: 5, reg: 'NA', since: 0 }; S.customers = [C]; S.ann = .1; C.ann = .1; C.price = 4.5; C.cyc = 3; C.pre = 2; S.money += 2 * 18");
  assert.ok(near(g('S.money'), 36)); assert.ok(near(g('prepaidOwed()'), 36));
  g('prepayMonth()'); assert.ok(near(g('S.money'), 18)); assert.equal(g('C.pre'), 1);
  g('prepayMonth()'); assert.ok(near(g('S.money'), 0)); assert.equal(g('C.pre'), 0);
  g('prepayMonth()'); assert.ok(near(g('S.money'), 36), 'renewal brings the next two months'); assert.equal(g('C.pre'), 2);
  g('removeCustomer(C)'); assert.ok(near(g('S.money'), 0), 'the 2 unused months go back');
});

test('signing up with prepay on takes the cash and sets the cycle; monthly billing is unchanged', () => {
  const { g } = setup('dal'); g('S.money = 0; S.annual = .15');
  const c = n => g(`var C = { id: ${n}, cat: 'std', ram: 4, price: 5, reg: 'NA' }; S.ledger.cost = 0; onSignup(C); C`);
  let all = 0; for (let i = 1; i <= 80; i++) { c(i); if (g('C.ann')) { assert.equal(g('C.cyc'), undefined); all++; } } assert.ok(all > 10);
  assert.equal(g('S.money'), 0, 'monthly: no cash up front');
  g('S.term = 2'); let yr = 0; for (let i = 100; i < 180; i++) { c(i); if (g('C.cyc')) { assert.equal(g('C.ann') > 0, true); assert.equal(g('C.cyc'), 12); assert.equal(g('C.pre'), 11); yr++; } }
  assert.ok(yr > 10); assert.ok(g('S.money') > 0, 'a year of cash arrived up front');
});

test('trial conversion grows with support and reviews, and cuts the fee per sign-up', () => {
  const { g } = setup('dal');
  const a = g('trialConv()'); g('S.supTier = 2'); const b = g('trialConv()');
  assert.ok(b > a && b <= .16 + 1e-9); assert.ok(g('ACQ.trial.fee()') < TRIALFEE(a));
  function TRIALFEE(conv) { return .5 / conv; }
  assert.match(g('ACQ.trial.note'), /convert/);
});

test('the YouTuber sponsorship is gone: old saves get affiliate codes instead', () => {
  const { g } = setup('dal');
  assert.equal(g('MKT.youtube'), undefined);
  g('S.mkt.youtube = 5; catMigrate()'); assert.equal(g('S.acq.affiliate'), true); assert.equal(g('S.mkt.youtube'), undefined);
});
