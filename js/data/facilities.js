// Datacenters. Every city has its own set: a local budget colo plus the (fictional) operators present in that metro.
// Money values are base prices; the city's space index (rent) is applied on top where they are charged.

// Facility types, the template every facility starts from.
// open: setup/deposit, fee: monthly presence (cross-connects, remote hands), rack: per 42U rack/mo,
// kw: power budget per rack, pue: cooling overhead on every watt (power bill = watts x PUE x city $/kWh)
const FAC_TYPES = {
  budget: { label: 'Budget colo', open: 250, fee: 50, rack: 600, kw: 4, pue: 1.8, risk: .02, sign: 1, carriers: ['cheap', 'mid'] },
  green: { label: 'Green campus', open: 1500, fee: 150, rack: 700, kw: 10, pue: 1.15, risk: .01, sign: .9, carriers: ['mid', 't1'] },
  hotel: { label: 'Carrier hotel', open: 3000, fee: 400, rack: 1500, kw: 8, pue: 1.5, risk: .004, sign: 1.1, carriers: ['cheap', 'mid', 't1', 'ix', 'subsea'] },
  own: { label: 'Own facility', open: 400000, fee: 4000, rack: 0, kw: 20, pue: 1.2, risk: .003, sign: 1.1, stage: 3, carriers: ['cheap', 'mid', 't1', 'ix', 'subsea'] },
};

