// Legal notices, audits, security incidents, breach, owner hours, alert rules, team log and the marketing and procurement managers.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const crowd = n => `S.customers = Array.from({ length: ${n} }, (_, i) => ({ id: 900 + i, name: 'C', cat: 'bud', ram: 1, reg: 'EU', price: 2, sid: 0, loc: S.locs[0].id, since: 1 }))`;

test('a lawyer pays most of a DMCA fine; with none you pay it all', () => {
  const { g } = setup('dal');
  g(crowd(600) + '; S.money = 100000; Math.random = () => 0; legalDaily()');
  const free = 100000 - g('S.money');
  assert.equal(free, 1000, 'the smallest GDPR fine (all customers are in the EU), nobody to answer it');
  g('S.money = 100000; A.lawyer(1); legalDaily()');
  assert.equal(100000 - g('S.money'), free * .5, 'lawyer on call halves it');
  g('A.lawyer(3)'); assert.equal(g('rk().lawyer'), 1, 'general counsel needs a later stage');
  assert.equal(g('riskCosts().Legal'), 500);
  assert.equal(g('costs().Legal'), 500, 'it is a monthly cost');
});

test('no legal events in the opening, and few customers means none', () => {
  const { g } = setup('dal', { stage: 0 });
  g(crowd(600) + '; S.money = 5; Math.random = () => 0; legalDaily(); secDaily()');
  assert.equal(g('S.money'), 5);
  g('S.stage = 1; ' + crowd(20) + '; legalDaily()'); assert.equal(g('S.money'), 5, 'under 40 customers');
});

test('an audit takes months, then lifts reputation and opens school and enterprise clients at a higher price', () => {
  const { g } = setup('dal', { stage: 2 });
  assert.ok(!g("clientKinds().some(k => k.kind === 'Enterprise' || k.kind === 'School district')"));
  const rep0 = g('riskRep()');
  g("A.audit('iso')"); assert.ok(!g("rk().aud.iso"), 'ISO needs a later stage');
  const m0 = g('S.money'); g("A.audit('soc2')"); assert.equal(m0 - g('S.money'), 20000);
  g('S.hour += 24 * 30 * 3; auditDaily()'); assert.ok(!g("held('soc2')"), 'still running');
  g('S.hour += 24 * 30 * 3; auditDaily()'); assert.ok(g("held('soc2')"));
  assert.equal(g('riskRep()') - rep0, 2);
  assert.ok(g("clientKinds().some(k => k.kind === 'Enterprise') && clientKinds().some(k => k.kind === 'School district')"));
  assert.ok(Math.abs(g("riskCosts().Audits") - 20000 * .2 / 12) < .01);
  g("Math.random = () => 0; S.rep = 90; maybeDeal(); 1"); // the first kind is Network: certified kinds are in the list, nothing breaks
  assert.equal(g('AUDIT.premium'), 1.15);
});

test('2FA halves panel incidents, a held audit cuts them more, and an incident costs reputation and a day of bills', () => {
  const { g } = setup('dal');
  const base = g('incidentChance()');
  g('A.twofa()'); assert.equal(g('incidentChance()'), base / 2);
  assert.equal(g('riskCosts()["Security tools"]'), 50);
  g("rk().aud.soc2 = { start: 1, done: true }"); assert.ok(g('incidentChance()') < base / 2);
  g(crowd(50) + '; S.rep = 60; S.ledger.cost = 0; Math.random = () => 0; secDaily()');
  assert.ok(g('S.rep') < 60 && g('S.ledger.cost') > 0, 'rep down, a day of bills credited');
  assert.match(g('rk().hist.map(h => h.msg).join()'), /Panel compromised/);
});

test('a data breach costs per record and cyber cover pays half', () => {
  const { g } = setup('dal');
  g(crowd(100) + '; S.money = 1000000; S.rep = 60; Math.random = () => 0; breach()');
  assert.equal(g('S.money'), 1000000 - 100 * 50);
  g('S.money = 1000000; S.cyber = true; Math.random = () => 0; S.customers = S.customers.slice(0, 100); breach()');
  assert.equal(g('S.money') > 1000000 - 100 * 50, true, 'cover paid part');
});

