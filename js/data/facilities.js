// Datacenters. Every city has its own set: a local budget colo plus the (fictional) operators present in that metro.
// Money values are base prices; the city's space index (rent) is applied on top where they are charged.

// Facility types, the template every facility starts from.
// open: setup/deposit, fee: monthly presence (cross-connects, remote hands), rack: per 42U rack/mo,
// kw: power budget per rack on the standard feed, max: the most kW a rack can draw here (cooling density, see CIRCUITS), pue: cooling overhead on every watt (power bill = watts x PUE x city $/kWh)
const FAC_TYPES = {
  budget: { label: 'Budget colo', open: 250, fee: 50, rack: 600, kw: 4, max: 9, pue: 1.8, paths: .95, risk: .02, sign: 1, net: .55, carriers: ['cheap', 'core', 'init', 'gtx', 'mid', 'andes', 'vokus', 'fluid', 'he'] },
  green: { label: 'Green campus', open: 1500, fee: 150, rack: 700, kw: 10, max: 35, pue: 1.15, paths: .97, risk: .01, sign: .9, net: .6, carriers: ['core', 'init', 'gtx', 'mid', 'andes', 'vokus', 'fluid', 'tatra', 'ntx', 't1', 'retx', 'zay'] },
  hotel: { label: 'Carrier hotel', open: 3000, fee: 400, rack: 1500, kw: 8, max: 25, pue: 1.5, paths: .99, risk: .004, sign: 1.1, net: .95, carriers: 'all' },
  own: { label: 'Own facility', open: 400000, fee: 4000, rack: 0, kw: 20, max: 45, pue: 1.2, paths: .99, risk: .003, sign: 1.1, stage: 3, carriers: 'all' },
};

