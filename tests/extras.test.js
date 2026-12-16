// Plan add-ons: DDoS filtering, dedicated cores, custom domain, modpack installer.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const game = (cat = 'bud') => {
  const x = setup('dal', { stage: 2 });
  x.g(`S.money = 0; S.servers.push({ id: 77, loc: S.locs[0].id, kind: "rent", mo: 10, ram: 64, used: 4, st: 70, sto: "sata", name: "T #77" });
    var C = { id: 5, name: "Bob", cat: "${cat}", ram: 4, price: 2, sid: 77, loc: S.locs[0].id, since: day(), reg: "NA" }; S.customers.push(C)`);
  return x;
};

test('start/stop and price steps stay inside the limits', () => {
  const { g } = game();
  g("A.extra('domain:on')"); assert.equal(g('S.extras.domain.on'), true);
  for (let i = 0; i < 80; i++) g("A.extra('domain:0.25')"); assert.equal(g('S.extras.domain.price'), 15);
  for (let i = 0; i < 80; i++) g("A.extra('domain:-0.25')"); assert.equal(g('S.extras.domain.price'), .25);
  g("A.extra('domain:on')"); assert.equal(g('S.extras.domain.on'), false);
});

test('only add-ons that are on sell, and the take follows the price', () => {
  const { g } = game();
  g("A.extra('domain:on')");
  let n = 0; for (let i = 0; i < 400; i++) { g(`var D = { id: ${i + 100}, cat: 'bud', ram: 4, price: 2 }; exSign(D)`); if (g('D.ex?.domain')) n++; assert.equal(g('D.ex?.cores'), undefined); }
  assert.ok(n > 50 && n < 110, 'about 20% at market price: ' + n);
  g("A.extra('domain:2')"); // 3x the market price
  let m = 0; for (let i = 0; i < 400; i++) { g(`var D = { id: ${i + 900}, cat: 'bud', ram: 4, price: 2 }; exSign(D)`); if (g('D.ex?.domain')) m++; }
  assert.ok(m < n / 2, `dearer sells less: ${m} vs ${n}`);
});

test('the modpack installer only sells to Modded and Premium plans', () => {
  const { g } = game();
  g("A.extra('mods:on')");
  for (let i = 0; i < 200; i++) { g(`var D = { id: ${i + 100}, cat: 'bud', ram: 4 }; exSign(D)`); assert.equal(g('D.ex?.mods'), undefined); }
  let n = 0; for (let i = 0; i < 200; i++) { g(`var D = { id: ${i + 100}, cat: 'mod', ram: 4 }; exSign(D)`); if (g('D.ex?.mods')) n++; }
  assert.ok(n > 20, 'modded customers buy it: ' + n);
});

test('revenue, cost and the DDoS requirement', () => {
  const { g } = game();
  g("C.ex = { ddos: 3.5, domain: 1 }; S.locs[0].ddos = 0");
  assert.equal(g('exBill(C)'), 1, 'the filtering is not billed without DDoS protection there');
  assert.ok(Math.abs(g('exCostAt(S.locs[0])') - 4 * .01) < 1e-9);
  g('S.locs[0].ddos = 1');
  assert.equal(g('exBill(C)'), 4.5); assert.equal(g('exRev()'), 4.5);
  assert.ok(Math.abs(g('exCostAt(S.locs[0])') - 4 * (.01 + .12)) < 1e-9);
  assert.equal(g("revenues()['Plan add-ons']"), 4.5);
  assert.equal(g('revAt(S.locs[0])'), g('C.ram * C.price') + 4.5);
});

test('the card lists every add-on', () => {
  const html = game().g('extrasCard()');
  for (const n of ['Premium DDoS filtering', 'Dedicated CPU cores', 'Custom domain', 'Modpack installer']) assert.ok(html.includes(n), n);
});