test('owner hours: actions cost hours, you may go past them, and only reputation pays', () => {
  const { g } = setup('dal');
  const cap = g('ownerCap()');
  assert.equal(cap, 120);
  g("ownerAct('open'); ownerAct('price'); ownerAct('nothing')");
  assert.equal(g('ownerUsed()'), 12.25);
  assert.equal(g('ownerRep()') === 0, true);
  g("for (let i = 0; i < 12; i++) ownerAct('open')");
  assert.ok(g('ownerRep()') < 0 && g('ownerRep()') >= -8);
  g('S.hour += 24 * 30; ownerUsed()'); assert.equal(g('rk().hrs'), 0, 'a new month starts clean');
  g("S.staff.sysadmin = 2"); assert.equal(g('ownerCap()'), 132);
});

test('the opening is never blocked by hours', () => {
  const { g } = setup('dal', { stage: 0 });
  g("for (let i = 0; i < 500; i++) ownerAct('open')");
  assert.equal(g("A.sel('dal'); S.locs.length"), 1);
  assert.equal(typeof g('repTarget()'), 'number');
});

test('alert rules pause the game on an outage, a DDoS knock-out and negative cash', () => {
  const { g } = setup('dal', { stage: 2 });
  g('speed = 4; offline(S.locs[0], 1, "x", "y", 1)'); assert.equal(g('speed'), 4, 'off by default');
  g("A.alert('outage')"); g('offline(S.locs[0], 1, "x", "y", 1)'); assert.equal(g('speed'), 0);
  g("speed = 4; A.alert('ddos'); S.stats.knocked = 0; ddosAttack(S.locs[0], 5000)"); assert.equal(g('speed'), 0);
  g("speed = 4; A.alert('cash'); S.hour = (MONTH - 1) * 24; S.money = 0; S.ledger = { rev: 0, cost: 50 }; cashAlert()"); assert.equal(g('speed'), 0);
  g("speed = 4; S.money = 100000; cashAlert()"); assert.equal(g('speed'), 4);
});

test('the team log keeps what every staff member did, newest first', () => {
  const { g } = setup('dal', { stage: 2 });
  g("staffLog('noc', 'NOC: one'); staffLog('cfo', 'CFO: two'); staffLog('cfo', 'CFO: stuck', true); staffLog('cfo', 'CFO: stuck', true)");
  assert.equal(g('rk().tlog.length'), 3, 'a repeated stuck message is logged once');
  assert.equal(g('rk().tlog[0].msg'), 'CFO: stuck');
  assert.match(g('VIEWS.teamlog()'), /NOC: one/);
  g("for (let i = 0; i < 400; i++) staffLog('noc', 'NOC: ' + i)"); assert.equal(g('rk().tlog.length'), 300);
});

test('marketing manager stops dear channels and starts cheap ones within the budget', () => {
  const { g } = setup('dal', { stage: 1 });
  g("S.hour = MONTH * 24; S.staff.mktmgr = 1; S.mm = { cpa: 1e9, budget: 1000 }; mmDaily()");
  assert.ok(g('S.mkt.forum && S.mkt.lists && !S.mkt.search'), 'cheap channels on, search ads over the budget');
  g('S.mm.cpa = 0.0001; mmDaily()'); assert.ok(g('!S.mkt.forum && !S.mkt.lists'), 'all too dear');
  assert.match(g("S.sact.mktmgr.join('|')"), /Marketing manager/);
});

test('procurement agent builds through A.build only while the index is low and a plan is short', () => {
  const { g } = setup('dal', { stage: 2 });
  g("S.locs[0].racks = 1; S.plans.bed.on = true; S.buy = { idx: 95, free: 20, budget: 1e6, m: 0, used: 0 }; S.build = { cpu: 'r7x', ram: 64, sto: 'nvme' }; S.market.hw = 1.2; buyDaily()");
  assert.equal(g('S.servers.length'), 0, 'index too high');
  g('S.market.hw = .9; buyDaily()'); assert.ok(g('S.servers.length') >= 1, 'bought');
  assert.ok(g("S.servers.every(s => s.kind === 'own')"));
  g('S.buy.budget = 0; S.servers = []; S.buy.used = 0; buyDaily()'); assert.equal(g('S.servers.length'), 0, 'budget used');
});
