// Regions and cities (lon/lat) for the pixel map. The land itself is in land.js.
const REGIONS = { NA: ['North America', .28], EU: ['Europe', .30], SA: ['South America', .10], AS: ['Asia', .19], OC: ['Oceania', .06], AF: ['Africa', .07] };
// chance a player accepts a server in another region (latency)
const NEAR = { 'NA-EU': .45, 'NA-SA': .35, 'EU-AF': .4, 'AS-OC': .4, 'EU-AS': .2, 'NA-AS': .15 };
const reach = (a, b) => a === b ? 1 : NEAR[a + '-' + b] ?? NEAR[b + '-' + a] ?? .12;

// imp: hardware import cost, risk: daily disaster chance,
// sign: sign-up multiplier, bridge: better reach into other regions (cable landing points)
const CITIES = [
  { id: 'sea', name: 'Seattle', lon: -122.3, lat: 47.6, reg: 'NA', risk: .004, bridge: { AS: .25 }, pro: 'Cheap hydro power, Pacific cables', con: 'Earthquake zone' },
  { id: 'lax', name: 'Los Angeles', lon: -118.2, lat: 34, reg: 'NA', risk: .006, bridge: { AS: .3, OC: .25 }, lbl: 'left', pro: 'Huge West Coast player base, Pacific gateway', con: 'Pricey power, earthquakes' },
  { id: 'slc', name: 'Salt Lake City', lon: -111.9, lat: 40.8, reg: 'NA', risk: .004, pro: 'Cheap power and land, dry air for free cooling', con: 'Wasatch Fault earthquakes, smaller market' },
  { id: 'lvs', name: 'Las Vegas', lon: -115.1, lat: 36.2, reg: 'NA', risk: .002, sign: .9, lbl: 'up', pro: 'Cheap space, very few natural disasters', con: 'Desert heat, -10% sign-ups' },
  { id: 'phx', name: 'Phoenix', lon: -112.1, lat: 33.4, reg: 'NA', risk: .003, lbl: 'down', pro: 'Big datacenter market, almost no natural disasters', con: 'Desert heat, water limits' },
  { id: 'dal', name: 'Dallas', lon: -96.8, lat: 32.8, reg: 'NA', risk: .006, lbl: 'down', pro: 'Cheap power, central US', con: 'Storms and grid strain' },
  { id: 'kc', name: 'Kansas City', lon: -94.6, lat: 39.1, reg: 'NA', risk: .005, lbl: 'left', pro: 'Cheap power, centre of the US fiber map', con: 'Tornadoes, fewer carriers' },
  { id: 'chi', name: 'Chicago', lon: -87.6, lat: 41.9, reg: 'NA', risk: .003, pro: 'Central hub, good transit', con: 'Cold winters, average prices' },
  { id: 'atl', name: 'Atlanta', lon: -84.4, lat: 33.7, reg: 'NA', risk: .005, lbl: 'left', pro: 'Main hub of the US Southeast, fair prices', con: 'Storms, humid summers' },
  { id: 'nyc', name: 'New York', lon: -74, lat: 40.7, reg: 'NA', risk: .004, sign: 1.1, bridge: { EU: .55 }, pro: 'Huge player base, +10% sign-ups, transatlantic cables', con: 'Expensive power and space' },
  { id: 'ash', name: 'Ashburn', lon: -77.5, lat: 39, reg: 'NA', risk: .002, bridge: { EU: .5 }, pro: 'Biggest DC hub on earth, transatlantic cables', con: 'Crowded, average power price' },
  { id: 'mtl', name: 'Montreal', lon: -73.6, lat: 45.5, reg: 'NA', risk: .003, sign: .9, lbl: 'up', pro: 'Cheap hydro power, free cooling', con: 'Smaller market, -10% sign-ups' },
  { id: 'mia', name: 'Miami', lon: -80.2, lat: 25.8, reg: 'NA', risk: .012, bridge: { SA: .7 }, pro: 'Gateway to Latin America', con: 'Hurricane season' },
  { id: 'mex', name: 'Mexico City', lon: -99.1, lat: 19.4, reg: 'NA', imp: 1.3, risk: .01, bridge: { SA: .5 }, pro: 'Growing Latin player base', con: 'Import duties +30%, earthquakes' },
  { id: 'sao', name: 'Sao Paulo', lon: -46.6, lat: -23.5, reg: 'SA', imp: 1.6, risk: .005, pro: 'The hub for South American players', con: 'Hardware import taxes +60%, pricey transit' },
  { id: 'scl', name: 'Santiago', lon: -70.7, lat: -33.4, reg: 'SA', risk: .009, pro: 'Stable economy, west coast of SA', con: 'Earthquakes' },
  { id: 'bue', name: 'Buenos Aires', lon: -58.4, lat: -34.6, reg: 'SA', imp: 1.8, risk: .005, lbl: 'down', pro: 'Cheap power, passionate gamers', con: 'Import taxes +80%' },
  { id: 'lon', name: 'London', lon: -0.1, lat: 51.5, reg: 'EU', risk: .002, sign: 1.1, bridge: { NA: .5 }, lbl: 'left', pro: 'Huge player base, +10% sign-ups', con: 'Most expensive power in Europe' },
  { id: 'ams', name: 'Amsterdam', lon: 4.9, lat: 52.4, reg: 'EU', risk: .004, lbl: 'up', pro: 'Well connected, mid prices', con: 'Strained power grid' },
  { id: 'fra', lbl: 'down', name: 'Frankfurt', lon: 8.7, lat: 50.1, reg: 'EU', risk: .002, pro: 'Massive exchange, cheapest transit', con: 'Expensive power' },
  { id: 'par', name: 'Paris', lon: 2.35, lat: 48.86, reg: 'EU', risk: .003, lbl: 'down', pro: 'Cheap nuclear power', con: 'Strikes can delay deliveries' },
  { id: 'mad', name: 'Madrid', lon: -3.7, lat: 40.4, reg: 'EU', risk: .004, bridge: { SA: .45, AF: .55 }, pro: 'Bridge to Latin America and Africa', con: 'Hot summers raise cooling costs' },
  { id: 'hel', name: 'Helsinki', lon: 25, lat: 60.2, reg: 'EU', risk: .002, sign: .85, pro: 'Very cheap power, cold air cooling', con: 'Edge of Europe, -15% sign-ups' },
  { id: 'waw', name: 'Warsaw', lon: 21, lat: 52.2, reg: 'EU', risk: .003, pro: 'Gateway to Eastern Europe', con: 'Coal-heavy grid, price swings' },
  { id: 'ist', name: 'Istanbul', lon: 29, lat: 41, reg: 'EU', risk: .01, bridge: { AS: .35 }, pro: 'Bridge between Europe and Asia', con: 'Earthquakes, currency swings' },
  { id: 'cai', name: 'Cairo', lon: 31.2, lat: 30, reg: 'AF', risk: .01, bridge: { EU: .5 }, pro: 'Cheap power, Mediterranean cables', con: 'Unstable grid' },
  { id: 'los', name: 'Lagos', lon: 3.4, lat: 6.5, reg: 'AF', risk: .04, pro: 'Huge young population', con: 'Diesel power, frequent outages' },
  { id: 'jnb', name: 'Johannesburg', lon: 28, lat: -26.2, reg: 'AF', risk: .03, pro: 'Uncontested southern African market', con: 'Load shedding: frequent power cuts' },
  { id: 'dxb', name: 'Dubai', lon: 55.3, lat: 25.2, reg: 'AS', risk: .003, bridge: { EU: .4, AF: .45 }, pro: 'Reaches Middle East, Europe and Africa', con: 'Extreme heat, cooling costs' },
  { id: 'bom', name: 'Mumbai', lon: 72.9, lat: 19, reg: 'AS', risk: .01, pro: 'Fast-growing player base', con: 'Monsoon flooding risk' },
  { id: 'sin', name: 'Singapore', lon: 103.8, lat: 1.35, reg: 'AS', risk: .002, bridge: { OC: .55 }, pro: "Asia's network hub", con: 'Very expensive space and power' },
  { id: 'jkt', name: 'Jakarta', lon: 106.8, lat: -6.2, reg: 'AS', risk: .012, lbl: 'down', pro: 'Massive mobile-first gamer base', con: 'Floods, weaker transit' },
  { id: 'hkg', name: 'Hong Kong', lon: 114.2, lat: 22.3, reg: 'AS', risk: .005, pro: 'Dense, well connected', con: 'Typhoons, tight space' },
  { id: 'sel', name: 'Seoul', lon: 127, lat: 37.6, reg: 'AS', risk: .003, lbl: 'left', pro: 'Fast networks, gaming culture', con: 'Competitive local market' },
  { id: 'tyo', name: 'Tokyo', lon: 139.7, lat: 35.7, reg: 'AS', risk: .006, pro: 'Big, loyal player base', con: 'Earthquakes, pricey power' },
  { id: 'syd', name: 'Sydney', lon: 151.2, lat: -33.9, reg: 'OC', risk: .004, pro: 'The main hub for Oceania', con: 'Isolated, expensive transit' },
  { id: 'akl', name: 'Auckland', lon: 174.8, lat: -36.8, reg: 'OC', risk: .006, sign: .8, pro: 'Cheap hydro power', con: 'Tiny market, very expensive transit' },
];

