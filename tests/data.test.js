// Data tables are consistent: every reference points at something that exists.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./load');
const { g } = loadGame();

test('every city has prices, a metro code and its own datacenters', () => {
  for (const c of g('CITIES')) {
    assert.ok(c.kwh > 0 && c.rent > 0 && c.tr > 0, `${c.id} prices`);
    assert.ok(g('METRO')[c.id], `${c.id} metro code`);
    const facs = g(`facilitiesIn('${c.id}')`).filter(([, f]) => f.type !== 'own');
    assert.ok(facs.length >= 2, `${c.id} has at least 2 datacenters`);
    const names = facs.map(([, f]) => f.name);
    assert.equal(new Set(names).size, names.length, `${c.id} facility names are unique`);
    assert.ok(g(`facOfType('${c.id}', 'budget')`), `${c.id} has a budget option`);
  }
});

test('datacenters differ between cities', () => {
  const sig = cid => g(`facilitiesIn('${cid}')`).map(([, f]) => `${f.name}:${f.rack}`).join('|');
  assert.notEqual(sig('dal'), sig('fra'));
  assert.notEqual(g("FAC['dal-equilux'].rack"), g("FAC['fra-equilux'].rack"), 'same operator, different local price');
  assert.ok(!g("FAC['akl-equilux']"), 'operators only exist where they operate');
});

test('operators, carriers and facilities reference valid things', () => {
  const cities = new Set(g('CITIES.map(c => c.id)'));
  for (const [k, o] of Object.entries(g('OPERATORS'))) {
    assert.ok(g('FAC_TYPES')[o.type], `${k} type`);
    for (const c of o.where) assert.ok(cities.has(c), `${k} city ${c}`);
  }
  for (const f of Object.values(g('FAC'))) for (const k of f.carriers) assert.ok(g('CARRIERS')[k], `${f.name} carrier ${k}`);
  // regional carriers only where they operate, and every facility offers at least 2
  for (const f of Object.values(g('FAC'))) {
    assert.ok(f.carriers.length >= 2, f.name);
    assert.ok(!f.carriers.includes('subsea') || g('city')(f.city).bridge, `subsea only in landing cities: ${f.name}`);
    for (const k of f.carriers) { const regs = g('CARRIERS')[k].regs; assert.ok(!regs || regs.includes(g('city')(f.city).reg), `${k} in ${f.name}`); }
  }
});

test('all hardware has full, real-looking specs', () => {
  const servers = [...g('RESELL'), ...g('RENTED')];
  for (const s of servers) for (const k of ['cpuName', 'cores', 'ramType', 'disks']) assert.ok(s[k], `${s.id} ${k}`);
  for (const [k, c] of Object.entries(g('CPUS'))) assert.ok(c.cores && c.ramType && g('CHASSIS')[c.ch], `CPU ${k}`);
  for (const s of servers) assert.ok(g('STORAGE')[s.sto], `${s.id} storage`);
});

test('market events and client types only use known categories and regions', () => {
  const cats = g('CATS'), regs = g('REGIONS');
  for (const e of g('EVENTS')) {
    for (const k of Object.keys({ ...e.price, ...e.demand })) assert.ok(cats[k], `${e.title}: ${k}`);
    for (const r of Object.keys(e.power || {})) assert.ok(regs[r], `${e.title}: ${r}`);
  }
  for (const k of g('CLIENT_KINDS')) for (const c of k.cats) assert.ok(cats[c], `${k.kind}: ${c}`);
});

test('datacenters are listed cheapest first', () => {
  for (const c of g('CITIES')) {
    const m = g(`facilitiesIn('${c.id}').map(([, f]) => f.fee + f.rack)`);
    assert.equal(String(m), String([...m].sort((a, b) => a - b)), c.id);
  }
});

test('every city sells reseller space for Budget and Standard plans', () => {
  for (const c of g('CITIES')) {
    const offers = g(`RESELL.filter(r => r.city === '${c.id}')`);
    assert.ok(offers.some(r => g('CATS').std.req(r)), c.id);
  }
});

test('cost tiers order cities sensibly', () => {
  assert.equal(g("costTier(city('dal'))"), '$');
  assert.equal(g("costTier(city('lon'))"), '$$$');
  assert.ok(g("costIndex(city('mtl')) < costIndex(city('syd'))"));
});

test('each datacenter has its own carriers: hotels in one city differ, big hotels beat budget colos', () => {
  const { g } = loadGame();
  const fra = g("facilitiesIn('fra').map(([, f]) => f)");
  const hotels = fra.filter(f => f.type === 'hotel').map(f => f.carriers.join());
  assert.ok(new Set(hotels).size > 1, 'not every Frankfurt hotel sells the same transit');
  const avg = t => { const l = Object.values(g('FAC')).filter(f => f.type === t); return l.reduce((a, f) => a + f.carriers.length, 0) / l.length; };
  assert.ok(avg('hotel') > avg('green') && avg('hotel') > avg('budget') * 2);
  g("A.sel('fra'); A.open(facilitiesIn('fra')[0][0])");
  const missing = g('ALL_CARRIERS.find(k => !FAC[S.locs[0].fac].carriers.includes(k) && !CARRIERS[k].stage)');
  g(`A.tr('${missing},1')`);
  assert.equal(g(`S.locs[0].tr['${missing}']`), undefined, 'cannot buy a carrier that is not in the building');
});

test('reseller and rented offers differ per datacenter, not just per city', () => {
  const { g } = loadGame();
  const offers = fid => g(`(() => { const l = { fac: '${fid}', city: FAC['${fid}'].city };
    return resellNodesAt(l).map(n => n.id + n.perGb.toFixed(3)).join() + '|' + rentedAt(l).map(r => r.id + r.mo.toFixed(2)).join(); })()`);
  const fra = g("facilitiesIn('fra').map(([k]) => k)").map(offers);
  assert.equal(new Set(fra).size, fra.length, 'every Frankfurt building has its own offers or prices');
  for (const [k] of g("Object.entries(FAC)")) {
    const l = `({ fac: '${k}', city: FAC['${k}'].city })`;
    assert.ok(g(`rentedAt(${l}).length`) >= 3 && g(`resellNodesAt(${l}).length`) >= 1, k);
  }
  g("A.sel('fra'); A.open(facilitiesIn('fra')[0][0]); S.at = S.locs[0].id; S.stage = 1; S.money = 1e5");
  const missing = g('RENTED.find(r => !rentedAt(S.locs[0]).some(x => x.id === r.id))?.id');
  if (missing) { g(`A.rent('${missing}')`); assert.equal(g('S.servers.length'), 0, 'cannot rent a model this building does not offer'); }
});
