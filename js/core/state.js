// Game state, save/load, lookups and the money math every view and the sim share.
const SAVE = 'mchost-save-v6';
const VERSION = '0.12.0'; // the newest released version in CHANGELOG.md (tests/changelog.test.js checks they match)
let S, speed = 1, tab = 'map', wiping = false;

function fresh() {
  return {
    name: 'Unnamed Hosting', money: 1000, debt: 0, hour: 0, rep: 30, stage: 0,
    domain: null, site: freshSite(), panel: 0, backups: 0, mkt: {},
    staff: Object.fromEntries(Object.keys(STAFF).map(k => [k, 0])), noc: { ...NOC_DEFAULT }, abuse: { ...ABUSE_DEFAULT }, planner: { ...PLANNER_DEFAULT }, fm: { ...FM_DEFAULT }, cfo: { ...CFO_DEFAULT },
    plans: Object.fromEntries(Object.entries(CATS).map(([k, c]) => [k, { on: !!c.start, price: c.ref }])),
    locs: [], cables: [], tsales: [], servers: [], stock: [], customers: [], lost: 0, far: 0,
    sel: 'ash', at: null, build: { cpu: 'r7x', ram: 64, sto: 'nvme' }, bought: [],
    log: [], nid: 1, over: false,
    market: freshMarket(), nextNews: 10, news: [], mail: [], contracts: [], openMail: null,
    ledger: { rev: 0, cost: 0 }, history: [], trend: [], adv: {}, stats: {},
    ipb: [], rir: {}, asn: null, ipAddon: { on: false, price: ADDON_REF }, // IP addresses (js/core/ips.js)
  };
}
// ---- profiles: each game saves under SAVE:<id>; PROFILE holds the active id, NAME the last company name used ----
const PROFILE = 'mchost-profile', NAME = 'mchost-name';
let profile = localStorage.getItem(PROFILE) || '1';
const saveKey = id => `${SAVE}:${id}`;
// wiping: a reset or profile switch is in progress, so nothing may write the old game back before the reload
const save = () => wiping || !saveOk() || localStorage.setItem(saveKey(profile), JSON.stringify(S));
function load(id = profile) { try { return JSON.parse(localStorage.getItem(saveKey(id))); } catch { return null; } }
function profiles() {
  const ids = [profile]; // the live game is listed even before its first save
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(SAVE + ':') && k !== saveKey(profile)) ids.push(k.slice(SAVE.length + 1)); }
  return ids.map(id => ({ id, s: id === profile ? S : load(id) })).filter(p => p.s).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
}
// saves from before profiles lived under SAVE itself: they become profile 1
if (localStorage.getItem(SAVE) && !localStorage.getItem(saveKey('1'))) { localStorage.setItem(saveKey('1'), localStorage.getItem(SAVE)); localStorage.removeItem(SAVE); }
// default company name, different every time (never the old fixed "BlockHost")
const suggestName = () => pick(N1.filter(n => n !== 'Block')) + pick(HOST_SUFFIX);
function log(msg) { S.log.unshift(`[Day ${day()}] ${msg}`); S.log.length = Math.min(S.log.length, 120); }

const day = () => Math.floor(S.hour / 24) + 1;
const MONTH = 30; // days; money is settled once per month
const month = () => Math.floor((day() - 1) / MONTH) + 1;
const dayOfMonth = () => (day() - 1) % MONTH + 1;
const city = id => CITIES.find(c => c.id === id);
const loc = id => S.locs.find(l => l.id === id);
const locIn = cid => S.locs.find(l => l.city === cid);
const srvAt = l => S.servers.filter(s => s.loc === l.id);
const custAt = l => S.customers.filter(c => c.loc === l.id);
const cap = () => sum(S.servers, s => s.ram);
const stockAt = l => S.stock.filter(s => s.fromLoc === l.id); // inventory of one location
const usedAll = () => sum(S.servers, s => s.used);
const fits = (s, cat) => CATS[cat].req(aged(s)); // old servers fall behind new parts (js/core/power.js)
const online = s => !s.down && !s.broken && !s.ship; // not under repair, bought broken (js/core/repair.js) or still shipping (js/core/events2.js)
const intake = s => online(s) && !s.closed && !s.ded; // closed: provisioning off, no new clients (existing stay)