// Real-world-ish local costs: [industrial power $/kWh, space cost index, IP transit price index]
// Cheap hubs: Dallas, Montreal, Helsinki, Buenos Aires, Cairo. Pricey: London, Tokyo, Singapore, Lagos, Sydney.
// transit index: TeleGeography Q2 2026, US/EU hubs ~$0.08/Mbps; Singapore, Hong Kong, Tokyo ~3x; Seoul ~10x (regulated peering); Mumbai ~12x
const PRICES = {
  sea: [.06, .9, 1], lax: [.18, 1.3, .9], slc: [.08, .6, 1.1], lvs: [.09, .7, 1], phx: [.08, .7, 1], dal: [.07, .7, .9], kc: [.07, .6, 1.1], chi: [.09, .9, .8], atl: [.08, .8, .85], nyc: [.19, 1.7, .7], ash: [.09, 1, .7], mtl: [.05, .8, 1], mia: [.11, 1, 1.1], mex: [.12, .7, 2],
  sao: [.14, 1.2, 2.5], scl: [.15, 1, 3], bue: [.08, .6, 3.5],
  lon: [.30, 1.6, .8], ams: [.22, 1.3, .65], fra: [.25, 1.3, .6], par: [.17, 1.2, .9], mad: [.16, 1, 1.2], hel: [.08, .7, 1.2], waw: [.18, .7, 1.1], ist: [.12, .9, 2],
  cai: [.05, .5, 4], los: [.20, 1.2, 6], jnb: [.10, .8, 4],
  dxb: [.08, 1.2, 3], bom: [.10, .6, 5], sin: [.22, 1.8, 2.2], jkt: [.09, .6, 3], hkg: [.16, 1.8, 2.2], sel: [.11, 1.2, 6], tyo: [.23, 1.6, 2.4],
  syd: [.20, 1.4, 3], akl: [.14, 1.1, 4],
};
for (const c of CITIES) [c.kwh, c.rent, c.tr] = PRICES[c.id];
// one number to compare cities: 1 = average
const costIndex = c => (c.kwh / .15 + c.rent + Math.min(c.tr, 3) / 1.5) / 3;
const costTier = c => { const i = costIndex(c); return i < .85 ? '$' : i < 1.25 ? '$$' : '$$$'; };

// Terrain for the pixel map (js/ui/terrain.js): boxes [lon0, lat0, lon1, lat1] that read as desert; ice from about ICE_LAT, taiga from TAIGA_LAT.
const DESERTS = [[-15, 16, 33, 31], [34, 15, 57, 30], [57, 25, 70, 37], [118, -31, 142, -20], [90, 38, 113, 46], [-116, 28, -104, 36], [-71, -27, -68, -18], [15, -27, 22, -19]];
const ICE_LAT = 70, TAIGA_LAT = 54;
