// Client deals, contracts and their requirements.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

const deal = (extra = '') => `({ client: 'Test Network', cat: 'pre', reg: 'NA', city: null, ram: 100, gbps: .1, ddos: 0,
  price: 3, months: 3, status: 'open', haggled: false, deadline: 99 ${extra} })`;

test('a deal is only acceptable when every requirement is met', () => {
  const { g } = setup('dal');
  g(`var d = ${deal()}`);
  assert.equal(g('dealCheck(d).ok'), false, 'no servers yet');
  g("A.rent('r9')"); // 128 GB NVMe
  assert.equal(g('dealCheck(d).ok'), true);
  g(`d = ${deal(", city: 'chi'")}`);
  assert.equal(g('dealCheck(d).ok'), false, 'wrong city');
  g(`d = ${deal(', ddos: 1')}`);
  assert.equal(g('dealCheck(d).ok'), false, 'needs DDoS protection');
  g('S.locs.forEach(l => l.ddos = 1)');
  assert.equal(g('dealCheck(d).ok'), true);
  g(`d = ${deal(', gbps: 5')}`);
  assert.equal(g('dealCheck(d).ok'), false, 'not enough bandwidth');
});

test('signing splits RAM over servers and reserves bandwidth; ending frees it', () => {
  const { g } = setup('dal');
  g("A.rent('r7'); A.rent('r7')"); // 2 x 64 GB
  const bw = g('bwUsed(S.locs[0])');
  g(`var d = ${deal()}; signContract(d)`);
  assert.equal(g('d.status'), 'won');
  assert.equal(g('S.contracts.length'), 1);
  assert.equal(g('S.customers.filter(c => c.contract).reduce((a, c) => a + c.ram, 0)'), 100);
  assert.equal(g('S.servers.reduce((a, s) => a + s.used, 0)'), 100);
  assert.ok(Math.abs(g('bwUsed(S.locs[0])') - (bw + .1 + 100 * g('GBPS_PER_GB'))) < 1e-9);
  g('endContract(S.contracts[0])');
  assert.equal(g('S.customers.length'), 0);
  assert.equal(g('S.servers.reduce((a, s) => a + s.used, 0)'), 0);
});

test('accept from the inbox works and contract clients never churn', () => {
  const { g } = setup('dal');
  g(`A.rent('r9'); var m = mail('Test', 'Hosting request', 'body', ${deal()}); A.accept(m.id)`);
  assert.equal(g('m.deal.status'), 'won');
  g('Math.random = () => 0; S.rep = 0; S.hour = 24; daily()'); // worst case churn roll
  assert.ok(g('S.customers.some(c => c.contract)'));
});

test('haggling works once', () => {
  const { g } = setup('dal');
  g(`var m = mail('Sam · Test', 'Hosting request', 'body', ${deal()}); Math.random = () => 0; A.haggle(m.id)`);
  assert.equal(g('m.deal.price'), 3.36);
  g('A.haggle(m.id)');
  assert.equal(g('m.deal.price'), 3.36);
});

test('offers expire after their deadline', () => {
  const { g } = setup('dal');
  g(`var m = mail('Test', 'Hosting request', 'body', ${deal(', deadline: 1')}); S.hour = 48; dailyMail()`);
  assert.equal(g('m.deal.status'), 'expired');
});

test('an incident at a contract location credits the client', () => {
  const { g } = setup('dal');
  g(`A.rent('r9'); signContract(${deal()}); slaBreach(S.locs[0])`);
  assert.ok(Math.abs(g('S.ledger.cost') - 100 * 3 * .1) < 1e-9);
});

test('the inbox marks deals waiting for a reply and can show only those', () => {
  const { g } = setup('fra');
  g(`mail('Bank', 'Statement', 'x');
    var open = mail('A', 'Offer A', 'x', ${deal()}), won = mail('B', 'Offer B', 'x', ${deal()}); won.deal.status = 'won';`);
  const all = g('VIEWS.inbox()');
  assert.match(all, /deal-todo[\s\S]*Reply needed · \d+d left/);
  assert.match(all, /deal-won[\s\S]*Signed/);
  assert.match(all, /Reply needed \(1\)/);
  g("A.mailFilter('todo')");
  const todo = g('VIEWS.inbox()');
  assert.match(todo, /Offer A/);
  assert.doesNotMatch(todo, /Offer B|>Statement</);
});

test('on a tie the deal shows the location with the most free RAM of that grade', () => {
  const { g } = setup('hel', { stage: 3, money: 5e6 });
  g("A.sel('ams'); A.open('ams-own')");
  // Helsinki: 3 GB Premium free but plenty of transit; Amsterdam: 128 GB free, too little bandwidth. Both fail one check.
  g(`var [h, a] = S.locs; h.tr = { cheap: 2 }; S.servers.push({ id: 900, loc: h.id, sto: 'nvme', st: 100, ram: 64, used: 61 },
    { id: 901, loc: a.id, sto: 'nvme', st: 100, ram: 128, used: 0 })`);
  g(`var d = ${deal(", reg: 'EU', ram: 72, gbps: .5")}`);
  assert.equal(g('city(dealCheck(d).loc.city).name'), 'Amsterdam');
  assert.match(g('dealCheck(d).rows[1][0]'), /you have 128 GB/);
});

