// Uptime SLAs on client contracts: a requirement checked against the location's year, a price premium and a bigger credit per outage.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const game = () => {
  const x = setup('dal', { stage: 2, money: 1e6 });
  x.g("A.rack(1); S.build = { cpu: 'r5x', ram: 64, sto: 'sata' }; A.build(); var L = S.locs[0]; L.t0 = day() - 100; L.dh = 0; S.servers.forEach(s => { s.used = 0; });");
  return x;
};
const deal = (sla) => `{ client: 'Test Co', cat: 'std', reg: 'NA', status: 'open', ram: 8, city: null, ddos: 0, price: 4, months: 6, deadline: day() + 7, gbps: 0, sla: ${sla} }`;

test('an SLA row appears for deals that ask for one, and is met by a location with enough uptime', () => {
  const { g } = game();
  const rows = sla => g(`JSON.stringify(dealRows(${deal(sla)}, L).rows.map(r => r[0]))`);
  assert.ok(!/uptime/.test(rows('undefined')));
  assert.match(rows(0), /99\.9% uptime over the last year: you have 100\.00%/);
  assert.match(rows(1), /99\.95% uptime/);
  assert.equal(g(`dealRows(${deal(0)}, L).rows.filter(r => /uptime/.test(r[0]))[0][1]`), true);
});

test('a location that was offline too long fails the SLA row; 99.9% needs about 2 hours a year or less', () => {
  const { g } = game();
  g('L.dh = 24 * 100 * .0004'); // 99.96% over 100 days: meets 99.9%, not 99.95%... of 2400 h that is 0.96 h
  const met = sla => g(`dealRows(${deal(sla)}, L).rows.filter(r => /uptime/.test(r[0]))[0][1]`);
  assert.equal(met(0), true);
  assert.equal(met(1), true);
  g('L.dh = 24 * 100 * .002'); // 99.8%
  assert.equal(met(0), false);
  assert.equal(met(1), false);
  g('L.dh = 24 * 100 * .0007'); // 99.93%
  assert.equal(met(0), true);
  assert.equal(met(1), false);
});

test('the contract keeps its tier, and an outage credits 25% / 50% of a month instead of 10%', () => {
  const { g } = game();
  g(`var D0 = ${deal(0)}; var D1 = ${deal(1)}; var D2 = ${deal('undefined')}; signContract(D0); signContract(D1); signContract(D2)`);
  assert.equal(g('JSON.stringify(S.contracts.map(k => k.sla))'), '[0,1,null]');
  const before = g('S.ledger.cost'); g('slaBreach(L)');
  const month = 8 * 4;
  assert.ok(Math.abs(g('S.ledger.cost') - before - month * (.25 + .5 + .1)) < 1e-6);
});

test('SLA offers carry the tier premium and are chosen from the name, without using the random generator', () => {
  const { g } = game();
  assert.ok(Math.abs(g('SLA.tiers[0].premium + SLA.tiers[1].premium') - .23) < 1e-9);
  let seen = 0, withSla = 0;
  for (let i = 0; i < 300; i++) {
    g(`Math.random = (() => { let n = ${i} * 7919; return () => ((n = (n * 16807 + 11) % 2147483647) / 2147483647); })(); S.mail = []; S.hour = ${i} * 24; maybeDeal()`);
    const m = g('S.mail.find(m => m.deal && !m.deal.tr && !m.deal.ipl)?.deal');
    if (!m) continue;
    seen++;
    if (m.sla != null) { withSla++; assert.ok([0, 1, 2].includes(m.sla)); }
  }
  assert.ok(seen > 20, 'enough offers to look at');
  assert.ok(withSla / seen > .1 && withSla / seen < .5, `about 30% carry an SLA, got ${withSla}/${seen}`);
});
