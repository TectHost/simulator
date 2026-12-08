// Outages: causes and hours, redundancy absorbing power failures, carriers failing over to the rest of your transit.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
// Math.random returns these in order, then .99 (nothing else happens)
const seq = list => `(() => { const q = ${JSON.stringify(list)}; Math.random = () => q.length ? q.shift() : .99; })()`;

test('redundancy absorbs a power failure: no reputation lost', () => {
  const { g } = setup('fra');
  g('L = S.locs[0]; L.red = 3; S.rep = 60');
  g(seq([0, 0, 0])); // facility incident, first cause (power), absorbed
  g('incidents(L)');
  assert.equal(g('S.rep'), 60);
  assert.match(g('S.log[0]'), /power failure, but your 2N full redundancy kept every server running/);
});

test('without redundancy a power failure takes the location offline for some hours', () => {
  const { g } = setup('fra');
  g('L = S.locs[0]; L.red = 0; S.rep = 60');
  g(seq([0, 0, 0, 0])); // facility incident, power, not absorbed, 1 hour
  g('incidents(L)');
  assert.ok(g('S.rep') < 60);
  assert.match(g('S.log.join(" ")'), /power failure, offline for 1h!/);
});

test('one carrier failing with room on the others reroutes; the worst carrier is the biggest one', () => {
  const { g } = setup('fra');
  g('L = S.locs[0]; L.tr = { mid: 1, gtx: 1 }; S.rep = 60');
  g(seq([.99, .99, 0, .99, .5])); // no facility incident, house up, mid down, gtx up, hours
  g('incidents(L)');
  assert.equal(g('S.rep'), 60);
  assert.match(g('S.log[0]'), /Arcline Networks down for [\d.]+h, traffic rerouted/);
  g('L.tr = { mid: 1, he: 1 }');
  assert.equal(g('worstCarrier(L).name'), 'Cyclone Electric');
  g('L.tr = {}');
  assert.equal(g('worstCarrier(L).load'), Infinity); // the shared uplink alone: losing it is offline
});
