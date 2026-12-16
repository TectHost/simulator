// Offers with a choice, regulatory and supply-chain events, hardware lead times.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const rich = () => {
  const game = setup('dal', { stage: 2, money: 1e6 });
  game.g(`S.customers = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, name: 'c' + i, cat: 'bud', ram: 4, price: 2, sid: 0, loc: S.locs[0].id, since: 1 }));
    S.history = [{ month: 1, rev: 10000, cost: 4000, customers: 40 }]; S.hour = 24 * 130`);
  return game;
};
const offer = (g, kind) => g(`S.ev2 = { cur: { kind: '${kind}', from: 'Acme', v: offerValue('${kind}'), until: day() + 12 } }`);

test('an offer arrives once the company is known, with a mail, and ignoring it declines it', () => {
  const { g } = rich();
  g('Math.random = () => .5; offersDaily()');
  g('S.ev2.next = 0; offersDaily()'); assert.ok(g('S.ev2.cur?.kind'), 'an offer is on the table');
  assert.ok(g("S.mail.some(m => m.from === S.ev2.cur.from)"));
  g('S.hour += 24 * 13; offersDaily()'); assert.equal(g('S.ev2.cur'), null); assert.ok(g('S.ev2.next') > g('day()'));
});

test('selling the company: two years of profit in cash, 40% of customers and 10 reputation gone', () => {
  const { g } = rich();
  assert.equal(g('offerValue("buyout")'), 2 * 12 * 6000);
  offer(g, 'buyout'); g('S.rep = 50; var n = 0; Math.random = () => (n++ % 2 ? .1 : .9); var m0 = S.money; offerYes()');
  assert.equal(g('S.money - m0'), 144000); assert.equal(g('S.customers.length'), 20); assert.equal(g('S.rep'), 40);
  assert.equal(g('S.ev2.cur'), null);
  offer(g, 'buyout'); g('S.rep = 50; A.ofNo()'); assert.equal(g('S.rep'), 53);
});

test('an exclusive pays upfront and cuts sign-ups for six months; a sponsorship needs the cash and buys reputation', () => {
  const { g } = rich();
  const d0 = g('demand()'), seas = g('seasonal(day())');
  offer(g, 'exclusive'); const v = g('S.ev2.cur.v'), m0 = g('S.money'); g('offerYes()');
  assert.equal(g('S.money') - m0, v); assert.ok(Math.abs(g('demand()') - d0 * .85) < d0 * 1e-9); assert.ok(seas > 0);
  assert.equal(g('exclMult()'), .85); g('S.hour += 24 * 181'); assert.equal(g('exclMult()'), 1);
  offer(g, 'sponsor'); g('S.rep = 50; S.money = 10'); assert.match(g('offerYes()'), /Not enough money/); assert.equal(g('S.ev2.cur.kind'), 'sponsor');
  g('S.money = 1e6; offerYes()'); assert.equal(g('S.rep'), 55);
});

test('a data localisation law cuts sign-ups from its region at foreign locations only', () => {
  const { g } = rich();
  const c = g('city(S.locs[0].city)');
  assert.equal(g(`regLocal('EU', city('dal'))`), 1);
  g(`S.ev2 = { regs: [{ k: 'local', reg: 'EU', until: day() + 100 }] }`);
  assert.equal(g(`regLocal('EU', city('dal'))`), .3); assert.equal(g(`regLocal('NA', city('dal'))`), 1);
  assert.equal(g(`regLocal('EU', city('lon'))`), 1, 'a local location is fine');
  assert.ok(g('signChance("EU", S.locs[0])') < g('(S.ev2.regs = [], signChance("EU", S.locs[0]))') * .5 + 1e-9);
  assert.ok(c);
});

test('a power tax and a CPU export ban lift prices for their months, then fade', () => {
  const { g } = rich();
  g(`S.ev2 = { rgNext: 1e9, regs: [{ k: 'powtax', reg: 'EU', until: day() + 30 }, { k: 'export', reg: 'NA', until: day() + 30 }] }; regsDaily()`);
  assert.equal(g('S.market.power.EU'), 1.2); assert.equal(g('S.market.hw'), 1.2);
  g('S.hour += 24 * 31; regsDaily(); S.market.hw = 1; S.market.power.EU = 1; regsDaily()');
  assert.equal(g('S.market.hw'), 1); assert.equal(g('regsOn().length'), 0);
  g('Math.random = () => .3; S.ev2 = { rgNext: 0 }; regsDaily()'); assert.equal(g('S.ev2.regs.length'), 1); assert.ok(g('S.news[0].title').length > 5);
});

test('the first server of the game arrives at once, later own builds and BidBay buys ship, and stock deploys instantly', () => {
  const { g } = setup('dal', { stage: 2, money: 1e6 });
  g(`A.rack(1); S.build = { cpu: 'r5x', ram: 64, sto: 'hdd' }; A.build(); A.build()`);
  assert.ok(g('online(S.servers[0])'), 'the opening is instant');
  const s = g('S.servers[1]'); assert.ok(s.ship > g('day()') && s.ship - g('day()') <= 5, 'same city: 1-5 days');
  assert.ok(!g('online(S.servers[1]) || intake(S.servers[1])'));
  g('S.servers[1].ship = day() + 1; S.hour += 24; hwDaily(); leadDaily()');
  assert.ok(g('online(S.servers[1])') && g('S.servers[1].ship') === undefined);
  g('usedRefresh(); S.nid += 3; S.bidbay.items.forEach(it => { it.broken = null; })'); g('A.bid(S.bidbay.items[0].id)');
  assert.ok(g('S.servers.at(-1).ship') > 0, 'BidBay parts ship too');
});

test('imported hardware takes one to three weeks, and a chip shortage adds to every lead time', () => {
  const { g } = setup('sao', { stage: 2, money: 1e6 });
  const d = g(`leadDays(S.locs[0], 'build:x', 5)`); assert.ok(d >= 7 && d <= 21, 'cross-border: ' + d);
  g(`S.ev2 = { sup: [{ k: 'chips', until: day() + 100 }] }`);
  assert.equal(g(`leadDays(S.locs[0], 'build:x', 5)`), d + 21);
  g('S.ev2.spNext = 1e9; S.market.hw = 1; supplyDaily()'); assert.equal(g('S.market.hw'), 1.25);
  g('S.ev2.sup = []; Math.random = () => .3; S.ev2.spNext = 0; S.hour = 24 * 200; supplyDaily()'); assert.equal(g('S.ev2.sup.length'), 1);
});