// Fictional operators, loosely modelled on the kinds of companies that run real facilities.
// paths: most of the fiber cuts outside the building that separate carriers can route around (how many separate fiber entrances it has)
// price: multiplies open/fee/rack, risk: multiplies outage risk; pue/kw/max override the type; fmt 'code' names sites like "DA7"
const OPERATORS = {
  equilux: { name: 'Equilux', type: 'hotel', price: 1.3, risk: .5, pue: 1.35, fmt: 'code', pro: 'Densest interconnection in the metro, premium brand', con: 'Most expensive racks in town',
    where: ['ash', 'atl', 'nyc', 'chi', 'dal', 'lax', 'sea', 'mia', 'mtl', 'sao', 'lon', 'ams', 'fra', 'par', 'mad', 'hel', 'waw', 'ist', 'dxb', 'bom', 'sin', 'hkg', 'sel', 'tyo', 'syd'] },
  realm: { name: 'Digital Realm', type: 'hotel', price: 1.1, risk: .7, kw: 10, fmt: 'code', pro: 'Big wholesale campuses with dense racks', con: 'Long contracts, pricey cross-connects',
    where: ['ash', 'atl', 'nyc', 'phx', 'chi', 'dal', 'lax', 'sea', 'lon', 'ams', 'fra', 'par', 'mad', 'sin', 'hkg', 'tyo', 'syd', 'sao'] },
  corespot: { name: 'CoreSpot', type: 'hotel', price: .95, risk: .8, fmt: 'code', pro: 'US carrier hub at fair prices', con: 'Older buildings, PUE 1.6', pue: 1.6,
    where: ['lax', 'chi', 'ash', 'nyc', 'mia'] },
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
  colognix: { name: 'Colognix', type: 'hotel', price: .9, risk: .8, fmt: 'code', pro: 'Neutral and affordable carrier hotels', con: 'Smaller sites, 6 kW racks', kw: 6, max: 12,
    where: ['mtl', 'dal', 'kc', 'chi', 'ash'] },
  qtx: { name: 'QTX Data Centers', type: 'green', price: .95, risk: .7, pro: 'Huge efficient campus, room to grow', con: 'Outside the city, fewer carriers',
    where: ['slc', 'lvs', 'phx', 'dal', 'kc', 'atl', 'chi', 'ash', 'ams'] },
  hydrobay: { name: 'HydroBay DC', type: 'green', price: .85, pue: 1.1, risk: .8, pro: 'Hydro power, free-air cooling (PUE 1.1)', con: 'Remote site, -10% sign-ups',
    where: ['mtl', 'sea'] },
  vernal: { name: 'Vernal Global', type: 'green', price: .85, pue: 1.08, kw: 15, max: 45, pro: 'Built for dense compute, PUE 1.08, 15 kW racks', con: 'Far from users, only 2 carriers',
    where: ['hel'] },
  greenridge: { name: 'Green Ridge', type: 'green', price: .9, pue: 1.12, risk: .6, pro: 'Former bunker, renewable power', con: 'Out of town',
    where: ['hel', 'mad', 'scl'] },
  data5: { name: 'Data5', type: 'green', price: .95, pue: 1.25, pro: 'Modern campuses near the capital', con: 'Slower to get cross-connects',
    where: ['par', 'mad', 'waw', 'fra'] },
  hertzberg: { name: 'Hertzberg', type: 'budget', price: .8, pue: 1.3, risk: .6, kw: 5, pro: 'Cheap, efficient German-style budget colo', con: 'No remote hands at night, 2 carriers',
    where: ['fra', 'hel', 'ash', 'sea', 'sin'] },
  leasenet: { name: 'LeaseNet', type: 'budget', price: .9, pue: 1.5, risk: .8, pro: 'Budget colo with a decent network', con: 'Basic facilities',
    where: ['ams', 'fra', 'lon', 'slc', 'lvs', 'phx', 'dal', 'atl', 'nyc', 'ash', 'sin', 'syd', 'tyo', 'hkg'] },
  ova: { name: 'OVA Cloud', type: 'budget', price: .75, pue: 1.25, risk: 1.3, kw: 6, max: 12, pro: 'Very cheap racks, water-cooled', con: 'Packed buildings, fire and outage history',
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
const METRO = { sea: 'SE', lax: 'LA', slc: 'UT', lvs: 'LV', phx: 'PX', dal: 'DA', kc: 'KC', chi: 'CH', atl: 'AT', nyc: 'NY', ash: 'DC', mtl: 'MT', mia: 'MI', mex: 'MX', sao: 'SP', scl: 'SC', bue: 'BA', lon: 'LD', ams: 'AM',
  fra: 'FR', par: 'PA', mad: 'MD', hel: 'HE', waw: 'WA', ist: 'IS', cai: 'CA', los: 'LG', jnb: 'JN', dxb: 'DX', bom: 'MB', sin: 'SG', jkt: 'JK', hkg: 'HK',
  sel: 'SL', tyo: 'TY', syd: 'SY', akl: 'AK' };
const LOCAL_SUFFIX = ['Colo', 'Rackhouse', 'Netcenter', 'DataPark', 'Server Hall'];

// IP transit. Parody names of real carriers, all fictional.
// Prices: TeleGeography Q2 2026 puts 10 GigE at ~$0.07-0.08/Mbps in US/EU hubs (~$700-800 per 10G port), 1G commits cost 3-5x more per Mbps.
// mo is the price at transit index 1; each city multiplies it (Frankfurt x0.6 ... Lagos x6).
// tier: 1 = tier-1 backbone (reaches the whole internet without paying anyone), 2 = regional network that buys some upstream.
// gbps per unit, down: daily outage chance, q: network quality (feeds reputation)
// foot: footprint, how likely the carrier is on site in a given building (see siteCarriers)
// regs: only sold in facilities in these regions (default everywhere); stage: needs that company stage; scrub: Gbps of DDoS it filters per unit
const CARRIERS = {
  house: { name: 'Shared uplink (included)', tier: '-', gbps: .25, mo: 0, down: .02, q: -3 },
  cheap: { name: 'Cojenta Communications', tier: 1, foot: 0.9, gbps: 1, mo: 350, down: .03, q: -4, desc: 'Cheapest tier-1, known for peering spats' },
  core: { name: 'CoreSpine', tier: 2, foot: 0.6, gbps: 1, mo: 380, down: .015, q: -1, regs: ['EU'], desc: 'German tier-2, cheap and close to the exchanges' },
  init: { name: 'Init9', tier: 2, foot: 0.35, gbps: 1, mo: 420, down: .006, q: 2, regs: ['EU'], desc: 'Small Swiss tier-2 with excellent routing' },
  gtx: { name: 'GXT Backbone', tier: 1, foot: 0.55, gbps: 1, mo: 450, down: .015, q: -1, desc: 'Budget tier-1 with a big European footprint' },
  mid: { name: 'Arcline Networks', tier: 2, foot: 0.7, gbps: 1, mo: 450, down: .01, q: 0, desc: 'Solid mid-range tier-2, sold everywhere' },
  andes: { name: 'Andes Transit', tier: 2, foot: 0.7, gbps: 1, mo: 480, down: .015, q: 0, regs: ['SA'], desc: 'Latin American tier-2 with local peering' },
  vokus: { name: 'Vokus Networks', tier: 2, foot: 0.7, gbps: 1, mo: 500, down: .01, q: 1, regs: ['OC'], desc: 'Australian and New Zealand tier-2' },
  fluid: { name: 'Fluid Telecom', tier: 2, foot: 0.7, gbps: 1, mo: 520, down: .02, q: 1, regs: ['AF'], desc: 'Pan-African fiber, keeps traffic on the continent' },
  tatra: { name: 'Tatra Communications', tier: 1, foot: 0.55, gbps: 1, mo: 600, down: .006, q: 2, regs: ['EU', 'AS', 'AF', 'OC'], desc: 'Strong routes into Asia, Africa and the Middle East' },
  ntx: { name: 'NTX Global IP', tier: 1, foot: 0.5, gbps: 1, mo: 650, down: .004, q: 3, regs: ['NA', 'EU', 'AS', 'OC'], desc: 'Japanese tier-1, best paths into Asia-Pacific' },
  t1: { name: 'Lumina Global', tier: 1, foot: 0.85, gbps: 1, mo: 700, down: .003, q: 4, desc: 'Big US tier-1, rock solid' },
  he: { name: 'Cyclone Electric', tier: 2, foot: 0.75, gbps: 10, mo: 1000, down: .02, q: -1, desc: 'Cheap 10G and the most peers anywhere, but busy routes at peak hours' },
  retx: { name: 'RETX Networks', tier: 2, foot: 0.45, gbps: 10, mo: 1100, down: .012, q: 0, regs: ['EU', 'AS'], desc: 'Eurasian tier-2 backbone, good value 10G' },
  ix: { name: 'IX Peering port', tier: 'IX', foot: 0.9, gbps: 10, mo: 800, down: .008, q: 3, desc: 'Settlement-free peering at the local exchange' },
  zay: { name: 'Zayra Fiber', tier: 1, foot: 0.55, gbps: 10, mo: 1400, down: .008, q: 2, regs: ['NA', 'EU'], desc: 'Dense fiber across North America and Europe' },
  arel: { name: 'Arelia Carrier', tier: 1, foot: 0.7, gbps: 10, mo: 2000, down: .002, q: 5, desc: 'The largest tier-1 backbone: premium 10G, fewest outages' },
  pathx: { name: 'Pathway Networks', tier: 2, foot: 0.3, gbps: 10, mo: 2200, down: .01, q: 1, scrub: 40, regs: ['NA', 'EU'], desc: 'Game-focused transit with 40 Gbps of DDoS filtering per port' },
  vox: { name: 'Voxilla', tier: 2, foot: 0.3, gbps: 10, mo: 2400, down: .01, q: 0, scrub: 60, regs: ['EU', 'NA'], desc: 'DDoS-filtered transit: 60 Gbps of scrubbing per port' },
  pni: { name: 'Private interconnect (PNI)', tier: 'PNI', foot: 0.8, gbps: 10, mo: 600, down: .002, q: 6, stage: 3, desc: 'Cross-connect straight into a big ISP: best quality, Datacenter Operator only' },
  subsea: { name: 'Subsea Express', tier: 2, foot: 0.8, gbps: 1, mo: 1500, down: .01, q: 2, reach: .1, desc: '+10% reach into other regions per unit (max 2)' },
};
const ALL_CARRIERS = Object.keys(CARRIERS).filter(k => k !== 'house');
// carriers a facility type offers, narrowed to the ones sold in that city's region
const carriersFor = (list, c) => list.filter(k => !CARRIERS[k].regs || CARRIERS[k].regs.includes(c.reg));

// how well connected each operator's buildings are, on top of the type (default 1)
const OP_NET = { equilux: 1.35, telhaus: 1.3, internexus: 1.15, globeswitch: 1.1, nippon: 1.1, corespot: 1.05, terraco: 1.1, kazna: 1.05,
  ironsummit: .85, colognix: .95, data5: .9, greenridge: .8, qtx: .8, hydrobay: .7, vernal: .55, ova: .9, africore: .8 };

// Carriers on site, per building: big carrier hotels have most networks, budget and remote sites a few.
// Each candidate is there with chance type density x operator x metro size x carrier footprint, from a stable hash,
// so two hotels in the same city carry different networks. Subsea transit only lands in cable-landing cities. At least 2.
function siteCarriers(c, id, T, opKey) {
  const list = carriersFor(T.carriers === 'all' ? ALL_CARRIERS : T.carriers, c).filter(k => k !== 'subsea' || c.bridge);
  if (opKey === 'own') return list; // your building: you bring in any network that serves the city
  const ops = Object.values(OPERATORS).filter(o => o.where.includes(c.id)).length;
  const density = T.net * (OP_NET[opKey] ?? 1) * Math.min(1.15, .75 + ops * .05);
  const on = list.filter(k => hash01(id + ':' + k) < density * CARRIERS[k].foot);
  for (const k of [...list].sort((a, b) => CARRIERS[b].foot - CARRIERS[a].foot)) if (on.length < 2 && !on.includes(k)) on.push(k);
  return on;
}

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
    kw: op.kw ?? T.kw, max: op.max ?? T.max, pue: op.pue ?? T.pue, risk: T.risk * (op.risk ?? 1),
    pro: op.pro, con: op.con, carriers: siteCarriers(c, `${cityId}-${key}`, T, key),
  };
}

