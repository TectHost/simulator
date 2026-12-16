// Pandemic, ransom DDoS, bad game versions, corrupted worlds, difficulty, scenarios, score and seeded runs.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup, loadGame } = require('./load');
const rich = () => {
  const game = setup('dal', { stage: 2, money: 1e6 });
  game.g(`S.customers = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, name: 'c' + i, cat: 'bud', ram: 4, price: 2, sid: 0, loc: S.locs[0].id, since: 1 }));
    S.hour = 24 * 400`);
  return game;
};

test('a lockdown lifts sign-ups by 40%, delays parts, and then ends', () => {
  const { g } = rich();
  const d0 = g('demand()');
  g('Math.random = () => .5; S.hz = { pandNext: 0 }; pandDaily()');
  assert.ok(g('pandOn()')); assert.ok(Math.abs(g('demand()') / d0 - 1.4) < 1e-9);
  assert.equal(g('S.market.hw >= 1 && (supplyDaily(), S.market.hw >= 1.1)'), true);
  assert.equal(g('leadDays(S.locs[0], "x", 1) >= LEAD.local[0] + 3'), true);
  g('S.hour += 24 * 91; supplyDaily()'); assert.equal(g('pandOn()'), false); assert.equal(g('pandMult()'), 1);
});

test('a ransom: refusing with good filtering is harmless, refusing without it hurts, paying works 40% of the time', () => {
  const { g } = rich();
  g('S.hz = { ranNext: 0 }; Math.random = () => .3; ranDaily()');
  assert.ok(g('S.hz.ran.amt') >= 2000 && g('S.hz.ran.amt') <= 10000); assert.ok(g('S.mail.some(m => m.from === "Anonymous")'));
  const amt = g('S.hz.ran.amt'), m0 = g('S.money');
  g('ranPay()'); assert.equal(g('S.money'), m0 - amt); assert.equal(g('S.hz.ran'), null); assert.equal(g('S.hz.hit ?? 0'), 0); // .3 < .4: it stopped
  g('S.hz.ran = { amt: 3000, until: day() + 5, loc: S.locs[0].id }; Math.random = () => .9; ranPay()');
  assert.equal(g('S.hz.hit'), 1); assert.equal(g('S.hz.ran'), null); // they attacked anyway
  g('S.locs[0].ddos = 3; S.hz.ran = { amt: 3000, until: day() + 5, loc: S.locs[0].id }; var r0 = S.rep; A.ranNo(); S.hour += 24 * 6; ranDaily()');
  assert.equal(g('S.rep'), g('r0')); assert.equal(g('S.hz.hit'), 2); // absorbed by the filter, no reputation lost
  g('S.locs[0].ddos = 0; S.hz.ran = { amt: 3000, until: day(), loc: S.locs[0].id }; ranDaily()');
  assert.ok(g('S.rep') < g('r0')); // unprotected: the attack got through
});

test('a bad game release crashes about 5% of servers; a sysadmin shortens it', () => {
  const { g } = rich();
  g(`S.servers.length = 0; for (let i = 0; i < 20; i++) S.servers.push({ id: i + 1, loc: S.locs[0].id, kind: 'own', used: 4, ram: 64, name: 's' + i }); S.hz = { bugNext: 0 }; var n = 0; Math.random = () => n++ === 4 ? .01 : .5; bugDaily()`);
  assert.equal(g('S.servers.filter(s => s.down).length'), 1); assert.equal(g('S.servers.find(s => s.down).down.days'), 2);
  g('S.servers.forEach(s => delete s.down); S.hz.bugNext = 0; S.staff.sysadmin = 2; n = 0; Math.random = () => n++ === 4 ? .01 : .3; bugDaily()');
  assert.equal(g('S.servers.find(s => s.down).down.days'), 1);
});

test('a corrupted world costs staff minutes with backups, a refund and a bad review without', () => {
  const { g } = rich();
  g('S.customers = [{ id: 1, name: "Zed", cat: "bud", ram: 4, price: 2, sid: 0, loc: S.locs[0].id, since: 1 }]; S.backups = 1; Math.random = () => 0; var m0 = S.money, r0 = S.rep; worldDaily()');
  assert.equal(g('m0 - S.money'), 8); assert.equal(g('S.hz.restored'), 1); assert.equal(g('S.rep'), g('r0'));
  g('S.backups = 0; m0 = S.money; Math.random = () => 0; worldDaily()');
  assert.equal(g('m0 - S.money'), 8); assert.equal(g('S.hz.refunded'), 1); assert.ok(g('S.rep') < g('r0'));
  assert.equal(g('S.customers.length'), 0); // 30% leave: random 0 is under it
});

