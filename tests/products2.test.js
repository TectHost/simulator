// Dedicated rentals, VPS, monitoring tools, SLA tiers and regional disasters.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const game = () => {
  const x = setup('dal', { stage: 2, money: 1e6 });
  x.g("A.rack(1); S.build = { cpu: 'r5x', ram: 64, sto: 'sata' }; A.build(); var L = S.locs[0]; L.t0 = day() - 100; L.dh = 0; var SV = S.servers[S.servers.length - 1]; S.servers.forEach(s => { s.used = 0; }); S.customers = [];");
  return x;
};

test('an idle server can be leased out: it leaves the game plans, finds a renter and pays a flat fee', () => {
  const { g } = game();
  const price = g('dedPrice(SV)'); assert.ok(price > 40 && price < 250, `$${price}`);
  g('A.ded(SV.id)'); assert.equal(g('intake(SV)'), false, 'no game-plan customers any more');
  assert.equal(g('dedRev()'), 0, 'nothing until a renter shows up');
  g('Math.random = () => 0; dedDaily()'); g('Math.random = () => .99'); // pinned random: the renter arrives on a lucky day
  assert.equal(g('SV.ded.rented'), true);
  assert.equal(g('dedRev()'), price); assert.equal(g("revenues()['Dedicated rentals']"), price);
  g('A.ded(SV.id)'); assert.equal(g('SV.ded'), undefined); assert.equal(g('intake(SV)'), true);
});

test('only idle servers of your own or rented dedicated machines can be leased, from Colocation on', () => {
  const { g } = game();
  g('SV.used = 8'); assert.equal(g('dedOk(SV)'), false); g('A.ded(SV.id)'); assert.equal(g('SV.ded'), undefined);
  g('SV.used = 0; S.stage = 1'); assert.equal(g('dedOk(SV)'), false);
  g("S.stage = 2; SV.kind = 'resell'"); assert.equal(g('dedOk(SV)'), false);
});

test('VPS is a plan category sold in 2-16 GB slices at about $5-40 a month, on SSD servers only', () => {
  const { g } = game();
  assert.equal(g('JSON.stringify(CATS.vps.sizes)'), '[2,4,8,16]');
  assert.equal(g('S.plans.vps.on'), false);
  assert.ok(g('CATS.vps.sizes[0] * marketPrice("vps")') >= 4 && g('CATS.vps.sizes[3] * marketPrice("vps")') <= 45);
  assert.equal(g('CATS.vps.req({ sto: "sata", st: 75, ram: 64 })'), true);
  assert.equal(g('CATS.vps.req({ sto: "hdd", st: 75, ram: 64 })'), false);
  assert.ok(g('CATS.vps.ref') < g('CATS.std.ref'), 'lower margin than game plans');
});

test('monitoring tools cut outage hours and cost a monthly fee', () => {
  const { g } = game();
  assert.equal(g('diagnose(10)'), 10);
  g('A.mon(3)'); assert.equal(g('diagnose(10)'), 5, 'the top suite halves it');
  g('A.mon(1)'); assert.equal(g('diagnose(10)'), 8);
  assert.equal(g('diagnose(0.5)'), 0.5, 'never below half an hour');
  assert.ok(g('S.monSaved') >= 7);
  g('A.mon(0)'); const none = g('monthlyCosts()'); g('A.mon(3)');
  assert.ok(Math.abs(g('monthlyCosts()') - none - 200) < 1e-6);
  g('S.stage = 1'); assert.equal(g('diagnose(10)'), 10, 'tools need Colocation');
});

