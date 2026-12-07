// Budget, Standard and Premium are exclusive; every datacenter has a full shelf of offers.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./load');

test('every server fits exactly one of Budget, Standard and Premium', () => {
  const { g } = loadGame({ 'mchost-name': 'X' });
  const n = g("[...RESELL, ...RENTED].filter(s => ['bud', 'std', 'pre'].filter(k => fits(s, k)).length !== 1).length");
  assert.equal(n, 0);
  assert.ok(g("RENTED.some(s => fits(s, 'std') && fits(s, 'bed'))"), 'other plans still overlap');
});

test('each datacenter offers 6-10 reseller nodes and 6-10 dedicated models, with every grade its city sells', () => {
  const { g } = loadGame({ 'mchost-name': 'X' });
  const bad = g(`Object.entries(FAC).flatMap(([fac, f]) => {
    const l = { fac, city: f.city }, nodes = resellNodesAt(l), rented = rentedAt(l), out = [];
    if (nodes.length < 6 || nodes.length > 10) out.push(fac + ' nodes ' + nodes.length);
    if (rented.length < 6 || rented.length > 10) out.push(fac + ' rented ' + rented.length);
    for (const k of GRADES) if (RESELL_BY_CITY[f.city].some(n => grade(n) === k) && !nodes.some(n => grade(n) === k)) out.push(fac + ' no ' + k);
    for (const k of GRADES) if (!rented.some(n => grade(n) === k)) out.push(fac + ' no rented ' + k);
    return out;
  }).join()`);
  assert.equal(bad, '');
});
