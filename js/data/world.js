// Regions, cities and rough continent outlines (lon/lat) for the pixel map.
const REGIONS = { NA: ['North America', .28], EU: ['Europe', .30], SA: ['South America', .10], AS: ['Asia', .19], OC: ['Oceania', .06], AF: ['Africa', .07] };
// chance a player accepts a server in another region (latency)
const NEAR = { 'NA-EU': .45, 'NA-SA': .35, 'EU-AF': .4, 'AS-OC': .4, 'EU-AS': .2, 'NA-AS': .15 };
const reach = (a, b) => a === b ? 1 : NEAR[a + '-' + b] ?? NEAR[b + '-' + a] ?? .12;

// imp: hardware import cost, risk: daily disaster chance,
// sign: sign-up multiplier, bridge: better reach into other regions (cable landing points)
const CITIES = [
  { id: 'sea', name: 'Seattle', lon: -122.3, lat: 47.6, reg: 'NA', risk: .004, bridge: { AS: .25 }, pro: 'Cheap hydro power, Pacific cables', con: 'Earthquake zone' },
  { id: 'lax', name: 'Los Angeles', lon: -118.2, lat: 34, reg: 'NA', risk: .006, bridge: { AS: .3, OC: .25 }, lbl: 'left', pro: 'Huge West Coast player base, Pacific gateway', con: 'Pricey power, earthquakes' },
  { id: 'dal', name: 'Dallas', lon: -96.8, lat: 32.8, reg: 'NA', risk: .006, lbl: 'down', pro: 'Cheap power, central US', con: 'Storms and grid strain' },
  { id: 'chi', name: 'Chicago', lon: -87.6, lat: 41.9, reg: 'NA', risk: .003, pro: 'Central hub, good transit', con: 'Cold winters, average prices' },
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
  sea: [.06, .9, 1], lax: [.18, 1.3, .9], dal: [.07, .7, .9], chi: [.09, .9, .8], ash: [.09, 1, .7], mtl: [.05, .8, 1], mia: [.11, 1, 1.1], mex: [.12, .7, 2],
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

const LAND = [
  [[-168, 65], [-160, 71], [-140, 70], [-125, 70], [-95, 72], [-80, 73], [-65, 62], [-60, 52], [-53, 47], [-67, 44], [-70, 41], [-76, 35], [-81, 31], [-80, 25], [-83, 29], [-90, 30], [-97, 27], [-97, 22], [-92, 18], [-87, 21], [-88, 16], [-83, 10], [-78, 8], [-85, 11], [-92, 14], [-105, 20], [-110, 24], [-117, 32], [-124, 40], [-124, 48], [-130, 54], [-140, 59], [-152, 58], [-165, 54], [-162, 60]],
  [[-55, 60], [-43, 60], [-20, 70], [-18, 80], [-40, 83], [-65, 80], [-72, 77], [-55, 68]],
  [[-24, 64], [-22, 66.5], [-14, 66.5], [-13.5, 65], [-18, 63.4]],
  [[-85, 22], [-80, 23.2], [-74, 20], [-77.5, 19.8]],
  [[-78, 8], [-72, 12], [-62, 11], [-52, 5], [-35, -5], [-38, -13], [-40, -22], [-48, -28], [-58, -38], [-65, -42], [-68, -55], [-74, -52], [-73, -40], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 0], [-77, 8]],
  [[-9, 37], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 54], [8, 57], [5, 58], [5, 62], [14, 68], [25, 71], [40, 68], [45, 68], [60, 70], [70, 73], [80, 73], [100, 78], [115, 74], [130, 72], [150, 71], [170, 70], [180, 68], [180, 64], [160, 60], [157, 51], [143, 59], [135, 55], [140, 48], [132, 43], [128, 39], [126, 35], [121, 31], [121, 28], [117, 24], [110, 21], [106, 17], [109, 12], [105, 9], [100, 13], [100, 6], [104, 1], [98, 8], [98, 16], [94, 17], [91, 22], [87, 21], [80, 15], [78, 8], [73, 17], [73, 21], [67, 25], [57, 25], [57, 23], [59, 22], [52, 16], [44, 12], [42, 16], [35, 28], [34, 31], [36, 36], [30, 36], [27, 38], [26, 41], [23, 38], [22, 40], [19, 42], [13, 45], [12, 44], [16, 40], [18, 40], [15, 38], [10, 44], [3, 43], [-1, 37], [-6, 36]],
  [[-5, 50], [1, 51], [2, 53], [-2, 56], [-3, 59], [-6, 58], [-5, 55], [-3, 54], [-5, 52]],
  [[-10, 52], [-6, 52], [-6, 55], [-10, 54]],
  [[-17, 21], [-16, 28], [-10, 30], [-6, 36], [10, 37], [11, 33], [20, 31], [32, 31], [33, 27], [38, 18], [43, 12], [51, 12], [49, 6], [40, -3], [40, -15], [35, -24], [32, -29], [27, -34], [20, -35], [18, -31], [12, -17], [13, -6], [9, -1], [9, 4], [3, 6], [-8, 4], [-13, 8], [-17, 14]],
  [[44, -12], [50, -15], [47, -25], [43, -22]],
  [[80, 6], [82, 8], [81, 10], [79.7, 9]],
  [[126, 34.5], [129.5, 35], [129.5, 38.5], [128, 38.6], [126, 37.5]],
  [[130, 31], [131.5, 33.5], [135, 33.5], [139, 34.7], [141, 36], [141.5, 38.5], [142, 41], [140, 41.5], [139.5, 38], [137, 37], [135.5, 35.7], [132, 35.5], [130, 33.5]],
  [[140, 41.6], [141.5, 42.5], [145.5, 43.3], [145, 44.3], [142, 45.4], [141.5, 43.5]],
  [[120, 18.5], [122.5, 18.5], [124, 13], [126, 9], [126, 6.5], [122, 7], [121.5, 13.5], [120, 14.5]],
  [[114, -22], [122, -18], [130, -12], [137, -12], [137, -16], [142, -11], [146, -19], [153, -26], [150, -37], [141, -38], [132, -32], [124, -34], [115, -34]],
  [[95, 5], [106, -6], [104, -6], [96, 2]], [[109, 1], [117, 7], [119, 1], [116, -4], [110, -3]], [[105, -6], [115, -8], [106, -7]],
  [[131, -1], [141, -2], [150, -10], [142, -9], [137, -5]],
  [[172, -34], [178, -38], [174, -41], [167, -46], [172, -41]],
  [[144.5, -40.7], [148.3, -40.8], [148, -43.6], [145.5, -43.5]], // Tasmania
  [[-74.5, 19.8], [-68.4, 19.5], [-68.6, 18.2], [-74.4, 18]], // Hispaniola
  [[120, 22], [121.2, 25.3], [122, 25], [121, 22]], // Taiwan
  [[119, -5.5], [120.5, 1], [125, 1.5], [123, -1], [121, -5]], // Sulawesi
  [[141.8, 46], [143.5, 54], [142.5, 54.3], [141.6, 48]], // Sakhalin
  [[-59.5, 47.5], [-53, 46.6], [-52.6, 49.5], [-55.5, 51.6], [-57.5, 50.5]], // Newfoundland
  [[109, 18.3], [111, 20.1], [110.5, 18.2]], // Hainan
  [[8.2, 39], [9.8, 41], [9.3, 39]], [[12.4, 38], [15.6, 38.2], [15.1, 36.7]], // Sardinia, Sicily
];
// Terrain for the pixel map: boxes [lon0, lat0, lon1, lat1] that read as desert; everything above ICE_LAT is ice.
const DESERTS = [[-15, 16, 33, 31], [34, 15, 57, 30], [57, 25, 70, 37], [118, -31, 142, -20], [90, 38, 113, 46], [-116, 28, -104, 36], [-71, -27, -68, -18], [15, -27, 22, -19]];
const ICE_LAT = 66, TAIGA_LAT = 54;