test('SLA stance: a 99.99% tier exists, offers follow your cap, and its breach credit is 50%', () => {
  const { g } = game();
  assert.equal(g('SLA.tiers.length'), 3); assert.equal(g('slaPct(2)'), '99.99%');
  const tiers = new Set(); for (let i = 0; i < 300; i++) tiers.add(g(`slaTier('Client${i}')`));
  assert.equal([...tiers].sort().join(), '0,1,2');
  g('A.slaMax(0)'); for (let i = 0; i < 100; i++) assert.equal(g(`slaTier('Client${i}')`), 0);
  g('A.slaMax(-1)'); assert.equal(g("slaTier('x')"), undefined);
  g('S.slaMax = undefined'); assert.equal(g('slaMax()'), 2, 'old saves accept every tier');
  const deal = "{ client: 'T', cat: 'std', reg: 'NA', status: 'open', ram: 8, city: null, ddos: 0, price: 4, months: 6, deadline: day() + 7, gbps: 0, sla: 2 }";
  const met = () => g(`dealRows(${deal}, L).rows.filter(r => /uptime/.test(r[0]))[0][1]`);
  assert.equal(met(), true);
  g('L.dh = 24 * 100 * .0002'); assert.equal(met(), false, '99.98% is not enough');
  g('L.dh = 0'); g(`signContract(${deal})`); const b = g('S.ledger.cost'); g('slaBreach(L)');
  assert.ok(Math.abs(g('S.ledger.cost') - b - 8 * 4 * .5) < 1e-6);
});

test('a disaster takes the location offline for days, destroys equipment, and insurance pays most of it', () => {
  const { g } = game();
  g("SV.kind = 'own'; SV.up = 10000"); const rep = g('S.rep'), money0 = g('S.money');
  g("disaster(L, 'flood')");
  assert.ok(g('S.disasters[0].h') >= 48 && g('S.disasters[0].h') <= 96);
  assert.ok(g('L.dh') >= 48); assert.equal(g('S.money'), money0 - 1500); assert.ok(g('S.rep') < rep);
  g('S.insured = true; S.money = ' + money0); g("disaster(L, 'quake')");
  assert.equal(g('S.money'), money0 - (2000 - (2000 - 200) * .8));
  assert.equal(g('S.disasters.length'), 2);
  assert.equal(g("hazardOf({ con: 'Wasatch Fault earthquakes' })"), 'quake'); assert.equal(g("hazardOf({ con: 'Storms' })"), 'flood');
});

test('disasters are rare: under 10% a year in a risky city, and good power redundancy absorbs some blackouts', () => {
  const { g } = game();
  const p = g('disasterChance(L)'); assert.ok(p > 1e-5 && 1 - (1 - p) ** 360 < .1);
  g('L.red = REDUNDANCY.length - 1; Math.random = () => 0'); let kept = 0;
  for (let i = 0; i < 200; i++) { const d = g('L.dh'); g("disaster(L, 'blackout')"); if (g('L.dh') === d) kept++; }
  assert.ok(kept > 0, 'some blackouts never reach the servers');
});

test('the Business tab shows the new cards', () => {
  const { g } = game();
  const html = g('VIEWS.products() + VIEWS.ops() + VIEWS.terms()'); for (const t of ['Dedicated rentals', 'Monitoring tools', 'Contract SLAs', 'Regional hazards']) assert.ok(html.includes(t), t);
  g('S.stage = 1'); assert.ok(g('VIEWS.ops()').includes('Needs Colocation'));
});

test('GPU hosting: needs Datacenter Operator, a node earns by the GPU-hour, pays power, loses rate with age and resells for less', () => {
  const { g } = game();
  g('S.stage = 2; A.gpuBuy(0)'); assert.equal(g('S.gpu'), undefined);
  g('S.stage = 3; A.rack(2); A.gpuBuy(0)'); assert.equal(g('S.gpu.nodes.length'), 1);
  const rev = g('gpuRev()'); assert.ok(rev > 3000 && rev < 7000, '$' + rev); assert.ok(g('gpuCost()') > 100 && g('gpuCost()') < rev / 4);
  assert.ok(g('rackUse(L).w') >= g('GPU.kw * 1000'));
  g('S.hour += 24 * 360'); assert.ok(g('gpuRev()') < rev * .9);
  const cash = g('S.money'); g('A.gpuSell(0)'); assert.ok(g('S.money') - cash < g('GPU.cost') * .5 && g('S.gpu.nodes.length') === 0);
});
