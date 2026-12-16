// Backups, cold storage and RAM oversell belong to each location; the company value is the fallback.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const two = () => {
  const game = setup('dal', { stage: 2 });
  game.g(`A.sel('chi'); A.open(facilitiesIn('chi')[0][0]); var L1 = S.locs[0], L2 = S.locs[1];
    for (const l of S.locs) S.servers.push({ id: 70 + l.id, loc: l.id, kind: 'rent', mo: 10, ram: 16, used: 8, st: 70, sto: 'sata', name: 'T' });`);
  return game.g;
};

test('backups at one location cost, soften and fail over only there', () => {
  const g = two();
  g("A.backups('2:' + L1.id)");
  assert.deepEqual(JSON.parse(g('JSON.stringify([bkOf(L1), bkOf(L2), S.backups])')), [2, 0, 0]);
  assert.ok(g('locCosts(L1).Services > locCosts(L2).Services'));
  assert.ok(g('failover(L1) > 0')); assert.equal(g('failover(L2)'), 0);
  assert.equal(g("S.rep = 60; hitRep(8, 'x', L1); S.rep"), 58);
  assert.equal(g("S.rep = 60; hitRep(8, 'x', L2); S.rep"), 52);
  assert.equal(g("bkAvg('cut')"), .375, 'company-wide incidents use the average over customer RAM');
});

test('cold storage and oversell are per location, and the company buttons reset every location', () => {
  const g = two();
  g("A.cold(String(L1.id)); A.oversell('0.25:' + L2.id)");
  assert.deepEqual(JSON.parse(g('JSON.stringify([coldOf(L1), coldOf(L2), ovs(L1), ovs(L2)])')), [true, false, 1, 1.25]);
  assert.deepEqual(JSON.parse(g('JSON.stringify(S.servers.map(freeRam))')), [8, 12]);
  g("A.backups('1:' + L1.id); A.backups(2); A.oversell('0.1')");
  assert.deepEqual(JSON.parse(g('JSON.stringify([bkOf(L1), bkOf(L2), ovs(L1), ovs(L2)])')), [2, 2, 1.1, 1.1]);
});
