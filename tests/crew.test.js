// Crew: seniority, turnover, certificates, night cover, contractors, outsourced support, office, licences.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('juniors and seniors cost and do different amounts, old saves keep working', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.money = 1e6; delete S.sen; delete S.crew; A.hire("sysadmin")');
  assert.equal(g('staffEff("sysadmin")'), 1);
  const w = g('wage("sysadmin")');
  g('A.crewHire("sysadmin,sr"); A.crewHire("sysadmin,jr")');
  assert.equal(g('S.staff.sysadmin'), 3);
  assert.ok(Math.abs(g('staffEff("sysadmin")') - 3.1) < 1e-9);
  assert.ok(Math.abs(g('payroll()') - w * 3.2) < 1e-6);
  assert.ok(Math.abs(g("costs().Staff") - w * 3.2) < 1e-6);
});

test('raises and bonuses cut the odds of quitting; a quit leaves a seat empty then costs a recruiting month', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.money = 1e6; A.hire("support")');
  const base = g('quitOdds("support")');
  g('A.crewPay(2)'); assert.ok(g('quitOdds("support")') < base / 1.9);
  g('A.crewPay(-2); A.crewBonus()'); assert.equal(g('quitOdds("support")'), base * .5);
  g('Math.random = () => 0'); g('S.crew.bonus = 0; crewMonth()');
  assert.equal(g('S.staff.support'), 0); assert.equal(g('S.crew.vac.support'), 1);
  g('S.ledger = { rev: 0, cost: 0 }; Math.random = () => .99; crewMonth()');
  assert.equal(g('S.staff.support'), 1);
  assert.ok(g('S.ledger.cost') > 1000);
});

test('certificates add 10% effect once', () => {
  const { g } = setup('dal', { stage: 1 });
  g('S.money = 1e5; A.hire("neteng"); A.crewCert("neteng"); A.crewCert("neteng")');
  assert.ok(Math.abs(g('staffEff("neteng")') - 1.1) < 1e-9); assert.equal(g("S.money"), 1e5 - 1500 - g("S.ledger.cost") + g("S.ledger.cost"));
});

test('night incidents last longer without cover; follow-the-sun halves them', () => {
  const { g } = setup('dal', { stage: 1 });
  g('Math.random = () => 0'); // always night
  assert.equal(g('crewHours(4)'), 6);
  g('S.staff.sysadmin = 1; A.crewShift("oncall")'); assert.equal(g('crewHours(4)'), 4);
  g('S.crew.oncall = 0; S.crew.cover = 0'); assert.equal(g('crewHours(4)'), 6);
  g('S.money = 1e5; A.crewJob("cover")'); assert.equal(g('crewHours(4)'), 4);
  assert.equal(g('sunOn()'), false);
});

test('contractors, outsourced support, office and licences', () => {
  const { g } = setup('dal', { stage: 2 });
  g('S.money = 1e6; S.rep = 50; A.crewJob("audit")'); assert.equal(g('S.rep'), 52); assert.equal(g('S.money'), 1e6 - 1440);
  assert.equal(g('mspCost(400)'), 800 + 1200 + 400);
  g('S.customers.length'); const before = g('supportCap()');
  g('A.crewMsp(); S.customers = Array.from({ length: 900 }, () => ({}))'); assert.ok(g('supportCap()') >= 900);
  assert.equal(g("costs()['Managed support']"), g('mspCost(900)')); assert.ok(before < 900);
  g('A.crewOffice(2)'); assert.equal(g("costs().Office"), 2500); assert.equal(g('crewRep()'), 2);
  g('A.crewLic("win")'); assert.equal(g("costs()['Software licences']"), undefined); // no servers, no licences
  g('S.servers = [{ kind: "rent", ram: 16, used: 0 }, { kind: "rent", ram: 16, used: 0 }]'); assert.equal(g("crewCosts()['Software licences']"), 50); assert.equal(g('crewSign()'), 1.06);
});
