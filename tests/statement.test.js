// Bank statement: net margin always, cash runway only when the month lost money and there is cash left.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('runway is months of cash at the month\'s loss, and absent when profitable or broke', () => {
  const { g } = setup('dal');
  assert.equal(g('runway(-500, 2000)'), 4);
  assert.equal(g('runway(300, 2000)'), null);
  assert.equal(g('runway(-500, -10)'), null);
});

test('the extra statement lines show the margin and the runway', () => {
  const { g } = setup('dal');
  assert.equal(g('statementExtra(1000, 800, 5000)'), '\nEBITDA: $200\nNet margin: 20.0%');
  assert.equal(g('statementExtra(1000, 1250, 1000)'), '\nEBITDA: -$250\nNet margin: -25.0%\nCash runway: 4.0 months at this loss');
  assert.equal(g('statementExtra(0, 0, 5000)'), '\nEBITDA: $0\nNet margin: -');
});

test('the mailed statement and the history table carry them', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.ledger = { rev: 1000, cost: 1250 }; S.money = 1000; monthEnd()');
  assert.match(g('S.mail[0].body || S.mail[0].text || JSON.stringify(S.mail[0])'), /Net margin: -25\.0%[\s\S]*Cash runway: /);
  assert.match(g('VIEWS.finance()'), /<th>Margin<\/th>[\s\S]*-25\.0%/);
});

test('EBITDA adds the loan interest back to the profit', () => {
  const { g } = setup('dal');
  g('S.debt = 100000');
  const interest = g('costs().Interest');
  assert.ok(interest > 0);
  assert.ok(Math.abs(g('statementExtra(5000, 4000, 100000)').match(/EBITDA: \$([\d,]+)/)[1].replace(',', '') - Math.round(1000 + interest)) <= 1);
});