// ---- money ----
const spotKwh = l => city(l.city).kwh * S.market.power[city(l.city).reg] * pueNow(l) * infl() * fxOf(city(l.city).reg); // js/core/power.js
const kwhPrice = l => ppaOn(l) ? l.ppa.price : spotKwh(l);
const rentMult = l => city(l.city).rent * infl() * fxOf(city(l.city).reg);
const isOwn = l => FAC[l.fac].type === 'own';
// a bigger circuit needs a bigger B feed, UPS and generator share
const redMo = (l, i = l.red ?? 0) => REDUNDANCY[i].mo * Math.max(1, l.racks) * (isOwn(l) ? OWN_RED : 1) * rackKw(l) / FAC[l.fac].kw;
// rack circuits (CIRCUITS, js/data/facilities.js): l.amp 0 is the standard feed, n is circuits(l)[n - 1]
const circuits = l => CIRCUITS[city(l.city).reg === 'NA' ? 'NA' : 'intl'];
const kwOf = (l, i) => i ? circuits(l)[i - 1].kw : FAC[l.fac].kw;
const rackKw = l => kwOf(l, l.amp ?? 0);
const ampOk = (l, i) => !i || (kwOf(l, i) > FAC[l.fac].kw && kwOf(l, i) <= FAC[l.fac].max);
const kwFee = l => isOwn(l) ? 0 : Math.max(KW_FEE_MIN, FAC[l.fac].rack / FAC[l.fac].kw * KW_FEE) * rentMult(l);
const ampMo = (l, i = l.amp ?? 0) => (kwOf(l, i) - FAC[l.fac].kw) * kwFee(l); // per rack
const ampCost = (l, i, n = l.racks, from = rackKw(l)) => n * (CIRCUIT_INSTALL * rentMult(l) + (isOwn(l) ? OWN_KW * Math.max(0, kwOf(l, i) - from) : 0));
// facility incidents a day (any cause); each cause has a guard that absorbs a share of it (INCIDENTS, js/core/outages.js)
const baseRisk = l => (FAC[l.fac].risk + city(l.city).risk) * modeOf().risk; // js/core/mode.js
const paidCarriers = l => Object.keys(l.tr).filter(k => l.tr[k] > 0).length;
const GUARDS = { red: l => REDUNDANCY[l.red ?? 0].cut * genOk(l), core: l => NETCORE[l.core ?? 0].cut, smoke: l => FIREDET[l.smoke ?? 0].cut,
  staff: () => Math.min(1, SYSADMIN_CATCH * staffEff('sysadmin')), paths: l => Math.min(FAC[l.fac].paths, 1 - (1 - PATHS_CUT) ** Math.max(0, paidCarriers(l) - 1)) };
