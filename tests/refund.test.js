// Refund requests: only in the first week, from a hash of customer and day (no random numbers), costing the first month's fee.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const add = (g, since) => g(`S.servers.push({ id: 77, loc: S.locs[0].id, kind: "rent", mo: 10, ram: 16, used: 4, st: 70, sto: "sata", name: "T #77" });
  S.customers.push({ id: 78, name: "Bob", cat: "bud", ram: 4, price: 2, sid: 77, loc: S.locs[0].id, since: ${since} })`);

test('after the first week nobody asks for a refund', () => {
  const { g } = setup('dal'); add(g, -20);
  g('S.rep = 0');
  for (let d = 0; d < 400; d++) { g(`S.hour = ${d} * 24`); assert.equal(g('refunds(S.customers[0], 0)'), false); }
});

test('a refund frees the RAM, costs the first month and is logged', () => {
  const { g } = setup('dal'); add(g, 1);
  g('S.rep = 0; S.hour = 24');
  let asked = false;
  for (let d = 1; d < 7 && !asked; d++) {
    // search deterministic days (the draw depends on the day), with 100% overload so it is likely
    g(`S.hour = ${d} * 24`); asked = g('refunds(S.customers[0], 50)') || false;
  }
  assert.equal(asked, true);
  assert.equal(g('S.servers.find(s => s.id === 77).used'), 0);
  assert.equal(g('S.refunded'), 8);
  assert.equal(g('S.ledger.cost'), 8);
});

test('about 1.4% a week at reputation 50, more when it is low or the server is overloaded', () => {
  const { g } = setup('dal'); add(g, 1);
  const rate = (rep, over) => g(`S.rep = ${rep}; var n = 0; for (let i = 0; i < 20000; i++) {
    const c = { id: i, name: 'x', ram: 4, price: 2, sid: 77, since: day() }; S.servers.find(s => s.id === 77).used = 4; if (refunds(c, ${over})) n++; } n / 20000`);
  const base = rate(50, 0);
  assert.ok(base > .0015 && base < .0027, 'daily rate near 0.2%: ' + base);
  assert.ok(rate(0, 0) > base * 1.7);
  assert.ok(rate(100, 0) < base * .6);
  assert.ok(rate(50, .5) > base * 2.5);
});
