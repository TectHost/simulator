// Customer segments, player counts, bandwidth by density, and heavy modpack months.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const sign = (g, n, ram = 4, cat = 'std') => g(`S.customers = []; for (let i = 0; i < ${n}; i++) { const c = { id: i + 1, cat: '${cat}', ram: ${ram}, price: 3 }; segSign(c); S.customers.push(c); }`);

test('sign-ups split 45/35/20 and the averages stay at 1: churn 0.99, tickets 0.15, 4.5 players a GB', () => {
  const { g } = setup('dal');
  sign(g, 6000);
  const share = id => g(`S.customers.filter(c => c.seg === '${id}').length`) / 6000;
  assert.ok(Math.abs(share('hobby') - .45) < .03 && Math.abs(share('comm') - .35) < .03 && Math.abs(share('biz') - .2) < .03);
  assert.ok(Math.abs(g('sum(S.customers, segChurn) / S.customers.length') - .99) < .03);
  assert.ok(Math.abs(g('sum(S.customers, tixOf) / S.customers.length') - .15) < .01);
  assert.ok(Math.abs(g('sum(S.customers, c => c.players) / sum(S.customers, c => c.ram)') - 4.5) < .3);
});

test('total bandwidth stays near 1 Mbps a GB while business customers use more than hobbyists', () => {
  const { g } = setup('dal');
  sign(g, 6000);
  const per = id => g(`sum(S.customers.filter(c => c.seg === '${id}'), bwOf) / sum(S.customers.filter(c => c.seg === '${id}'), c => c.ram)`);
  assert.ok(Math.abs(g('sum(S.customers, bwOf) / sum(S.customers, c => c.ram)') - .001) < .00005, 'about 1 Mbps a GB');
  assert.ok(per('biz') > 2.5 * per('hobby'));
  assert.equal(g('bwOf({ ram: 4 })'), 4 * .001, 'older customers count as average');
});

test('customers from older saves have no segment and count as average', () => {
  const { g } = setup('dal');
  assert.equal(g('segChurn({})'), 1); assert.equal(g('tixOf({})'), .15); assert.equal(g('segOf({})'), undefined);
});

test('after a Minecraft update Modded customers ask for twice the RAM for 60 days', () => {
  const { g } = setup('dal');
  g('S.release = 0'); assert.equal(g("modRam('mod', 8)"), 8);
  g('S.release = 1; S.hour = 59 * 24'); assert.equal(g("modRam('mod', 8)"), 16, 'the update landed on day 60');
  assert.equal(g("modRam('std', 8)"), 8, 'other plans are unaffected');
  g('S.hour = 118 * 24'); assert.equal(g('modHeavy()'), true, 'day 119 is the last heavy day');
  g('S.hour = 121 * 24'); assert.equal(g("modRam('mod', 8)"), 8);
});

test('the Customers tab shows the segment card and columns', () => {
  const { g } = setup('dal', { stage: 1 });
  g("S.servers.push({ id: 77, loc: S.locs[0].id, kind: 'rent', mo: 10, ram: 64, used: 4, st: 70, sto: 'sata', name: 'T #77' }); var C = { id: 5, name: 'Bob', cat: 'bud', ram: 4, price: 2, sid: 77, loc: S.locs[0].id, since: 1, reg: 'NA' }; segSign(C); S.customers.push(C)");
  const html = g('VIEWS.customers()'); assert.match(html, /Who they are/); assert.match(html, /<th>Segment<\/th>/); assert.match(html, /<th>Players<\/th>/);
});

test('a save from before the extra games gets Terraria, Valheim and Rust switched off', () => {
  const { g } = setup('dal');
  g('delete S.plans.ter; delete S.plans.rust; delete S.market.cat.ter; catMigrate()');
  assert.equal(g('S.plans.ter.on'), false); assert.equal(g('S.plans.ter.price'), 1.2); assert.equal(g('JSON.stringify(S.market.cat.ter)'), '{"p":1,"d":1}');
  assert.equal(g('S.plans.bud.on'), true, 'existing plans are untouched');
  assert.ok(g("CATS.ter && CATS.val && CATS.rust"));
});

test('the other games are plans like the rest, and add demand only when you switch them on', () => {
  const { g } = setup('dal');
  assert.ok(Math.abs(g("sum(['bud', 'std', 'bed', 'mod', 'pre', 'net'], k => CATS[k].w)") - 1.01) < .005, 'Minecraft demand is unchanged');
  assert.ok(Math.abs(g("sum(['ter', 'val', 'rust'], k => CATS[k].w)") - .10) < .005, 'the other games add about 10% when you sell them');
  assert.equal(g('CATS.rust.req({ sto: "nvme", st: 95, ram: 128 })'), true);
  assert.equal(g('CATS.rust.req({ sto: "sata", st: 95, ram: 128 })'), false, 'Rust needs NVMe');
  assert.equal(g('CATS.val.req({ sto: "sata", st: 80, ram: 16 })'), true);
});