// FAC: every facility by id, e.g. FAC['dal-equilux']
const FAC = {};
for (const c of CITIES) {
  const local = { name: `${c.name} ${LOCAL_SUFFIX[Math.floor(hash01(c.id) * LOCAL_SUFFIX.length)]}`, type: 'budget', price: 1, fmt: 'plain',
    pro: 'The cheapest racks in town', con: 'Flaky power and cooling (PUE 1.8), budget carriers only, 4 kW racks' };
  const ops = [['local', { ...local }], ...Object.entries(OPERATORS).filter(([, o]) => o.where.includes(c.id))];
  for (const [k, o] of ops) FAC[`${c.id}-${k}`] = makeFacility(c.id, k, o);
  FAC[`${c.id}-own`] = { ...FAC_TYPES.own, carriers: siteCarriers(c, `${c.id}-own`, FAC_TYPES.own, 'own'), key: 'own', op: 'You', city: c.id, type: 'own', name: `Own facility ${METRO[c.id]}1`,
    pro: 'No rack rent, cheapest power, 20 kW racks, all carriers', con: 'Modular facility build: $400k+, $4k/mo upkeep' };
}
// cheapest first: monthly cost of presence + one rack, then move-in
const facilitiesIn = cid => Object.entries(FAC).filter(([, f]) => f.city === cid).sort(([, a], [, b]) => a.fee + a.rack - b.fee - b.rack || a.open - b.open);
const facOfType = (cid, type) => facilitiesIn(cid).find(([, f]) => f.type === type)?.[0];



