// Chargebacks with a fraud filter, cyber cover against data loss, and the tax tier on the city drawer.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const crowd = (g, n, bill = 10) => g(`S.customers = []; for (let i = 0; i < ${n}; i++) S.customers.push({ id: i, cat: 'bud', ram: 5, price: ${bill / 5}, sid: 0, since: 1 }); S.staff.support = 5`);

test('chargebacks scale with customers and their bill, a fraud filter halves them and costs its fee', () => {
  const { g } = setup('dal');
  crowd(g, 1000);
  const base = g('chargebacks()');
  assert.ok(Math.abs(base - 1000 * .005 * (10 + 15)) < 1e-6, 'bill + fee per dispute: ' + base);
  g('A.fraud()'); assert.ok(Math.abs(g('chargebacks()') - (base / 2 + 99)) < 1e-6);
  g('A.fraud()'); assert.equal(g('S.fraud'), false);
});

test('too little support attracts 1.5x the disputes, and an empty company has none', () => {
  const { g } = setup('dal');
  crowd(g, 1000); const ok = g('chargebacks()');
  g('S.staff.support = 0'); assert.ok(Math.abs(g('chargebacks()') - ok * 1.5) < 1e-6);
  g('S.customers = []'); assert.equal(g('chargebacks()'), 0);
});

test('cyber cover costs a share of revenue within limits and halves a data-loss event', () => {
  const { g } = setup('dal');
  assert.equal(g('cyberCost()'), 0); assert.equal(g('dataLossCut()'), 1);
  g('A.cyber()');
  assert.equal(g('cyberCost()'), 50, 'minimum');
  assert.equal(g('dataLossCut()'), .5);
  assert.ok(g("costs()['Cyber cover']") >= 50);
  crowd(g, 4000, 100); assert.equal(g('cyberCost()'), 1500, 'cap');
});

test('a data-loss fault without backups costs half the reputation and half the customers with cover', () => {
  const run = cover => {
    const { g } = setup('dal');
    g(`Math.random = () => .5; S.cyber = ${cover}; S.rep = 60; S.backups = 0; S.servers.push({ id: 77, loc: S.locs[0].id, kind: 'rent', mo: 10, ram: 64, used: 40, st: 70, sto: 'sata', name: 'T #77' });
      for (let i = 0; i < 10; i++) S.customers.push({ id: i + 1, name: 'c' + i, cat: 'bud', ram: 4, price: 2, sid: 77, loc: S.locs[0].id, since: 1 });
      var s = S.servers.find(x => x.id === 77); hwFault(s, 'disk')`);
    return { rep: g('S.rep'), left: g('S.customers.filter(c => c.sid === 77).length') };
  };
  const a = run(false), b = run(true);
  assert.ok(60 - b.rep < 60 - a.rep, `reputation lost ${60 - b.rep} < ${60 - a.rep}`);
  assert.ok(b.left > a.left, `customers kept ${b.left} > ${a.left}`);
});

test('the city drawer shows its region\'s tax with a $ tier', () => {
  const { g } = setup('dal');
  assert.equal(g('taxTier({ reg: "NA" })'), 1); assert.equal(g('taxTier({ reg: "OC" })'), 2); assert.equal(g('taxTier({ reg: "SA" })'), 3);
  assert.match(g('cityPane(CITIES.find(c => c.id === "dal"))'), /Corporate tax<\/td><td class="t1">21\.0% \(\$\)/);
});

test('the Services tab has the card', () => {
  assert.match(setup('dal').g('VIEWS.business()'), /Fraud and cyber cover/);
});
