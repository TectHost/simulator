// Headless balance check: loads the game scripts with DOM stubs and lets a simple bot play.
// Usage: node tools/simulate.js [days=730] [startCity=fra]
// Exits 1 if a self-check fails or server usage counters drift from the customer list.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const days = +process.argv[2] || 730, start = process.argv[3] || 'fra';

const el = () => ({ textContent: '', innerHTML: '', value: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, append() {}, children: [], focus() {}, querySelector: () => null,
  firstChild: null, parentNode: { append() {} }, addEventListener() {}, querySelectorAll: () => [], getBoundingClientRect: () => ({ width: 1000, height: 500 }), setAttribute() {} });
const els = {};
Object.assign(global, {
  document: { querySelector: s => els[s] || (els[s] = el()), querySelectorAll: () => [], addEventListener() {}, createElement: el, body: el() },
  addEventListener() {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 },
  requestAnimationFrame() {}, setTimeout() {},
});
const failed = [];
console.assert = (ok, msg) => { if (!ok) failed.push(msg); };

const scripts = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/src="([^"]+)"/g).map(s => s.slice(5, -1));
const bot = `
// value pick: lowest price per unit of CPU speed at the current location
// Budget, Standard and Premium need separate servers: the bot buys for the grade with the least free RAM
const bestResell = (gb, k) => cheapest(resellAt(loc(S.at)).filter(r => r.ram === gb && grade(r) === k), r => r.mo / r.st)[0]?.id; // best price per CPU score
const freeFor = k => S.servers.filter(s => fits(s, k)).reduce((n, s) => n + s.ram - s.used, 0);
const needy = () => cheapest(GRADES, freeFor)[0];
const BUILD = { pre: { cpu: 'r9x', ram: 192, sto: 'nvme' }, std: { cpu: 'r5x', ram: 128, sto: 'nvme' }, bud: { cpu: 'r5x', ram: 128, sto: 'hdd' } };
A.sel(${JSON.stringify(start)}); A.open(goodBudget(${JSON.stringify(start)})); for (const k of GRADES) A.resell(bestResell(16, k));
A.panel(1);
// what a player comparing buildings picks: a budget colo with the cheapest non-HDD reseller node, decent carriers breaking ties
function goodBudget(cid) {
  const score = ([k, f]) => Math.min(...resellNodesAt({ fac: k, city: cid }).filter(n => n.sto !== 'hdd').map(n => n.perGb)) - (f.carriers.some(c => CARRIERS[c].q >= 0) ? .1 : 0);
  return cheapest(facilitiesIn(cid).filter(([, f]) => f.type === 'budget'), score)[0][0];
}
function botCarrier(l) {
  const ok = FAC[l.fac].carriers.filter(k => !CARRIERS[k].stage && CARRIERS[k].q >= 0 && !CARRIERS[k].scrub && k !== 'subsea');
  const size = ok.filter(k => CARRIERS[k].gbps === (bwUsed(l) > 2 ? 10 : 1));
  return cheapest(size.length ? size : ok.length ? ok : FAC[l.fac].carriers, k => trMo(l, k))[0];
}
for (let i = 0; i < 24 * ${days}; i++) {
  tick();
  if (S.hour % 24) continue;
  const k = needy(), free = freeFor(k);
  for (const l of S.locs) {
    S.at = l.id;
    if (free < 16) {
      S.build = { ...BUILD[k] }; const b = buildSpec();
      if (S.stage >= 2 && S.money > b.cost + 3000) { const u = rackUse(l), c = rackCap(l); if (u.u + b.u > c.u || u.w + b.w > c.w) A.rack(1); A.build(); }
      else if (S.stage >= 1) { const r = cheapest(rentedAt(l).filter(r => grade(r) === k), r => r.mo / r.ram)[0]; if (r && S.money > 200) A.rent(r.id); }
      else if (bestResell(32, k)) A.resell(bestResell(32, k));
    }
    if (bwUsed(l) > bwCap(l) * .7 && S.money > 500) { S.sel = l.city; A.tr(botCarrier(l) + ',1'); }
  }
  A.stage();
  if (S.stage >= 1) { S.domain ||= 'sim.com'; if (!S.web) A.web(); }
  if (S.stage >= 1 && !S.plans.pre.on) ['pre', 'mod', 'bed', 'net'].forEach(k => A.plan(k));
  if (S.locs.length < 2 && S.money > 5000) { A.sel('ash'); A.open(facOfType('ash', 'green')); }
  if (S.staff.support * 500 + 150 < S.customers.length && S.money > 6000) A.hire('support');
  for (const l of S.locs) if (!l.ddos && S.money > 4000) { S.sel = l.city; A.ddos(1); }
  if (!S.backups && S.money > 4000) A.backups(1);
  if (!S.mkt.forum && S.money > 3000) A.mkt('forum');
  for (const m of S.mail) if (m.deal?.status === 'open' && dealCheck(m.deal).ok) A.accept(m.id);
}
for (const t in VIEWS) VIEWS[t](); // every tab must render without throwing
const round = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]));
const used = {}; for (const c of S.customers) used[c.sid] = (used[c.sid] || 0) + c.ram;
if (!S.servers.every(s => (used[s.id] || 0) === s.used)) failed.push('server.used out of sync with customers');
console.log({ day: day(), money: Math.round(S.money), bankrupt: S.over, stage: STAGES[S.stage].name, customers: S.customers.length,
  locations: S.locs.map(l => city(l.city).name), ram: usedAll() + '/' + cap() + ' GB', rep: +S.rep.toFixed(1), coverage: +coverage().toFixed(2),
  lost: S.lost, tooFar: S.far, revenue: Math.round(monthlyRev()), costs: round(costs()),
  contracts: S.contracts.length, dealsOffered: S.mail.filter(m => m.deal).length, news: S.news.map(n => n.title).slice(0, 5),
  lastMonths: S.history.slice(0, 3).map(h => Math.round(h.rev - h.cost)) });
`;
eval(scripts.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n') + bot);
if (failed.length) { console.error('FAILED:', failed); process.exit(1); }
