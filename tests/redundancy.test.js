// Power redundancy per location: cuts outages, rented is monthly, own facility is built and costs more.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('redundancy cuts the outage chance and is billed per rack in a rented datacenter', () => {
  const { g } = setup('fra', { stage: 3, money: 5e6 });
  g("A.sel('fra'); var L = locIn('fra'); L.racks = 2");
  const risk = g('outageRisk(L)'), money = g('S.money');
  g('A.red(2)');
  assert.equal(g('L.red'), 2);
  assert.equal(g('S.money'), money, 'no one-time cost when renting');
  assert.ok(Math.abs(g('outageRisk(L)') - risk * (1 - .65 * g('RED_SHARE'))) < 1e-12);
  assert.equal(g('redMo(L)'), 600);
  assert.match(g("dtab = 'protect', cityPanel()"), /Power redundancy/);
});

test('in your own facility redundancy is built once and costs more each month', () => {
  const { g } = setup('fra', { stage: 3, money: 5e6 });
  g("A.sel('ams'); A.open('ams-own'); var L = locIn('ams'); L.racks = 2");
  const money = g('S.money');
  g('A.red(1)');
  assert.equal(g('S.money'), money - 15000);
  g('A.red(2)');
  assert.equal(g('S.money'), money - 60000, 'upgrading pays only the difference');
  assert.equal(g('redMo(L)'), 300 * 2 * 2.5);
  g("S.money = 0; A.red(3)");
  assert.equal(g('L.red'), 2, 'cannot build without the money');
});
