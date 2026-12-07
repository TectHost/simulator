// Game state, save/load, lookups and the money math every view and the sim share.
const SAVE = 'mchost-save-v6';
let S, speed = 1, tab = 'map', wiping = false;

function fresh() {
  return {
    name: 'Unnamed Hosting', money: 1000, debt: 0, hour: 0, rep: 30, stage: 0,
    domain: null, web: 0, panel: 0, ddos: 0, backups: 0, mkt: {},
    staff: { support: 0, sysadmin: 0, neteng: 0, sales: 0 },
    plans: Object.fromEntries(Object.entries(CATS).map(([k, c]) => [k, { on: !!c.start, price: c.ref }])),
    locs: [], servers: [], customers: [], lost: 0, far: 0,
    sel: 'ash', at: null, build: { cpu: 'r7x', ram: 64, sto: 'nvme' },
    log: [], nid: 1, over: false,
    market: freshMarket(), nextNews: 10, news: [], mail: [], contracts: [], openMail: null,
    ledger: { rev: 0, cost: 0 }, history: [],
  };
}
// wiping: a reset is in progress, so nothing may write the old game back before the reload
const save = () => wiping || localStorage.setItem(SAVE, JSON.stringify(S));
function load() { try { return JSON.parse(localStorage.getItem(SAVE)); } catch { return null; } }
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
const usedAll = () => sum(S.servers, s => s.used);
const fits = (s, cat) => CATS[cat].req(s);

// ---- money ----
const kwhPrice = l => city(l.city).kwh * S.market.power[city(l.city).reg] * FAC[l.fac].pue;
const rentMult = l => city(l.city).rent;
const srvW = s => s.kind === 'own' ? CPUS[s.cpu].w + s.ram * .375 + 40 : 0;
const srvMo = s => s.kind === 'own' ? srvW(s) / 1000 * 720 * kwhPrice(loc(s.loc)) : s.mo;
const rackUse = l => srvAt(l).filter(s => s.kind === 'own').reduce((a, s) => ({ u: a.u + CHASSIS[CPUS[s.cpu].ch].u, w: a.w + srvW(s) }), { u: 0, w: 0 });
const rackCap = l => ({ u: l.racks * 42, w: l.racks * FAC[l.fac].kw * 1000 });
const trMo = (l, k) => CARRIERS[k].mo * city(l.city).tr * S.market.tr;
const trUnits = l => Object.entries({ house: 1, ...l.tr }).filter(([, n]) => n > 0);
// customer traffic plus bandwidth reserved by contracts
const bwUsed = l => sum(custAt(l), c => c.ram) * GBPS_PER_GB + sum(S.contracts.filter(k => k.loc === l.id), k => k.gbps);
const bwCap = (l, down = {}) => sum(trUnits(l), ([k, n]) => down[k] ? 0 : CARRIERS[k].gbps * n);
const quality = l => sum(trUnits(l), ([k, n]) => CARRIERS[k].q * CARRIERS[k].gbps * n) / bwCap(l);
const monthlyRev = () => sum(S.customers, c => c.ram * c.price);

function costs() {
  const c = { 'Rented hardware': 0, Power: 0, 'Space & racks': 0, 'IP transit': 0, Staff: 0, Marketing: 0, Services: 0, Interest: S.debt * LOAN_RATE };
  for (const s of S.servers) c[s.kind === 'own' ? 'Power' : 'Rented hardware'] += srvMo(s);
  for (const l of S.locs) {
    c['Space & racks'] += (FAC[l.fac].fee + l.racks * FAC[l.fac].rack) * rentMult(l);
    c['IP transit'] += sum(Object.entries(l.tr), ([k, n]) => trMo(l, k) * n);
  }
  for (const [k, n] of Object.entries(S.staff)) c.Staff += STAFF[k].mo * n;
  c.Marketing = sum(Object.keys(MKT).filter(k => S.mkt[k]), k => MKT[k].mo);
  c.Services = DDOS[S.ddos].mo + BACKUPS[S.backups].perGb * usedAll() + PANELS[S.panel].perSrv * S.servers.length;
  return c;
}
const monthlyCosts = () => sum(Object.values(costs()), x => x);
