// TPS and noisy neighbours.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const near = (a, b) => Math.abs(a - b) < 1e-9;
const game = used => {
  const x = setup('dal', { stage: 2 });
  x.g(`S.servers = []; S.customers = [];
    for (const id of [77, 78]) S.servers.push({ id, loc: S.locs[0].id, kind: 'rent', mo: 10, ram: 64, used: 0, st: 70, sto: 'sata', name: 'T #' + id });
    for (let i = 0; i < 8; i++) { S.customers.push({ id: 100 + i, name: 'c' + i, cat: 'bud', ram: ${used} / 8, price: 2, sid: 77, loc: S.locs[0].id, since: 1, reg: 'NA' }); }
    S.servers[0].used = ${used}`);
  return x;
};

test('TPS is 20 up to 92% full in one time zone (1.25x evening peak), then falls 2.5 per 0.1 of peak load', () => {
  const { g } = game(32);
  assert.equal(g('tps(S.servers[0])'), 20);
  g('S.servers[0].used = 58.88'); assert.ok(near(g('tps(S.servers[0])'), 20), '92% x 1.25 = 1.15: no stress yet');
  g('S.servers[0].used = 64'); assert.ok(near(g('tps(S.servers[0])'), 17.5), 'full at the peak');
  g('S.servers[0].used = 70.4'); assert.ok(near(g('tps(S.servers[0])'), 14.375));
  g('S.servers[0].used = 1000'); assert.equal(g('tps(S.servers[0])'), 4, 'floor');
});

test('customers from more regions flatten the evening peak: 1.25 down to 1.0 with three', () => {
  const { g } = game(64);
  assert.equal(g('peakOf(S.locs[0])'), 1.25);
  g("S.customers.forEach((c, i) => { c.reg = ['NA', 'EU', 'AS', 'NA', 'EU', 'AS', 'NA', 'EU'][i]; }); peakAt.key = ''");
  assert.ok(near(g('peakOf(S.locs[0])'), 1.09), 'three regions with 15%+: 1.25 - 2 x 0.08');
  assert.ok(near(g('tps(S.servers[0])'), 20 - 25 * (1.09 - 1.15 > 0 ? 1.09 - 1.15 : 0)), 'a full server is fine');
  g("S.customers.forEach(c => { c.reg = 'NA'; }); peakAt.key = ''"); assert.equal(g('peakOf(S.locs[0])'), 1.25);
});

test('a noisy neighbour needs a busy server, picks one customer, lasts a week and lags the server', () => {
  const idle = game(16); // 25% full
  for (let d = 1; d < 3000; d++) { idle.g(`S.hour = ${d} * 24; noisyDaily()`); } assert.equal(idle.g('S.servers[0].noisy'), undefined, 'never on a quiet server');
  const { g } = game(64);
  let day0 = 0;
  for (let d = 1; d < 3000 && !day0; d++) { g(`S.hour = ${d} * 24; noisyDaily()`); if (g('S.servers[0].noisy')) day0 = d; }
  assert.ok(day0 > 0, 'it happens on a full server');
  const n = g('S.servers[0].noisy');
  assert.equal(n.until, g('day()') + 7);
  assert.ok(g(`S.customers.some(c => c.id === ${n.cid})`));
  assert.ok(near(g('tps(S.servers[0])'), 11.5), 'full at the peak (17.5) minus 6');
  assert.equal(g('noisyAt(77) !== null'), true); assert.equal(g('noisyAt(78)'), null);
  assert.ok(near(g('churnMod(S.customers[0])'), 1.5 * 1.04), 'noisy x the 4% peak stress of a full server');
  g('S.hour += 7 * 24'); g('noisyDaily()'); assert.equal(g('S.servers[0].noisy'), undefined, 'over after 7 days');
  assert.ok(near(g('tps(S.servers[0])'), 17.5));
});

test('moving the offender frees the server and fails politely when nothing has room', () => {
  const { g } = game(64);
  for (let d = 1; d < 3000 && !g('S.servers[0].noisy'); d++) g(`S.hour = ${d} * 24; noisyDaily()`);
  const cid = g('S.servers[0].noisy.cid'), ram = g(`S.customers.find(c => c.id === ${cid}).ram`);
  g('S.servers[1].ram = 1'); g('A.moveNoisy(77)'); assert.ok(g('S.servers[0].noisy'), 'no room, still noisy');
  g('S.servers[1].ram = 64'); g('A.moveNoisy(77)');
  assert.equal(g('S.servers[0].noisy'), undefined);
  assert.equal(g(`S.customers.find(c => c.id === ${cid}).sid`), 78);
  assert.equal(g('S.servers[0].used'), 64 - ram); assert.equal(g('S.servers[1].used'), ram);
});

test('the server card shows TPS and the fix', () => {
  const { g } = game(64);
  assert.match(g('tpsLine(S.servers[0])'), /TPS 17\.5/);
  g("S.servers[0].noisy = { cid: 100, name: 'Loud', until: day() + 3 }");
  const html = g('tpsLine(S.servers[0])'); assert.match(html, /Loud is hogging the CPU/); assert.match(html, /Move offender/);
});
