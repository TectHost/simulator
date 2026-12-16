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

test('dual core switches absorb a core switch failure', () => {
  const { g } = setup('fra');
  g('L = S.locs[0]; L.core = 1; S.rep = 60');
  g(seq([0, .6, 0])); // facility incident, third cause (core switch: 40 + 15 < 60 <= 70), absorbed
  g('incidents(L)');
  assert.equal(g('S.rep'), 60);
  assert.match(g('S.log[0]'), /core switch failure, but your dual core switches kept every server running/);
});

test('every guard together leaves only fire and the unabsorbed rest; offsite backups fail over to free room elsewhere', () => {
  const { g } = setup('fra', { stage: 1 });
  g('L = S.locs[0]; L.red = 3; L.core = 1; L.tr = { mid: 1, gtx: 1 }; S.staff.sysadmin = 10');
  const left = 1 - (55 * 1 + 15 * .97 + 25 * 1 + 10 * .75) / 110; // fire (5 of 110, no VESDA here) and what each guard misses
  assert.ok(Math.abs(g('outageRisk(L) / baseRisk(L)') - left) < 1e-9);
  g("A.resell(pickResell(32)); A.sel('ams'); A.open(facilitiesIn('ams')[0][0]); S.at = S.locs[1].id; A.resell(pickResell(32))");
  g('S.servers[0].used = 64'); // pretend: twice the free room at Amsterdam is in use at Frankfurt
  assert.equal(g('failover(L)'), 0); // no offsite backups yet
  g('S.backups = 2');
  assert.ok(Math.abs(g('failover(L)') - g('FAILOVER') * g('(S.servers[1].ram - S.servers[1].used) / 64')) < 1e-9);
});

test('VESDA early smoke detection absorbs a fire alarm; staff "Let go" still works', () => {
  const { g } = setup('fra');
  g('L = S.locs[0]; S.sel = L.city; A.smoke(1); S.rep = 60');
  assert.equal(g('L.smoke'), 1);
  g(seq([0, .88, 0])); // facility incident, fire (the 95-100 share of 110), absorbed
  g('incidents(L)');
  assert.equal(g('S.rep'), 60);
  assert.match(g('S.log[0]'), /fire alarm and gas suppression, but your VESDA early smoke detection kept every server running/);
  g('S.staff.sysadmin = 2; A.fire("sysadmin")');
  assert.equal(g('S.staff.sysadmin'), 1); // the staff action of the same name is untouched
});

test('each different carrier routes around more fiber cuts, up to what the building allows; units of one carrier do not help', () => {
  const { g } = setup('fra');
  const paths = tr => g(`L = S.locs[0]; L.tr = ${tr}; GUARDS.paths(L)`);
  assert.equal(paths('{ mid: 3 }'), 0);
  assert.equal(paths('{ mid: 1, gtx: 1 }'), .75);
  g("FAC[L.fac].paths = .98"); // as in a carrier hotel
  assert.equal(paths('{ mid: 1, gtx: 1, core: 1 }'), 1 - .25 ** 2);
  g("FAC[L.fac].paths = .8"); // a budget colo's one or two conduits
  assert.equal(paths('{ mid: 1, gtx: 1, core: 1 }'), .8);
});
