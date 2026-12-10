// Selling IP space: the leasing desk and IP space with transit.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

// a company with a RIPE membership, an AS number and one live own block of `size` addresses, not announced
const owner = (size = 256, stage = 2) => {
  const game = setup('fra', { stage, money: 5e6 });
  game.g(`A.rack(1); A.sel('fra'); A.tr(FAC[S.locs[0].fac].carriers.find(k => PA_CARRIER[CARRIERS[k].tier]) + ',1'); var L = S.locs[0];
    A.rirJoin('ripe'); A.asn('ripe'); S.hour += 20 * 24; var b = addBlock({ src: 'own', prov: 'wait', rir: 'ripe', size: ${size}, hold: 0 })`);
  return game;
};

test('blocks offered on the desk find tenants who pay the list price', () => {
  const { g } = owner();
  g('ipdDaily()');
  assert.equal(g('b.out'), undefined, 'not offered');
  g('A.ipRent(b.id); Math.random = () => 0; ipdDaily()');
  assert.equal(g('typeof b.out.name'), 'string');
  assert.ok(Math.abs(g('b.out.mo') - 256 * g('ipdList(b)')) < .01);
  assert.equal(g('ipLeaseRev()'), g('b.out.mo'));
  assert.ok(g('monthlyRev()') >= g('b.out.mo'));
  assert.equal(g('ipRouted(b, L)'), false, 'leased space is not yours to route');
  assert.equal(g("sellWhy(b)"), 'leased out');
  assert.match(g('VIEWS.ips()'), /Leasing desk/);
});

test('a pricier desk draws fewer tenants and keeps fewer at renewal', () => {
  const { g } = owner();
  g("A.ipRent(b.id); ipdLet(b, 'isp', 'X Net', .45, 1); Math.random = () => .85; S.hour = b.out.until * 24");
  g('ipdRenew(b)');
  assert.ok(g('!!b.out'), 'fair price: renewed');
  g("A.ipdSet('50'); A.ipdSet('50'); S.hour = b.out.until * 24; ipdRenew(b)");
  assert.equal(g('ipdPolicy().pct'), 200);
  assert.equal(g('b.out'), undefined, 'double the market: gone');
});

test('a /22 or bigger, or any block while the desk asks first, comes as an Inbox offer', () => {
  const { g } = owner(1024);
  g('A.ipRent(b.id); Math.random = () => 0; ipdDaily()');
  assert.equal(g('b.out'), undefined);
  const id = g('S.mail.find(m => m.deal?.ipl).id');
  assert.ok(g(`dealCheck(findMail(${id}).deal).ok`));
  g('ipdDaily()');
  assert.equal(g('S.mail.filter(m => m.deal?.ipl).length'), 1, 'one open offer per block');
  g(`A.accept(${id})`);
  assert.equal(g('b.out.name'), g(`findMail(${id}).deal.client`));
  assert.match(g(`dealBox(findMail(${id}))`), /Signed/);
});

test('abusive tenants blocklist the block and can be evicted', () => {
  const { g } = owner();
  g("A.ipRent(b.id); ipdLet(b, 'vpn', 'X VPN', .5, 12); A.ipdEvict(b.id)");
  assert.ok(g('!!b.out'), 'no eviction while the block is clean');
  g('Math.random = () => 0; ipdDaily()');
  assert.equal(g('b.dirty'), true);
  g('A.ipdEvict(b.id)');
  assert.equal(g('b.out'), undefined);
});

test('transit buyers get IPv4 from own space and IPv6 from the registry, billed with transit', () => {
  const { g } = owner(1024, 4);
  g("b.loc = L.id; var s = tsAdd(L, 'isp', 'X Net', 10, .1, 12, .5); Math.random = () => 0");
  const ips = g("tsipGive(s, { v4: 256, v6: 4096 })");
  assert.match(ips, /IPv4.*IPv6/);
  assert.equal(g('s.v4p'), g('tsipPolicy().v4'));
  assert.equal(g('s.v6p'), 0, 'IPv6 free by default');
  assert.ok(Math.abs(g('tsRev(L)') - g('tsBill(s)') - 256 * g('s.v4p')) < 1e-9);
  assert.equal(g('ipUsed(L)'), 256);
  assert.equal(g('v6Used()'), 4096);
  assert.match(g('VIEWS.transit()'), /IP space for transit buyers/);
  assert.match(g('VIEWS.transit()'), /v6 \/36/);
  assert.ok(Math.abs(g("revenues()['Transit sales'] + revenues()['Transit IPs']") - g('tsRev(L)')) < 1e-9);
  assert.match(g('VIEWS.dash()'), /Transit sales/, 'the dashboard shows transit income on its own line');
  assert.match(g('VIEWS.finance()'), /Transit sales/);
  g("var lb = addBlock({ src: 'own', prov: 'wait', rir: 'ripe', size: 256 }); ipdLet(lb, 'isp', 'Y Net', .45, 3)");
  const pops = g('popCards()');
  assert.match(pops, /Transit sales[\s\S]*Company-wide[\s\S]*IP leasing/, 'transit in its location, leasing company-wide');
  assert.ok(pops.includes(`Total profit <b class="${g('monthlyRev() >= monthlyCosts()') ? 'good' : 'bad'}">${g('money(monthlyRev() - monthlyCosts())')}/mo`), 'the cards add up');
  g("S.tsip = { v4: .8, v6: 0 }; A.tsipSet('v6:5'); A.tsipSet('v4:market')");
  assert.equal(g('tsipPolicy().v6'), 5);
  g("var s2 = tsAdd(L, 'isp', 'Y Net', 10, .1, 12, .5)");
  assert.equal(g("tsipGive(s2, { v4: 4096, v6: 1 })").includes('IPv4'), false, 'not enough own IPv4 left');
});

test('IPv6 runs out of a /32 and the registry extends it once 75% is used', () => {
  const { g } = owner(256, 4);
  g("for (let i = 0; i < 12; i++) tsAdd(L, 'isp', 'Z', 1, .1, 12, .5).v6 = 4096");
  assert.equal(g('v6Free()'), 65536 - 12 * 4096);
  assert.equal(g("tsipGive(S.tsales[0], null)"), '');
  g("A.v6More('ripe')");
  assert.equal(g('v6Pool()'), 2 * 65536);
  assert.match(g('v6Of(S.rir.ripe)'), /\/31$/);
});

test('transit requests list IP space as optional and include what you can give', () => {
  const { g } = owner(1024, 4);
  g("b.loc = L.id; FAC[L.fac].carriers.slice(0, 3).forEach(k => L.tr[k] = 10)");
  g("tsDealMail(L, 'isp', 1, .3); var d = S.mail[0].deal; Object.assign(d, { v4: 256, v4p: .8, v6: 1, v6p: 0 })");
  assert.ok(g('dealCheck(d).ok'));
  g('d.v4 = 4096');
  assert.ok(g('dealCheck(d).ok'), 'too little IPv4 does not block the deal');
  g('signContract(d)');
  assert.equal(g('S.tsales[0].v4'), undefined);
  assert.equal(g('S.tsales[0].v6'), 1);
});