// Fictional operators, loosely modelled on the kinds of companies that run real facilities.
// price: multiplies open/fee/rack, risk: multiplies outage risk; pue/kw override the type; fmt 'code' names sites like "DA7"
const OPERATORS = {
  equilux: { name: 'Equilux', type: 'hotel', price: 1.3, risk: .5, pue: 1.35, fmt: 'code', pro: 'Densest interconnection in the metro, premium brand', con: 'Most expensive racks in town',
    where: ['ash', 'chi', 'dal', 'lax', 'sea', 'mia', 'mtl', 'sao', 'lon', 'ams', 'fra', 'par', 'mad', 'hel', 'waw', 'ist', 'dxb', 'bom', 'sin', 'hkg', 'sel', 'tyo', 'syd'] },
  realm: { name: 'Digital Realm', type: 'hotel', price: 1.1, risk: .7, kw: 10, fmt: 'code', pro: 'Big wholesale campuses with dense racks', con: 'Long contracts, pricey cross-connects',
    where: ['ash', 'chi', 'dal', 'lax', 'sea', 'lon', 'ams', 'fra', 'par', 'mad', 'sin', 'hkg', 'tyo', 'syd', 'sao'] },
  corespot: { name: 'CoreSpot', type: 'hotel', price: .95, risk: .8, fmt: 'code', pro: 'US carrier hub at fair prices', con: 'Older buildings, PUE 1.6', pue: 1.6,
    where: ['lax', 'chi', 'ash', 'mia'] },
  ironsummit: { name: 'Iron Summit', type: 'hotel', price: 1.05, risk: .6, fmt: 'code', pro: 'Hardened, secure buildings', con: 'Fewer peers than the big hotels',
    where: ['ash', 'chi', 'lon', 'ams', 'fra', 'sin'] },
  internexus: { name: 'InterNexus', type: 'hotel', price: 1.05, risk: .7, fmt: 'code', pro: 'European neutral hub, close to the exchanges', con: 'Crowded, waiting lists for power',
    where: ['ams', 'fra', 'lon', 'par', 'mad', 'waw', 'hel'] },
  telhaus: { name: 'Telhaus', type: 'hotel', price: 1.15, risk: .6, fmt: 'code', pro: 'Historic carrier building, every network is here', con: 'Old cooling (PUE 1.7)', pue: 1.7,
    where: ['lon', 'par', 'tyo', 'jnb'] },
  globeswitch: { name: 'Globe Switch', type: 'hotel', price: 1.1, risk: .7, fmt: 'code', pro: 'Global footprint, strong Asia presence', con: 'Premium pricing',
    where: ['lon', 'ams', 'fra', 'par', 'mad', 'sin', 'hkg', 'syd'] },
  nippon: { name: 'Nippon DataWorks', type: 'hotel', price: 1.2, risk: .5, fmt: 'code', pro: 'Rock-solid engineering, earthquake isolation', con: 'Expensive, formal procurement',
    where: ['tyo', 'hkg', 'sin', 'sel', 'bom', 'jkt', 'lax'] },
  colognix: { name: 'Colognix', type: 'hotel', price: .9, risk: .8, fmt: 'code', pro: 'Neutral and affordable carrier hotels', con: 'Smaller sites, 6 kW racks', kw: 6,
    where: ['mtl', 'dal', 'chi', 'ash'] },
  qtx: { name: 'QTX Data Centers', type: 'green', price: .95, risk: .7, pro: 'Huge efficient campus, room to grow', con: 'Outside the city, fewer carriers',
    where: ['dal', 'chi', 'ash', 'ams'] },
  hydrobay: { name: 'HydroBay DC', type: 'green', price: .85, pue: 1.1, risk: .8, pro: 'Hydro power, free-air cooling (PUE 1.1)', con: 'Remote site, -10% sign-ups',
    where: ['mtl', 'sea'] },
  vernal: { name: 'Vernal Global', type: 'green', price: .85, pue: 1.08, kw: 15, pro: 'Built for dense compute, PUE 1.08, 15 kW racks', con: 'Far from users, only 2 carriers',
    where: ['hel'] },
  greenridge: { name: 'Green Ridge', type: 'green', price: .9, pue: 1.12, risk: .6, pro: 'Former bunker, renewable power', con: 'Out of town',
    where: ['hel', 'mad', 'scl'] },
  data5: { name: 'Data5', type: 'green', price: .95, pue: 1.25, pro: 'Modern campuses near the capital', con: 'Slower to get cross-connects',
    where: ['par', 'mad', 'waw', 'fra'] },
  hertzberg: { name: 'Hertzberg', type: 'budget', price: .8, pue: 1.3, risk: .6, kw: 5, pro: 'Cheap, efficient German-style budget colo', con: 'No remote hands at night, 2 carriers',
    where: ['fra', 'hel', 'ash', 'sea', 'sin'] },
  leasenet: { name: 'LeaseNet', type: 'budget', price: .9, pue: 1.5, risk: .8, pro: 'Budget colo with a decent network', con: 'Basic facilities',
    where: ['ams', 'fra', 'lon', 'dal', 'ash', 'sin', 'syd', 'tyo', 'hkg'] },
  ova: { name: 'OVA Cloud', type: 'budget', price: .75, pue: 1.25, risk: 1.3, kw: 6, pro: 'Very cheap racks, water-cooled', con: 'Packed buildings, fire and outage history',
    where: ['par', 'waw', 'lon', 'fra', 'mtl', 'sin', 'syd', 'bom'] },
  ascendy: { name: 'Ascendy', type: 'hotel', price: 1, risk: .8, fmt: 'code', pro: 'Leading Latin American operator', con: 'Import-heavy, pricey hardware logistics',
    where: ['sao', 'scl', 'bue', 'mex'] },
  kyo: { name: 'KYO Networks', type: 'hotel', price: .9, risk: .9, fmt: 'code', pro: 'Well connected in Mexico', con: 'Earthquake zone',
    where: ['mex'] },
  terraco: { name: 'Terraco', type: 'hotel', price: 1.1, risk: .5, fmt: 'code', pro: 'Africa\'s biggest neutral hub, backup generators', con: 'Expensive by local standards',
    where: ['jnb', 'los', 'cai'] },
  rackcentral: { name: 'Rack Central', type: 'hotel', price: 1.2, risk: .7, fmt: 'code', pro: 'Tier III site with its own power plant', con: 'Diesel power is expensive',
    where: ['los'] },
  africore: { name: 'AfriCore Data', type: 'budget', price: .85, risk: 1.2, pro: 'Cheap local colo', con: 'Grid outages are common',
    where: ['los', 'cai', 'jnb'] },
  kazna: { name: 'Kazna', type: 'hotel', price: 1.1, risk: .6, fmt: 'code', pro: 'Gulf hub with subsea landing', con: 'Cooling in desert heat (PUE 1.6)', pue: 1.6,
    where: ['dxb', 'cai'] },
  yota: { name: 'Yota Data', type: 'green', price: .8, pue: 1.3, pro: 'Huge new campus, cheap power deals', con: 'Monsoon logistics',
    where: ['bom'] },
  pacdigital: { name: 'Pacific Digital Group', type: 'hotel', price: .95, risk: .8, fmt: 'code', pro: 'Growing Asia-Pacific network', con: 'Younger sites, fewer peers',
    where: ['jkt', 'sin', 'sel', 'tyo'] },
  bosphorus: { name: 'Bosphorus DC', type: 'hotel', price: .9, risk: .9, fmt: 'code', pro: 'Where Europe meets Asia', con: 'Earthquake risk',
    where: ['ist'] },
  nexthub: { name: 'NextHub DC', type: 'hotel', price: 1.15, risk: .5, fmt: 'code', pro: 'Top-tier Australian operator', con: 'Australian prices',
    where: ['syd', 'akl'] },
  kiwivault: { name: 'Kiwi DataVault', type: 'green', price: .85, pue: 1.15, pro: 'Hydro-powered and quiet', con: 'Tiny market',
    where: ['akl'] },
};

