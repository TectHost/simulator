// RAM oversell: sell more than a server has; past 100% it lags (more cancellations) and RAM sold beyond what exists costs reputation.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const withServer = () => {
  const game = setup('dal', { stage: 1 });
  game.g('S.servers.push({ id: 77, loc: S.locs[0].id, kind: "rent", mo: 10, ram: 16, used: 0, st: 70, sto: "sata", name: "T #77" })');
  return game;
};

test('the factor steps by 5% between 100% and 130% and drops back to the default entry', () => {
  const { g } = setup('dal');
  assert.equal(g('ovs()'), 1);
  for (let i = 0; i < 10; i++) g("A.oversell('0.05')");
  assert.equal(g('ovs()'), 1.3);
  g("A.oversell('-0.05')"); assert.equal(g('ovs()'), 1.25);
  for (let i = 0; i < 10; i++) g("A.oversell('-0.05')");
  assert.ok(g('S.oversell === undefined'));
});

test('free RAM grows with the factor, and customers can be placed past 100%', () => {
  const { g } = withServer();
  const s = 'S.servers.find(x => x.id === 77)';
  assert.equal(g(`freeRam(${s})`), 16);
  g("A.oversell('0.1'); A.oversell('0.1')");
  assert.equal(g(`freeRam(${s})`), 19, '16 GB x 120% = 19.2, sold in whole GB');
  g(`${s}.used = 18`);
  assert.equal(g(`freeRam(${s})`), 1);
  assert.equal(g('overload()'), 2 / g('cap()'), 'the 2 GB beyond the 16 GB it has, over all RAM');
});

test('RAM sold beyond what you own lowers the reputation target; nothing changes while you are under 100%', () => {
  const { g } = withServer();
  g("A.oversell('0.2')");
  g('S.servers.find(x => x.id === 77).used = 16');
  const full = g('repTarget()');
  g('S.servers.find(x => x.id === 77).used = 19');
  assert.ok(g('repTarget()') < full);
  assert.equal(g('overload()') > 0, true);
});
