// Bank fee, savings interest, owner draw and recruiting costs.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('the account fee is a cost line, and the owner draw adds its own', () => {
  const { g } = setup('dal', { stage: 1 });
  assert.equal(g("costs()['Bank fees']"), 30);
  g("A.owner(1000); A.owner(1000)"); assert.equal(g("costs()['Owner draw']"), 2000);
  g("for (let i = 0; i < 30; i++) A.owner(1000)"); assert.equal(g('S.owner'), 15000);
  g("for (let i = 0; i < 30; i++) A.owner(-1000)"); assert.equal(g('S.owner'), 0);
});

test('interest is paid at month end on cash above $50,000 only', () => {
  const { g } = setup('dal');
  g('S.money = 40000'); assert.equal(g('cashInterest()'), 0);
  g('S.money = 250000'); assert.ok(Math.abs(g('cashInterest()') - 200000 * .035 / 12) < 1e-9);
  g('S.ledger = { rev: 0, cost: 0 }; monthEnd()');
  assert.ok(g('S.history[0].rev') > 580);
});

test('hiring bills half a month of pay and letting go a full month, both with the monthly costs', () => {
  const { g } = setup('dal', { stage: 1, money: 100000 });
  const before = g('S.ledger.cost'), cash = g('S.money'), w = g("wage('support')");
  g("A.hire('support')");
  assert.equal(g("S.staff.support"), 1);
  assert.ok(Math.abs(g('S.ledger.cost') - before - w * .5) < 1e-9);
  g("A.fire('support')");
  assert.ok(Math.abs(g('S.ledger.cost') - before - w * 1.5) < 1e-9);
  assert.equal(g('S.money'), cash, 'cash is untouched until payday');
  g("A.fire('support')"); assert.equal(g('S.staff.support'), 0, 'nobody left to let go');
});

test('a big year with a token owner draw pays 10% more tax, a real draw does not', () => {
  const { g } = setup('dal');
  assert.equal(g('taxMult(150000)'), 1.1);
  assert.equal(g('taxMult(50000)'), 1);
  g('S.owner = 3000'); assert.equal(g('taxMult(150000)'), 1);
});

test('the Finance tab shows the card', () => {
  const { g } = setup('dal', { stage: 1 });
  assert.match(g('VIEWS.finance()'), /Bank and owner[\s\S]*Owner draw/);
});