const guardOf = (l, x) => x.guard ? 1 - (1 - GUARDS[x.guard](l)) * (1 - rpkiCut(x)) : 0; // rpkiCut: js/core/netsec.js
const INC_W = sum(Object.values(INCIDENTS), x => x.w), RED_SHARE = sum(Object.values(INCIDENTS).filter(x => x.guard === 'red'), x => x.w) / INC_W;
// chance a day that the location actually goes offline
const outageRisk = l => baseRisk(l) * (1 - sum(Object.values(INCIDENTS), x => x.w * guardOf(l, x)) / INC_W);
const expandMult = F => F.type === 'own' ? 1 : 1 + EXPAND * S.locs.length;
const openCost = (F, c) => F.open * c.rent * expandMult(F);
const resale = s => s.up * Math.max(RESALE.floor, RESALE.start - RESALE.year * (S.hour - (s.since ?? S.hour)) / 8640); // old saves start ageing at their next load
const srvRev = s => sum(S.customers.filter(c => c.sid === s.id), c => c.ram * c.price); // what its customers pay a month
const srvW = s => s.kind === 'own' ? (CPUS[s.cpu].w + s.ram * .375 + 40) * genWatts(s) : 0;
const srvMo = s => s.kind === 'own' ? srvW(s) / 1000 * 720 * kwhPrice(loc(s.loc)) : s.mo;
const rackUse = l => srvAt(l).filter(s => s.kind === 'own').reduce((a, s) => ({ u: a.u + CHASSIS[CPUS[s.cpu].ch].u, w: a.w + srvW(s) }), { u: 0, w: gpuW(l) });
const rackCap = l => ({ u: l.racks * 42, w: l.racks * rackKw(l) * 1000 });
const trMo = (l, k) => CARRIERS[k].mo * city(l.city).tr * S.market.tr;
const trUnits = l => Object.entries({ house: 1, ...l.tr }).filter(([, n]) => n > 0);
// customer traffic plus bandwidth reserved by contracts
const bwUsed = l => sum(custAt(l), bwOf) + sum(S.contracts.filter(k => k.loc === l.id), k => k.gbps) + tsUse(l);
const bwCap = (l, down = {}) => sum(trUnits(l), ([k, n]) => down[k] ? 0 : CARRIERS[k].gbps * n);
const quality = l => sum(trUnits(l), ([k, n]) => CARRIERS[k].q * CARRIERS[k].gbps * n) / bwCap(l);
// ---- distance (private cables live in js/core/cables.js) ----
function kmBetween(p, q) {
  const r = Math.PI / 180, h = Math.sin((q.lat - p.lat) * r / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin((q.lon - p.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// where the money comes from, by source (keys are shown as labels); tsRev = transit + IP space sold with it
const revenues = () => ({ 'Hosting plans': sum(S.customers, c => c.ram * c.price), 'Transit sales': sum(S.locs, l => sum(tsBuyers(l), tsBill)),
  'Transit IPs': sum(S.locs, l => sum(tsBuyers(l), tsIpBill)), 'Dedicated IPs': sum(S.customers, ipBill) + sum(S.contracts, kIps), 'IP leasing': ipLeaseRev(), 'Backup add-ons': bkRev(), 'Plan add-ons': exRev(), 'Bandwidth overage': overageRev(), 'Dedicated rentals': dedRev(), 'GPU hosting': gpuRev() });
const monthlyRev = () => sum(Object.values(revenues()), x => x);

const revAt = l => sum(custAt(l), c => c.ram * c.price) + tsRev(l) + ipRevAt(l) + bkRevAt(l) + exRevAt(l);
// what one location costs a month: its servers, building, transit, protection, half of each of its cables, and backups and panels for what it hosts
function locCosts(l) {
  const srv = srvAt(l), own = srv.filter(s => s.kind === 'own');
  return { 'Rented hardware': sum(srv, srvMo) - sum(own, srvMo), Power: powerBill(l), 'Space & racks': (FAC[l.fac].fee + l.racks * FAC[l.fac].rack) * rentMult(l) + l.racks * ampMo(l) + hwFixedMo(l),
    'IP transit': sum(Object.entries(l.tr), ([k, n]) => trMo(l, k) * n), 'IP addresses': ipMoAt(l), Cables: sum(cablesAt(l), cableMo) / 2,
    'Carrier ops': tsCostMo(l), 'Cross-connects': FAC[l.fac].type === 'hotel' ? CROSSCONNECT * paidCarriers(l) : 0, Services: bkCostAt(l) + exCostAt(l) + DDOS[l.ddos].mo + redMo(l) + NETCORE[l.core ?? 0].mo + FIREDET[l.smoke ?? 0].mo + BACKUPS[S.backups].perGb * bkTier() * sum(srv, s => s.used) + PANELS[S.panel].perSrv * srv.length };
}
// costs not tied to a location
// salaries rise WAGE_RISE every 360-day year (js/data/business.js), the listed STAFF price is the first year's
const wage = k => STAFF[k].mo * (1 + WAGE_RISE) ** Math.floor((day() - 1) / 360) * (S.locs.length ? WAGE_REG[city(S.locs[0].city).reg] : 1);
const companyCosts = () => ({ Staff: payroll(), Marketing: sum(Object.keys(MKT).filter(k => S.mkt[k]), k => MKT[k].mo), Website: webMo(), 'IP registries': rirMo(), Interest: S.debt * LOAN_RATE * loanMult() * modeOf().loan +lineInterest(), 'Payment fees': monthlyRev() * FEES.card[S.stage], 'Payroll taxes': payroll() * FEES.payroll,
  Insurance: S.insured ? monthlyIns() : 0, 'Bank fees': BANK_FEE, 'Equipment loans': eqLoanPay(), Chargebacks: chargebacks(), 'Tax compliance': complianceCost(), 'Support tier': supCost(), 'Cyber cover': cyberCost(), ...riskCosts(), 'Owner draw': ownerDraw(), ...trafficCosts(), ...crewCosts(), Monitoring: monCost(), 'GPU power': gpuCost() });
function costs() {
  const c = { 'Rented hardware': 0, Power: 0, 'Space & racks': 0, 'IP transit': 0, 'IP addresses': 0, 'Carrier ops': 0, 'Cross-connects': 0, Cables: 0, Staff: 0, Marketing: 0, Website: 0, 'IP registries': 0, Services: 0, Interest: 0, 'Payment fees': 0, 'Payroll taxes': 0, Insurance: 0 };
  for (const l of S.locs) for (const [k, v] of Object.entries(locCosts(l))) c[k] += v;
  return Object.assign(c, companyCosts());
}
const monthlyIns = () => INSURANCE.rate * sum(S.servers.filter(s => s.kind === 'own'), s => s.up); // what the premium would be now
const ovs = () => S.oversell ?? 1; // RAM oversell factor
const freeRam = s => Math.floor(s.ram * ovs() + 1e-9) - s.used; // whole GB you can still sell on a server (used is an exact integer counter)
const overload = () => usedAll() > cap() ? sum(S.servers, s => Math.max(0, s.used - s.ram)) / cap() : 0; // share of all RAM sold beyond what exists
const supportCap = () => crewAgents() * TICKETS.perAgent + TICKETS.own; // customers your team can look after
const tickets = () => { const m = +sum(S.customers, tixOf).toFixed(6), n = S.customers.length; return { month: m, answered: n ? m * Math.min(1, supportCap() / n) : 0 }; }; // per month
const regMult = r => S.reg?.[r] ?? 1; // regional price factor (js/ui/regions.js)
const priceFor = (cat, r) => regMult(r) === 1 ? S.plans[cat].price : +(S.plans[cat].price * regMult(r)).toFixed(2); // what a customer from region r pays for this plan
const costShare = () => monthlyRev() ? monthlyCosts() / monthlyRev() : 0; // how much of each dollar of sales goes to costs
const breakEven = k => costShare() * marketPrice(k); // a plan's break-even price: its market price times the cost share (cheap plans are cheap to run too)
const monthlyCosts = () => sum(Object.values(costs()), x => x);

// saves from before a plan category existed: add it, switched off, at its reference price
function catMigrate() { if (S.mkt.youtube) { (S.acq ??= {}).affiliate = true; delete S.mkt.youtube; } for (const k in CATS) { S.plans[k] ??= { on: !!CATS[k].start, price: CATS[k].ref }; S.market.cat[k] ??= { p: 1, d: 1 }; } }
