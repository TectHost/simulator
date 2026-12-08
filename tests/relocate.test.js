// Moving a location to another datacenter in the same city.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

const other = "facilitiesIn('dal').find(([k, F]) => k !== loc(S.at).fac && !(F.stage > S.stage))[0]";

function busy() {
  const game = setup('dal');
  game.g("A.resell(pickResell(4)); S.customers.push({ id: 999, name: 'C', cat: 'bud', ram: 2, reg: 'NA', price: 2, sid: S.servers[0].id, loc: S.at, since: 1 }); S.servers[0].used = 2");
  return game;
}

test('moving with downtime costs the move-in and hits reputation', () => {
  const { g } = busy();
  const f = g(other), money = g('S.money'), open = g(`moveQuote(loc(S.at), '${f}').open`);
  assert.match(g("dtab = 'move', mapView()"), /Move to another datacenter/);
  g(`A.moveDc('${f},down'); dlg.onOk({})`);
  assert.equal(g('loc(S.at).fac'), f);
  assert.equal(g('S.money'), money - open);
  assert.ok(g('S.rep') < 60, 'downtime costs reputation');
  assert.equal(g('S.servers[0].loc'), g('S.at'), 'servers stay with the location');
});

test('moving with no downtime pays one month of both buildings and keeps reputation', () => {
  const { g } = busy();
  const f = g(other), money = g('S.money'), q = g(`moveQuote(loc(S.at), '${f}')`);
  assert.ok(q.live > q.open);
  g(`A.moveDc('${f},live'); dlg.onOk({})`);
  assert.equal(g('loc(S.at).fac'), f);
  assert.equal(g('S.money'), money - q.live);
  assert.equal(g('S.rep'), 60);
  assert.equal(g('custAt(loc(S.at)).length'), 1);
});

test('each extra location costs more to open: 2nd ×1.75, 3rd ×2.5; own facilities and moves are exempt', () => {
  const { g } = setup('dal', { stage: 3, money: 1e7 });
  const open = (cid, type) => { const f = g(`facOfType('${cid}', '${type}')`); const base = g(`FAC['${f}'].open * city('${cid}').rent`), m = g('S.money');
    g(`A.sel('${cid}'); A.open('${f}')`); return (m - g('S.money')) / base; };
  assert.equal(open('ash', 'budget'), 1.75);
  assert.equal(open('ams', 'budget'), 2.5);
  assert.equal(open('fra', 'own'), 1);
  assert.match(g("A.sel('lon'), cityPanel()"), /×4 for location #5/, 'the own facility still counts as a location');
});
