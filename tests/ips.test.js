// IP addresses: provider blocks, own servers needing IPv4, the add-on, registries, the transfer market, leasing and IPv6.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup, loadGame } = require('./load');

// a colo company in Dallas with one rack (its /29 gives 5 usable IPv4) and one paid carrier
const colo = () => {
  const game = setup('dal', { stage: 2, money: 1e6 });
  game.g("A.rack(1); A.sel('dal'); A.tr(FAC[S.locs[0].fac].carriers.find(k => PA_CARRIER[CARRIERS[k].tier]) + ',1'); var L = S.locs[0]; S.build = { cpu: 'r5x', ram: 64, sto: 'hdd' }; ipOffersTick(true)");
  return game;
};

test('nothing about IPs before Colocation: the page is hidden and rented servers need none', () => {
  const { g } = setup('dal', { stage: 1 });
  assert.equal(g("pageOn('ips')"), false);
  g("A.rent(rentedAt(loc(S.at))[0].id)");
  assert.equal(g('ipUsed(S.locs[0])'), 0);
  assert.equal(g("ipRoom(S.servers[0], 'net', ipFreeBy())"), true);
  assert.match(g('VIEWS.ips()'), /Unlocks at/);
});

test('every own server takes an IPv4; without one free it cannot be built', () => {
  const { g } = colo();
  assert.equal(g('ipCap(L)'), 5, 'a /29 comes with the racks');
  for (let i = 0; i < 6; i++) g('A.build()');
  assert.equal(g("S.servers.filter(s => s.kind === 'own').length"), 5);
  assert.equal(g('ipFree(L)'), 0);
  assert.match(g('VIEWS.servers()'), /No free IPv4 here/);
});

test('provider blocks cost per IP, need justification and stay with their provider', () => {
  const { g } = colo();
  const o = g('paOffers(L)');
  assert.equal(o[0].per <= o[o.length - 1].per, true, 'cheapest first');
  assert.equal(g('paOffers(L)[0].justified'), false, 'the /29 is unused: nothing more yet');
  g('A.build(); A.build(); A.build(); A.build()');
  assert.equal(g('paOffers(L)[0].justified'), true, '80% used');
  const k = g("paOffers(L).find(o => o.prov !== 'house').prov");
  g(`S.ipAt = L.id; A.ipPa('${k},32')`);
  assert.equal(g('ipCap(L)'), 5 + 29);
  assert.ok(Math.abs(g("locCosts(L)['IP addresses']") - 32 * g(`PA_CARRIER[CARRIERS['${k}'].tier]`)) < .01);
  g(`A.ipPa('${k},256')`);
  assert.equal(g('S.ipb.length'), 1, 'not justified any more after a big block');
  g(`L.tr['${k}'] = 0; ipDaily()`);
  assert.equal(g('S.ipb.length'), 0, 'dropping the carrier returns its IPs');
});

test('Networks customers on own servers need a free IPv4; running short takes dedicated IPs back', () => {
  const { g } = colo();
  g("S.build = { cpu: 'e9', ram: 512, sto: 'nvme' }; A.build(); var s = S.servers[0]");
  assert.ok(g("fits(s, 'net')"));
  g('S.ipAddon.on = true; S.plans = Object.fromEntries(Object.keys(S.plans).map(k => [k, { on: k === "net", price: CATS[k].ref }])); Math.random = () => 0');
  for (let i = 0; i < 6; i++) g('newCustomer()');
  assert.equal(g("S.customers.filter(c => c.cat === 'net').length"), 4, '5 usable: 1 for the server, 4 for Networks customers');
  assert.ok(g('S.customers.every(c => c.ip === 1 && c.ipp === 0)'), 'included in the plan');
  assert.match(g('S.log[0]'), /no free IPv4/);
  g('A.rack(-1)'); // no racks: the included /29 is gone
  g('L.racks = 0; ipDaily()');
  assert.equal(g("S.customers.filter(c => c.cat === 'net').length"), 0);
  assert.equal(g('S.servers[0].used'), 0, 'server RAM counter follows');
});

test('the dedicated IP add-on sells to some customers and earns its price', () => {
  const { g } = colo();
  g("A.build(); var s = S.servers[0]; A.ipAddon('on'); A.ipAddon('market'); Math.random = () => 0");
  assert.ok(g('addonTake("pre") > 0 && addonTake("bud") < addonTake("pre")'));
  const take = g("ipTake(s, 'pre', ipFreeBy())");
  assert.equal(take.ip, 1);
  assert.equal(take.ipp, g('S.ipAddon.price'));
  g("S.customers.push({ id: 999, name: 'x', cat: 'pre', ram: 4, reg: 'NA', price: 5, sid: s.id, loc: L.id, since: 1, ip: 1, ipp: 3 })");
  assert.equal(g('ipRev()'), 3);
  assert.ok(g('monthlyRev()') >= 3 + 20);
});

