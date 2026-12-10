// Rack power circuits: more kW per rack for a monthly fee and a one-time install, capped by the building's cooling.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('circuit kW follow the electrical formulas', () => {
  const { g } = setup('dal');
  assert.deepEqual(JSON.parse(g('JSON.stringify(CIRCUITS.NA.map(c => c.kw))')), [3.3, 5, 8.6, 17.3, 34.5], '208 V at 80% of the breaker');
  assert.deepEqual(JSON.parse(g('JSON.stringify(CIRCUITS.intl.map(c => c.kw))')), [3.7, 7.4, 11.1, 22.2, 43.6], '230/400 V at full rating');
});

test('a bigger circuit raises rack power, bills per extra kW and is capped by cooling', () => {
  const { g } = setup('fra', { stage: 3, money: 1e6 });
  g("A.sel('fra'); var L = locIn('fra'); S.at = L.id; L.racks = 2");
  const F = g('FAC[L.fac]'), kw0 = g('rackCap(L).w'), money = g('S.money'), space = g("locCosts(L)['Space & racks']");
  assert.equal(kw0, 2 * F.kw * 1000);
  const i = g('circuits(L).findIndex(c => ampOk(L, circuits(L).indexOf(c) + 1)) + 1');
  assert.ok(i > 0, 'some upgrade is allowed');
  g(`A.amp(${i})`);
  assert.equal(g('L.amp'), i);
  assert.equal(g('rackCap(L).w'), 2 * g(`kwOf(L, ${i})`) * 1000);
  assert.equal(g('S.money'), money - 2 * 500 * g('rentMult(L)'), 'install paid per rack');
  assert.ok(Math.abs(g("locCosts(L)['Space & racks']") - space - 2 * g('ampMo(L)')) < 1e-9);
  assert.equal(g('circuits(L).filter((c, k) => ampOk(L, k + 1) && c.kw > FAC[L.fac].max).length'), 0, 'never above the cooling limit');
  const m = g('S.money');
  g('A.rack(1)');
  assert.equal(g('S.money'), m - 500 * g('rentMult(L)'), 'a new rack is wired with the same circuit');
  g('A.amp(0)');
  assert.equal(g('L.amp'), 0, 'back to the standard feed when the servers fit');
});