// two-letter metro codes for site names ("Equilux DA7")
const METRO = { sea: 'SE', lax: 'LA', dal: 'DA', chi: 'CH', ash: 'DC', mtl: 'MT', mia: 'MI', mex: 'MX', sao: 'SP', scl: 'SC', bue: 'BA', lon: 'LD', ams: 'AM',
  fra: 'FR', par: 'PA', mad: 'MD', hel: 'HE', waw: 'WA', ist: 'IS', cai: 'CA', los: 'LG', jnb: 'JN', dxb: 'DX', bom: 'MB', sin: 'SG', jkt: 'JK', hkg: 'HK',
  sel: 'SL', tyo: 'TY', syd: 'SY', akl: 'AK' };
const LOCAL_SUFFIX = ['Colo', 'Rackhouse', 'Netcenter', 'DataPark', 'Server Hall'];

// stable pseudo-random number in [0,1) per string, so each site always gets the same name and prices
const hash01 = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

function makeFacility(cityId, key, op) {
  const T = FAC_TYPES[op.type], c = CITIES.find(x => x.id === cityId), r = hash01(cityId + key);
  const jitter = .9 + r * .25; // same operator costs a bit more or less in each metro
  const site = op.fmt === 'code' ? ` ${METRO[cityId]}${1 + Math.floor(r * 12)}` : op.fmt === 'plain' ? '' : ` ${c.name}`;
  return {
    ...T, key, op: op.name, city: cityId, type: op.type,
    name: op.name + site,
    open: Math.round(T.open * op.price * jitter / 50) * 50,
    fee: Math.round(T.fee * op.price * jitter / 5) * 5,
    rack: Math.round(T.rack * op.price * jitter / 10) * 10,
    kw: op.kw ?? T.kw, pue: op.pue ?? T.pue, risk: T.risk * (op.risk ?? 1),
    pro: op.pro, con: op.con,
  };
}

// FAC: every facility by id, e.g. FAC['dal-equilux']
const FAC = {};
for (const c of CITIES) {
  const local = { name: `${c.name} ${LOCAL_SUFFIX[Math.floor(hash01(c.id) * LOCAL_SUFFIX.length)]}`, type: 'budget', price: 1, fmt: 'plain',
    pro: 'The cheapest racks in town', con: 'Flaky power and cooling (PUE 1.8), 2 carriers, 4 kW racks' };
  const ops = [['local', { ...local }], ...Object.entries(OPERATORS).filter(([, o]) => o.where.includes(c.id))];
  for (const [k, o] of ops) FAC[`${c.id}-${k}`] = makeFacility(c.id, k, o);
  FAC[`${c.id}-own`] = { ...FAC_TYPES.own, key: 'own', op: 'You', city: c.id, type: 'own', name: `Own facility ${METRO[c.id]}1`,
    pro: 'No rack rent, cheapest power, 20 kW racks, all carriers', con: 'Modular facility build: $400k+, $4k/mo upkeep' };
}
// cheapest first: monthly cost of presence + one rack, then move-in
const facilitiesIn = cid => Object.entries(FAC).filter(([, f]) => f.city === cid).sort(([, a], [, b]) => a.fee + a.rack - b.fee - b.rack || a.open - b.open);
const facOfType = (cid, type) => facilitiesIn(cid).find(([, f]) => f.type === type)?.[0];

// gbps per unit, mo: base price per unit (x city transit index), down: daily outage chance, q: network quality (feeds reputation)
const CARRIERS = {
  house: { name: 'Shared uplink (included)', gbps: .25, mo: 0, down: .02, q: -3 },
  cheap: { name: 'Bargain Transit', gbps: 1, mo: 150, down: .03, q: -4 },
  mid: { name: 'Arcline Networks', gbps: 1, mo: 300, down: .01, q: 0 },
  t1: { name: 'Tier-1 Global', gbps: 1, mo: 550, down: .003, q: 4 },
  ix: { name: 'IX Peering port', gbps: 10, mo: 450, down: .008, q: 3 },
  subsea: { name: 'Subsea Express', gbps: 1, mo: 1200, down: .01, q: 2, reach: .1, desc: '+10% reach into other regions per unit (max 2)' },
};