test('registries: join, ASN, BGP, buying a block and the registry hold', () => {
  const { g } = colo();
  g("S.ipOffers.buy = [{ id: 1, broker: 'blockbroker', rir: 'ripe', size: 512, dirty: false, price: 25 }]");
  g('A.ipBuy(1)');
  assert.equal(g('S.ipb.length'), 0, 'not a RIPE member');
  const m = g('S.money');
  g("A.rirJoin('ripe'); A.asn('ripe'); A.ipBuy(1); var b = S.ipb[0]");
  assert.ok(Math.abs(m - g('S.money') - (1100 + 512 * 25 * 1.05 + g('wireFee(1)'))) < .01, 'registry fees, the block and a bank wire');
  assert.ok(g("costs()['IP registries']") > 140, 'yearly fee billed monthly');
  assert.equal(g('ipLive(b)'), false, 'transfer pending');
  g('b.loc = L.id');
  assert.equal(g('ipCap(L)'), 5, 'not routed before the transfer and the ASN');
  g('S.hour = (b.ready - 1) * 24; ipDaily()');
  assert.equal(g('bgp(L)'), true);
  assert.equal(g('ipCap(L)'), 5 + 506);
  assert.match(g('sellWhy(b)'), /hold|announced/);
  g('A.ipSplit(b.id)');
  assert.equal(g('S.ipb.map(x => x.size).join()'), '256,256');
  g('b.loc = null; S.hour = b.hold * 24'); assert.equal(g('sellWhy(b)'), '');
  g('A.ipSell(b.id); A.modalOk()');
  assert.equal(g('S.ipb.length'), 1);
  g("A.ipRent(S.ipb[0].id); ipdLet(S.ipb[0], 'isp', 'X Net', .45, 3)");
  assert.ok(g('ipLeaseRev()') > 50);
  assert.equal(g("A.rirLeave('ripe'), !!S.rir.ripe"), true, 'cannot leave while holding blocks');
});

test('ARIN bills by size, waiting lists are once only, leases need BGP to route', () => {
  const { g } = colo();
  g("A.rirJoin('arin')");
  assert.equal(g("rirYr('arin')"), 250);
  g("S.ipb.push({ id: 5, v: 4, src: 'own', rir: 'arin', size: 4096, pfx: 'x' })");
  assert.equal(g("rirYr('arin')"), 1000);
  g("A.rirJoin('ripe'); A.ipWait('ripe')");
  assert.ok(g('S.rir.ripe.wait > day()'));
  g('S.hour = S.rir.ripe.wait * 24; ipDaily()');
  assert.equal(g("S.ipb.filter(b => b.prov === 'wait').length"), 1);
  assert.equal(g("waitOk('ripe')"), false, 'one per newcomer');
  g("S.ipOffers.lease = [{ id: 2, lessor: 'addrly', rir: 'ripe', size: 256, dirty: true, per: .3 }]; A.ipLease(2); var b = S.ipb.at(-1); b.loc = L.id");
  assert.equal(g('ipRouted(b, L)'), false, 'no ASN yet');
  g("A.asn('arin'); S.hour += 30 * 24");
  assert.equal(g('ipRouted(b, L)'), true);
  assert.ok(g('ipRep()') < 0, 'a blocklisted range in use costs reputation');
  g('A.ipDelist(b.id)');
  assert.ok(g('b.delist > day()'));
});

test('IPv6 counts /64s per location and adds a little reputation', () => {
  const { g } = colo();
  g("A.build(); S.customers.push({ id: 999, name: 'x', cat: 'bud', ram: 1, reg: 'NA', price: 2, sid: S.servers[0].id, loc: L.id, since: 1 })");
  assert.equal(g('v6Share()'), 0);
  g("S.ipAt = L.id; A.v6('house')");
  assert.equal(g('v6Cap(L)'), 256);
  assert.equal(g('v6Share()'), 1);
  g("A.v6('own,ripe')");
  assert.equal(g('L.v6.src'), 'house', 'no /32 without a membership');
  assert.match(g('VIEWS.ips()'), /IPv4 by location/);
});

test('older saves get datacenter IPs for the own servers they already run', () => {
  const { g } = colo();
  g("S.build = { cpu: 'r5x', ram: 64, sto: 'hdd' }; for (let i = 0; i < 5; i++) A.build(); L.racks = 3;");
  g("for (let i = 0; i < 20; i++) S.servers.push({ ...S.servers[0], id: S.nid++ }); delete S.ipb; delete S.ipAddon; delete S.market.ip; ipMigrate()");
  assert.ok(g('ipFree(L) >= 0'));
  assert.equal(g('S.ipAddon.on'), false);
  assert.equal(g('S.market.ip'), 1);
  const game = loadGame();
  assert.deepEqual(game.failed, []);
});
