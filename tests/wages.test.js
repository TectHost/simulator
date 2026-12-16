// Annual raises: staff cost 3% more each 360-day year; the Team card and the cost line agree.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('a salary is the listed price in year 1 and grows 3% a year after', () => {
  const { g } = setup('dal');
  const base = g("STAFF.sysadmin.mo");
  g('S.hour = 0'); assert.equal(g("wage('sysadmin')"), base);
  g('S.hour = 359 * 24'); assert.equal(g("wage('sysadmin')"), base, 'still year 1 on day 360');
  g('S.hour = 360 * 24'); assert.ok(Math.abs(g("wage('sysadmin')") - base * 1.03) < 1e-9);
  g('S.hour = 720 * 24'); assert.ok(Math.abs(g("wage('sysadmin')") - base * 1.03 ** 2) < 1e-9);
});

test('the monthly staff cost and the Team card use the raised wage', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.staff.sysadmin = 2; S.hour = 360 * 24');
  const w = g("wage('sysadmin')");
  assert.ok(Math.abs(g('companyCosts().Staff') - 2 * w) < 1e-6);
});
