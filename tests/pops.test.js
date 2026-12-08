// Dashboard profit per location: the locations plus the company-wide costs add up to the Finance totals.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('per-location revenue and costs add up to the totals, and the dashboard shows each location', () => {
  const { g } = setup('fra', { stage: 2 });
  g(`A.resell(pickResell(32)); A.rent('r9'); A.rack(1); A.build(); S.locs[0].core = 1; S.locs[0].smoke = 1; S.backups = 2; S.staff.support = 2; S.debt = 5000;
    A.sel('ams'); A.open(facilitiesIn('ams')[0][0]); S.at = S.locs[1].id; A.resell(pickResell(32));
    let x = 0; Math.random = () => (x = (x * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 40; i++) newCustomer(); Math.random = () => .99;`);
  assert.ok(g('S.locs.every(l => custAt(l).length)'), 'customers at both locations');
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} vs ${b}`);
  near(g('sum(S.locs, revAt)'), g('monthlyRev()'));
  near(g('sum(S.locs, l => sum(Object.values(locCosts(l)), v => v)) + sum(Object.values(companyCosts()), v => v)'), g('monthlyCosts()'));
  const html = g('VIEWS.dash()');
  assert.match(html, /Profit per location/);
  assert.match(html, /Frankfurt/);
  assert.match(html, /Amsterdam/);
  assert.match(html, /Company-wide/);
});
