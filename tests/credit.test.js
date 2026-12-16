// Credit rating (interest by profitable months) and the credit line.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const hist = (g, profitable, total) => g(`S.history = Array.from({ length: ${total} }, (_, i) => ({ month: ${total} - i, rev: i < ${profitable} ? 200 : 100, cost: 150, customers: 1 }))`);

test('no rating before 6 months, then x0.7 when every month made money and x1.3 when none did', () => {
  const { g } = setup('dal');
  hist(g, 3, 5); assert.equal(g('loanMult()'), 1); assert.equal(g('ratingName()'), 'Unrated');
  hist(g, 12, 12); assert.ok(Math.abs(g('loanMult()') - .7) < 1e-9); assert.equal(g('ratingName()'), 'A');
  hist(g, 0, 12); assert.ok(Math.abs(g('loanMult()') - 1.3) < 1e-9); assert.equal(g('ratingName()'), 'D');
  hist(g, 6, 12); assert.ok(Math.abs(g('loanMult()') - 1) < 1e-9); assert.equal(g('ratingName()'), 'B');
});

test('the rating prices the interest line', () => {
  const { g } = setup('dal');
  g('S.debt = 10000'); hist(g, 12, 12);
  assert.ok(Math.abs(g("costs().Interest") - 10000 * .008 * .7) < 1e-6);
  hist(g, 0, 12); assert.ok(Math.abs(g("costs().Interest") - 10000 * .008 * 1.3) < 1e-6);
});

test('the credit line draws a shortfall up to its limit, then repays from cash above $10,000', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.history = []; A.line()');
  assert.equal(g('S.line.on'), true);
  g('S.money = -1000; lineMonth()'); assert.equal(g('S.money'), 0); assert.equal(g('S.line.drawn'), 1000);
  g('S.money = -1e9; lineMonth()'); assert.equal(g('S.line.drawn'), 25000, 'half of the $50,000 stage-1 limit');
  assert.ok(Math.abs(g('lineInterest()') - 25000 * .013) < 1e-6);
  g('S.money = 12000; lineMonth()'); assert.equal(g('S.money'), 10000); assert.equal(g('S.line.drawn'), 23000);
  g('S.money = 500000; lineMonth()'); assert.equal(g('S.line.drawn'), 0); assert.equal(g('S.money'), 500000 - 23000);
});

test('switched off, it never draws', () => {
  const { g } = setup('dal');
  g('S.money = -1000; lineMonth()'); assert.equal(g('S.money'), -1000);
  g('A.line(); A.line()'); g('S.money = -1000; lineMonth()'); assert.equal(g('S.money'), -1000);
});

test('the Finance tab shows rating and line', () => {
  const html = setup('dal', { stage: 1 }).g('VIEWS.finance()');
  assert.match(html, /credit rating <b>Unrated<\/b>/); assert.match(html, /Credit line/);
});