test('a deal for a city shows that location, even when another one meets more checks', () => {
  const { g } = setup('hel', { stage: 3, money: 5e6 });
  g("A.sel('ams'); A.open('ams-own')");
  // Helsinki has the RAM and the bandwidth; Amsterdam (the requested city) has neither
  g(`var [h, a] = S.locs; h.tr = { cheap: 2 }; S.servers.push({ id: 900, loc: h.id, sto: 'nvme', st: 100, ram: 128, used: 0 })`);
  g(`var d = ${deal(", city: 'ams', ram: 72")}`);
  assert.equal(g('city(dealCheck(d).loc.city).name'), 'Amsterdam');
  assert.equal(g('dealCheck(d).rows[0][1]'), true);
});

test('Settings > Mail hides a kind of email and remembers it', () => {
  const { g, store } = setup('dal');
  g("A.mailKind('sla')");
  assert.deepEqual(JSON.parse(store['mchost-mail-off']), { sla: true });
  const n = g('S.mail.length');
  g("mail('X', 'sla', '', null, 'sla')");
  assert.equal(g('S.mail.length'), n, 'hidden kind does not arrive');
  g("mail('X', 'bank', '', null, 'bank'); mail('X', 'plain', '')");
  assert.equal(g('S.mail.length'), n + 2);
});

test('inbox: delete one email or clear all read ones; open offers are kept', () => {
  const { g } = setup('dal');
  g(`S.mail = []; mail('A', 'read note', ''); mail('B', 'unread note', ''); mail('C', 'offer', '', ${deal()}); mail('D', 'done offer', '', ${deal(", status: 'declined'")})`);
  g("S.mail.forEach(m => m.read = m.subject !== 'unread note')");
  const id = s => g(`S.mail.find(m => m.subject === '${s}').id`);
  g(`A.delMail(${id('offer')})`);
  assert.equal(g('S.mail.length'), 4, 'an offer waiting for a reply cannot be deleted');
  g(`A.delMail(${id('done offer')})`);
  assert.equal(g('S.mail.length'), 3);
  assert.match(g('VIEWS.inbox()'), /Clear read \(1\)/);
  g("A.clearMail('read'); dlg.onOk({})");
  assert.equal(g("S.mail.map(m => m.subject).sort().join()"), 'offer,unread note');
});

test('inbox: clear all unread mail; read mail and open offers are kept', () => {
  const { g } = setup('dal');
  g(`S.mail = []; mail('A', 'read note', ''); mail('B', 'unread note', ''); mail('C', 'unread offer', '', ${deal()}); mail('D', 'unread done offer', '', ${deal(", status: 'declined'")})`);
  g("S.mail.forEach(m => m.read = m.subject === 'read note')");
  assert.equal(g('S.mail.filter(m => canClear(m, true)).length'), 2, 'the open offer is not counted');
  g("A.clearMail('unread'); dlg.onOk({})");
  assert.equal(g("S.mail.map(m => m.subject).sort().join()"), 'read note,unread offer');
});

test('the account manager signs offers that meet every requirement and leaves the rest', () => {
  const { g } = setup('dal', { stage: 2, money: 1e6 });
  g(`A.rent('r9'); var ok = mail('A', 'Hosting request', 'x', ${deal()}); var bad = mail('B', 'Hosting request', 'x', ${deal(', ddos: 2')})`);
  g('autoSign()');
  assert.equal(g('ok.deal.status'), 'open', 'nobody is hired yet');
  g('A.hire("acct"); A.hire("acct"); autoSign()');
  assert.equal(g('S.staff.acct'), 1, 'only one can be hired');
  assert.equal(g('ok.deal.status'), 'won');
  assert.equal(g('bad.deal.status'), 'open', 'missing DDoS protection: left for the player');
  assert.equal(g('ok.read'), true, 'what he signs does not count as unread');
  assert.equal(g('bad.read'), false);
  assert.equal(g('S.mail.filter(m => !m.read).length'), 1, 'only the offer he left raises the Inbox badge');
  // a new offer he can sign: handled on arrival, with no "New email" or "Contract signed" toast
  g(`A.rent('r9'); A.sel('dal'); A.tr(FAC[S.locs[0].fac].carriers[0] + ',1'); var toasted = []; toast = h => toasted.push(h); var now = mail('C', 'Hosting request', 'x', ${deal()})`);
  assert.equal(g('now.deal.status'), 'won');
  assert.equal(g('now.read'), true);
  assert.equal(g('toasted.length'), 0);
  g(`mail('D', 'Hosting request', 'x', ${deal(', ddos: 2')})`);
  assert.equal(g('toasted.length'), 1, 'one he cannot sign still announces itself');
  assert.equal(g('S.contracts.length'), 2);
});
