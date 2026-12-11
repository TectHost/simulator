// Managers (js/core/managers.js): capacity planner, facility manager, CFO.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('capacity planner adds servers for a plan out of room, within its budget', () => {
  const { g } = setup('dal');
  g("S.stage = 1; S.money = 1e5; A.hire('planner'); for (const k in CATS) S.plans[k].on = k === 'std'; S.servers = []");
  g('plannerDaily()');
  const { ram, free } = g('planRoom("std")');
  assert.ok(ram > 0 && free >= .15 * ram, 'room for Standard');
  assert.ok(g('S.planner.used <= S.planner.budget'));
  g("S.planner.budget = S.planner.used; n = S.servers.length; S.servers.forEach(s => s.used = s.ram); plannerDaily()");
  assert.equal(g('S.servers.length'), g('n'), 'budget used up: buys nothing');
});

test('capacity planner keeps to the source rule', () => {
  const { g } = setup('dal');
  g("S.stage = 1; S.money = 1e5; A.hire('planner'); S.planner.src = 'rent'; S.servers = []; plannerDaily()");
  assert.ok(g("S.servers.length && S.servers.every(s => s.kind === 'rent')"));
});

test('facility manager raises tiers to the minimum and never lowers them', () => {
  const { g } = setup('dal');
  g("S.stage = 3; A.hire('facility'); L = S.locs[0]; L.red = 0; L.core = 0; L.smoke = 1; S.fm = { red: 2, core: 1, smoke: 0 }; fmDaily()");
  assert.deepEqual([g('L.red'), g('L.core'), g('L.smoke')], [2, 1, 1]);
});

test('CFO repays above the buffer and borrows to avoid an overdraft', () => {
  const { g } = setup('dal');
  g("S.stage = 1; A.hire('cfo'); S.debt = 20000; S.money = 12000; S.ledger = { rev: 0, cost: 0 }; cfoDaily()");
  assert.equal(g('S.money'), 5000, 'kept the $5,000 buffer');
  assert.equal(g('S.debt'), 13000);
  g('S.debt = 0; S.money = 100; S.ledger = { rev: 0, cost: 3000 }; S.hour = (MONTH - 1) * 24; cfoDaily()');
  assert.equal(g('S.money + S.ledger.rev - S.ledger.cost'), 5000, 'borrowed up to the buffer');
  assert.equal(g('S.debt'), 7900);
  g('S.cfo.borrow = false; S.money = 100; S.debt = 0; S.cfo.repay = false; cfoDaily()');
  assert.equal(g('S.debt'), 0, 'rule off: no loan');
});
