// DDoS attacks, PNI ports and private cables.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

// Frankfurt colo + own facility in Amsterdam, as a Datacenter Operator
const operator = () => {
  const game = setup('fra', { stage: 3, money: 2e6 });
  game.g("A.sel('ams'); A.open('ams-own'); var fra = S.locs[0], ams = S.locs[1]; A.sel('fra')");
  return game;
};

test('cables need Datacenter Operator and an own facility at one end', () => {
  const { g } = setup('fra', { stage: 2, money: 2e6 });
  g("A.sel('ams'); A.open(facOfType('ams', 'hotel')); A.sel('fra')");
  assert.match(g('cableQuote(S.locs[0], S.locs[1]).why'), /Datacenter Operator/);
  g('S.stage = 3');
  assert.match(g('cableQuote(S.locs[0], S.locs[1]).why'), /own facility/);
  g("A.cable(S.locs[1].id + ',wave,1')");
  assert.equal(g('S.cables.length'), 0);
});

test('building a cable charges the quote, adds a monthly cost and shows in the panel', () => {
  const { g } = operator();
  const q = g('cableQuote(fra, ams)'), before = g('S.money'), p = q.options.find(o => o.kind === 'wave' && o.tier === 1);
  assert.equal(q.why, '');
  assert.ok(p.km > 300 && p.km < 600 && !p.sea, 'Frankfurt-Amsterdam is a land route of a few hundred km');
  g("A.cable(ams.id + ',wave,1')");
  assert.equal(g('S.cables.length'), 1);
  assert.equal(g('S.money'), before - p.up);
  assert.equal(g('costs().Cables'), 0, 'nothing to pay until it is live');
  g('S.hour = S.cables[0].ready; cableTick()');
  assert.ok(g('costs().Cables') > 0);
  assert.match(g("dtab = 'cables', cityPanel()"), /Linked to[\s\S]*Amsterdam/);
  assert.match(g('mapView()'), /class="cable"/);
  g("A.cable(ams.id + ',wave,1')");
  assert.equal(g('S.cables.length'), 1, 'no second cable on the same pair');
});

test('a cable lets one end serve the other end\'s region and borrow its spare transit', () => {
  const { g } = setup('dal', { stage: 3, money: 2e6 });
  g("A.sel('ams'); A.open('ams-own'); A.sel('ams'); A.tr('t1,5'); A.sel('dal')");
  const before = g("signChance('EU', S.locs[0])");
  assert.equal(g('cableSpare(S.locs[0])'), 0);
  g("A.cable(S.locs[1].id + ',wave,1'); S.hour = S.cables[0].ready; cableTick()");
  assert.ok(g("signChance('EU', S.locs[0])") > before);
  assert.ok(g('cableSpare(S.locs[0])') > 5, 'Dallas can borrow Amsterdam\'s spare Gbps');
  g('A.close.call(null)'); // Dallas has no servers in this game: closing it drops the cable
  assert.equal(g('S.cables.length'), 0);
});

test('PNI ports unlock at Datacenter Operator', () => {
  const { g } = setup('fra', { stage: 2 });
  g("A.sel('fra'); A.tr('pni,1')");
  assert.equal(g('S.locs[0].tr.pni'), undefined);
  g("S.stage = 3; A.tr('pni,1')");
  assert.equal(g('S.locs[0].tr.pni'), undefined, 'budget colos do not sell PNI');
  g("S.stage = 2; S.locs[0].fac = facOfType('fra', 'hotel'); A.tr('pni,1')");
  assert.equal(g('S.locs[0].tr.pni'), undefined);
  g("S.stage = 3; A.tr('pni,1')");
  assert.equal(g('S.locs[0].tr.pni'), 1);
});

test('DDoS: protection absorbs, spare transit soaks, anything bigger takes the location down', () => {
  const { g } = setup('fra', { stage: 1 });
  g("A.resell(pickResell(32)); Math.random = () => 0; for (let i = 0; i < 8; i++) newCustomer(); Math.random = () => .99; S.locs[0].ddos = 1");
  const rep = g('S.rep');
  g('ddosAttack(S.locs[0], 4)');
  assert.equal(g('S.rep'), rep, 'basic filtering absorbs 4 Gbps');
  g("FAC[S.locs[0].fac].carriers.push('he'); A.sel('fra'); A.tr('he,1'); ddosAttack(S.locs[0], 6)");
  assert.equal(g('S.rep'), rep - 1, '1 Gbps past the filter fits in spare transit');
  g("A.tr('he,-1'); Math.random = () => 0; ddosAttack(S.locs[0], 40)");
  assert.ok(g('S.rep') < rep - 6, 'an overwhelming attack hits reputation hard');
  assert.equal(g('S.customers.length'), 0, 'fed-up customers left');
  assert.equal(g('S.servers[0].used'), 0, 'their RAM was freed');
});

test('DDoS protection is per location: own price, own absorb limit; old global saves migrate', () => {
  const { g } = setup('fra', { stage: 1 });
  g("A.sel('ams'); A.open(facOfType('ams', 'budget')); A.sel('fra'); A.ddos(2)");
  assert.equal(g('S.locs[0].ddos'), 2);
  assert.equal(g('S.locs[1].ddos'), 0);
  assert.equal(g('costs().Services'), g('DDOS[2].mo'));
  g('S.log = []; ddosAttack(S.locs[0], 30)');
  assert.match(g('S.log[0]'), /absorbed/);
  assert.match(g("dtab = 'protect', cityPanel()"), /DDoS protection[\s\S]*Advanced mitigation[\s\S]*Active/);

  const { loadGame } = require('./load');
  const old = g('JSON.stringify(Object.assign(S, { ddos: 1 }, { locs: S.locs.map(l => { const { ddos, ...rest } = l; return rest; }) }))');
  const store = { 'mchost-save-v6:1': old };
  const again = loadGame(store);
  assert.equal(again.g('S.locs.map(l => l.ddos).join()'), '1,1');
  assert.equal(again.g('S.ddos'), undefined);
});

test('DDoS-filtered transit adds to a location\'s filtering; tier-2 carriers show their tier', () => {
  const { g } = setup('fra', { stage: 2 });
  g("S.locs[0].fac = facOfType('fra', 'hotel'); FAC[S.locs[0].fac].carriers.push('vox', 'core'); A.sel('fra'); A.ddos(1)");
  assert.equal(g('ddosCap(S.locs[0])'), 5);
  g("A.tr('vox,1')");
  assert.equal(g('ddosCap(S.locs[0])'), 65);
  g('S.log = []; ddosAttack(S.locs[0], 50)');
  assert.match(g('S.log[0]'), /absorbed/);
  assert.match(g("dtab = 'transit', cityPanel()"), /<td>2<\/td><td>CoreSpine/);
  assert.doesNotMatch(g("FAC[facOfType('dal', 'hotel')].carriers.join()"), /core|andes/, 'regional tier-2s stay in their region');
});