test('Normal mode changes nothing; Easy and Hard shift churn, risk and interest', () => {
  const { g } = rich();
  g('S.debt = 10000; var base = { ch: churnChance(S.customers[0]), risk: baseRisk(S.locs[0]), int: companyCosts().Interest }');
  g('S.mode = "normal"'); assert.equal(g('churnChance(S.customers[0])'), g('base.ch')); assert.equal(g('baseRisk(S.locs[0])'), g('base.risk')); assert.equal(g('companyCosts().Interest'), g('base.int'));
  g('S.mode = "hard"'); assert.ok(Math.abs(g('baseRisk(S.locs[0]) / base.risk') - 1.5) < 1e-9); assert.ok(Math.abs(g('companyCosts().Interest / base.int') - 1.5) < 1e-9);
  g('S.mode = "easy"'); assert.ok(Math.abs(g('churnChance(S.customers[0]) / base.ch') - .75) < 1e-9);
});

test('hard mode saves only at payday', () => {
  const { g, store } = rich();
  g('S.mode = "hard"; S.hour = 24 * 40 + 5; save()'); assert.equal(Object.keys(store).filter(k => k.startsWith('mchost-save')).length, 0);
  g('modeMonth(); save()'); assert.equal(Object.keys(store).filter(k => k.startsWith('mchost-save')).length, 1);
});

test('start scenarios: ex-employee brings cash and one client; failing host brings debt', () => {
  const game = loadGame({ 'mchost-new': JSON.stringify({ mode: 'easy', scn: 'failing', seed: '' }) });
  const { g } = game;
  g('S = fresh(); newGameSetup()'); assert.equal(g('S.mode'), 'easy'); assert.equal(g('S.debt'), 25000); assert.equal(g('S.money'), 5000); assert.equal(g('S.rep'), 15);
  g(`localStorage.setItem(NEWKEY, '{"mode":"normal","scn":"exemp","seed":""}'); S = fresh(); newGameSetup()`);
  assert.equal(g('S.money'), 50000);
  g('HOSTS.budget = HOSTS.green = HOSTS.hotel = HOSTS.own = 1; HOSTS.max = 99; S.rep = 60; S.plans.bed.on = true; A.sel("dal"); A.open("dal-local"); S.at = S.locs[0].id; S.servers.push({ id: 99, loc: S.locs[0].id, kind: "own", cpu: "r7x", ram: 64, sto: "nvme", used: 0, st: 100, name: "x" }); scnDaily()');
  assert.equal(g('S.customers.length'), 1); assert.equal(g('S.scnDone'), true); g('scnDaily()'); assert.equal(g('S.customers.length'), 1);
});

test('same seed, same numbers; the generator state survives a save', () => {
  const run = () => {
    const { g } = loadGame({ 'mchost-new': JSON.stringify({ mode: 'normal', scn: 'garage', seed: 'abc' }) });
    g('S = fresh(); newGameSetup()');
    return g('[S.seed, Math.random(), Math.random()]');
  };
  const a = run(), b = run(); assert.equal(JSON.stringify(a), JSON.stringify(b)); assert.equal(a[0], 'abc');
  const { g } = loadGame();
  g('S = fresh(); S.seed = "k"; S.seedN = seedHash("k"); seedRng(S.seedN); Math.random()');
  const saved = g('JSON.stringify(S)'), next = g('Math.random()');
  g(`S = JSON.parse(${JSON.stringify(saved)}); rngResume()`); assert.equal(g('Math.random()'), next);
});

test('the score counts profit, customers and uptime, and the leaderboard keeps a run once, best ten', () => {
  const { g } = rich();
  g('S.history = [{ month: 1, rev: 10000, cost: 4000, customers: 40 }]; S.locs[0].dh = 0; S.locs[0].t0 = 1');
  assert.equal(g('score()'), 6000 / 50 + 40 * 8 + 1000);
  g('S.mode = "hard"'); assert.equal(g('score()'), Math.round((120 + 320 + 1000) * 1.5));
  g('boardPost("year"); S.history = []; boardPost("year")'); assert.equal(g('board().length'), 1); assert.equal(g('board()[0].score'), 2160); // best of the run is kept
  g('S.sandbox = true; S.rid = 5; boardPost("year")'); assert.equal(g('board().length'), 1);
  g('S.sandbox = false; for (let i = 0; i < 12; i++) { S.rid = 100 + i; boardPost("year"); }'); assert.equal(g('board().length'), 10);
});
