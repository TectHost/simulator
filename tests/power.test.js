// Seasonal cooling, hardware age, power contracts, overage, spare kits.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const own = (ram = 64, since = 0) => `S.locs[0].racks = 1; S.servers.push({ id: 90, loc: S.locs[0].id, kind: 'own', name: 'O', cpu: Object.keys(CPUS)[0], ram: ${ram}, st: 100, sto: 'sata', used: 0, since: ${since} })`;

test('PUE follows the season at high latitudes, runs hot in the tropics and cool in the cold', () => {
  const { g } = setup('dal');
  const at = (cityId, d) => g(`S.locs[0].city = '${cityId}'; S.hour = ${(d - 1) * 24}; coolAdj(S.locs[0])`);
  assert.ok(at('hel', 170) > .09 - .06 && at('hel', 350) < -.09 - .06 + .02, 'Helsinki: summer worse than winter');
  assert.ok(at('hel', 170) - at('hel', 350) > .15, 'a swing of about 0.2 over the year');
  assert.ok(near(at('sin', 170), at('sin', 350), .02) && at('sin', 170) > .07, 'Singapore: hot all year, little swing');
  const south = at('syd', 350), north = at('dal', 350); assert.ok(south > north, 'December is summer in the south');
  assert.ok(g('pueNow(S.locs[0])') >= 1.05, 'never below the floor');
});

test('servers you built lose CPU score and draw more power after two years; rented ones do not age', () => {
  const { g } = setup('dal');
  g(own(64, 0)); g('S.hour = 8640 * 2'); assert.equal(g('effSt(S.servers[0])'), 100); assert.equal(g('genWatts(S.servers[0])'), 1);
  g('S.hour = 8640 * 5'); assert.ok(near(g('effSt(S.servers[0])'), 88)); assert.ok(near(g('genWatts(S.servers[0])'), 1.3));
  g('S.hour = 8640 * 20'); assert.equal(g('genWatts(S.servers[0])'), 1.4, 'capped');
  assert.ok(g('srvW(S.servers[0])') > g('CPUS[S.servers[0].cpu].w'));
  g("S.servers[0].kind = 'rent'"); assert.equal(g('effSt(S.servers[0])'), 100);
  g("S.servers[0].kind = 'own'; S.hour = 8640 * 9"); assert.equal(g("CATS.pre.req(aged(S.servers[0]))"), false, 'a 9-year-old CPU no longer qualifies for Premium (score 95+)');
});

test('flat power costs 70% of the committed kW; it beats metering only above 70% load', () => {
  const { g } = setup('dal', { stage: 2 });
  g(own(64, 0)); g('S.hour = 0');
  const metered = g('powerBill(S.locs[0])'); assert.ok(metered > 0);
  g('A.flat(S.locs[0].id)');
  const cap = g('rackCap(S.locs[0]).w'), k = g('kwhPrice(S.locs[0]) * 720 / 1000');
  assert.ok(near(g('powerBill(S.locs[0])'), cap * .7 * k, 1e-6)); assert.ok(g('powerBill(S.locs[0])') > metered, 'a lightly loaded rack pays more flat');
  g('A.flat(S.locs[0].id)'); assert.ok(near(g('powerBill(S.locs[0])'), metered));
});

test('power beyond the committed kW costs 1.5 times, and the card warns from 90% load', () => {
  const { g } = setup('dal', { stage: 2 });
  g(own(64, 0)); g('S.hour = 0');
  const w = g('rackUse(S.locs[0]).w'), k = g('kwhPrice(S.locs[0]) * 720 / 1000');
  g(`S.locs[0].amp = 0; FAC[S.locs[0].fac].kw = ${w / 1000 / 2}`);
  assert.ok(near(g('powerLoad(S.locs[0])'), 2)); assert.ok(near(g('powerBill(S.locs[0])'), w * k + (w / 2) * k * .5));
  assert.match(g('powerCard(S.locs[0])'), /overage billed/);
});

test('a fixed-price contract holds the price for 3 years while the spot price moves', () => {
  const { g } = setup('dal', { stage: 2 });
  g(own(64, 0)); g('S.hour = 0');
  const spot = g('spotKwh(S.locs[0])'); g('A.ppa(S.locs[0].id)');
  const fixed = g('S.locs[0].ppa.price'); assert.ok(fixed > spot * 1.05 && fixed < spot * 1.2);
  g("S.market.power[city(S.locs[0].city).reg] = 2"); assert.equal(g('kwhPrice(S.locs[0])'), fixed, 'spike: the fixed price holds');
  g('S.hour = 24 * 360 * 3 + 100'); assert.ok(near(g('kwhPrice(S.locs[0])'), g('spotKwh(S.locs[0])')), 'after 3 years it runs out');
  g('A.ppa(S.locs[0].id)'); assert.ok(g('ppaOn(S.locs[0])'), 'and can be renewed');
});

test('a spare kit costs $800, holds at most 3, and cuts one repair to a quarter of the downtime', () => {
  const { g } = setup('dal', { stage: 2, money: 10000 });
  g(own(64, 0)); g('S.money = 10000');
  for (let i = 0; i < 5; i++) g('A.spare(S.locs[0].id)');
  assert.equal(g('S.locs[0].spares'), 3); assert.equal(g('S.money'), 10000 - 2400);
  g("S.servers[0].used = 0; hwFault(S.servers[0], 'cpu')");
  const days = g('S.servers[0].down?.days'); assert.ok(days === undefined || days <= .75 + 1e-9, 'the kit shortens the repair');
  assert.equal(g('S.locs[0].spares') <= 2, true);
});