// Rack power circuits, one per rack, to draw more than the standard feed. North America: 208 V (415 V for dense racks), loaded to 80% of
// the breaker (NEC continuous-load rule). Elsewhere: 230/400 V IEC circuits, usable up to the breaker rating. kW = V x A (x sqrt 3 on 3-phase) x load
const circuit = (v, a, ph, load) => ({ v, a, ph, kw: Math.round(v * a * (ph === 3 ? Math.sqrt(3) : 1) * load / 100) / 10 });
const CIRCUITS = {
  NA: [[208, 20, 1], [208, 30, 1], [208, 30, 3], [208, 60, 3], [415, 60, 3]].map(([v, a, ph]) => circuit(v, a, ph, .8)),
  intl: [[230, 16, 1], [230, 32, 1], [400, 16, 3], [400, 32, 3], [400, 63, 3]].map(([v, a, ph]) => circuit(v, a, ph, 1)),
};
// rented colo bills each kW above the standard feed at this share of the rack's own $/kW (min $40), on top of metered power
const KW_FEE = .6, KW_FEE_MIN = 40;
// one-time per rack: electrician, breaker, whip and PDU; in your own facility also switchgear, UPS and cooling for every extra kW
const CIRCUIT_INSTALL = 500, OWN_KW = 1000;
