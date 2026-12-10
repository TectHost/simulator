// Advancements unlock once, on the day they are first met, and the tab lists them.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('an advancement unlocks once and keeps its first day', () => {
  const { g } = setup('dal');
  g('checkAdv()');
  const d = g('S.adv.loc1');
  assert.equal(d, g('day()')); assert.equal(g('S.adv.cust100'), undefined);
  g('S.hour += 240; checkAdv()');
  assert.equal(g('S.adv.loc1'), d);
  assert.match(g('VIEWS.adv()'), /2 of \d+ unlocked/); // first location, and the Rented Dedicated stage setup() starts at
});

test('counters: DDoS attacks, going broke and the biggest loan unlock challenges', () => {
  const { g } = setup('dal');
  g('S.locs[0].ddos = 1; S.stats.absorbed = 9; ddosAttack(S.locs[0], 0.1); S.money = -100; checkAdv()');
  assert.ok(g('S.adv.absorb10')); assert.equal(g('S.adv.comeback'), undefined);
  g('S.money = 60000; S.debt = 60000; checkAdv()'); assert.ok(g('S.adv.comeback')); assert.equal(g('S.adv.debtfree'), undefined);
  g('S.debt = 0; checkAdv()'); assert.ok(g('S.adv.debtfree'));
});

test('streaks need consecutive profitable months, newest first', () => {
  const { g } = setup('dal');
  g('S.history = Array.from({ length: 6 }, (_, i) => ({ rev: 10, cost: i === 5 ? 20 : 5 })); checkAdv()');
  assert.equal(g('S.adv.streak6'), undefined);
  g('S.history[5].cost = 5; checkAdv()'); assert.ok(g('S.adv.streak6'));
});

test('at least 50 advancements, each with a unique id and a test that runs on a fresh game', () => {
  const { g } = setup('dal');
  const ids = g('ADVANCEMENTS.map(a => a.id)');
  assert.ok(ids.length >= 50, `${ids.length} advancements`);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(g('ADVANCEMENTS.every(a => typeof a.test() === "boolean")'));
});
