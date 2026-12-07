// Headless balance check: loads the game scripts with DOM stubs and lets a simple bot play.
// Usage: node tools/simulate.js [days=730] [startCity=fra]
// Exits 1 if a self-check fails or server usage counters drift from the customer list.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const days = +process.argv[2] || 730, start = process.argv[3] || 'fra';

const el = () => ({ textContent: '', innerHTML: '', value: '', dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, append() {}, children: [],
  firstChild: null, parentNode: { append() {} }, addEventListener() {}, querySelectorAll: () => [], getBoundingClientRect: () => ({ width: 1000, height: 500 }), setAttribute() {} });
const els = {};
Object.assign(global, {
  document: { querySelector: s => els[s] || (els[s] = el()), querySelectorAll: () => [], addEventListener() {}, createElement: el, body: el() },
  addEventListener() {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  prompt: () => 'SimHost', alert() {}, confirm: () => false, requestAnimationFrame() {}, setTimeout() {},
});
const failed = [];
console.assert = (ok, msg) => { if (!ok) failed.push(msg); };

const scripts = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/src="([^"]+)"/g).map(s => s.slice(5, -1));
const bot = `
// value pick: lowest price per unit of CPU speed at the current location
const bestResell = gb => cheapest(RESELL.filter(r => r.city === loc(S.at).city && r.ram === gb && r.sto !== "hdd"), r => r.mo / r.st)[0]?.id; // best price per CPU score
A.sel(${JSON.stringify(start)}); A.open(facOfType(${JSON.stringify(start)}, 'budget')); A.resell(bestResell(8)); A.resell(bestResell(32));
S.domain = 'sim.com'; A.web(); A.panel(1); S.build = { cpu: 'r9x', ram: 192, sto: 'nvme' };
for (let i = 0; i < 24 * ${days}; i++) {
  tick();
  if (S.hour % 24) continue;
  const free = cap() - usedAll();
  for (const l of S.locs) {
    S.at = l.id;
    if (free < 16) {
      const b = buildSpec();
      if (S.stage >= 2 && S.money > b.cost + 3000) { const u = rackUse(l), c = rackCap(l); if (u.u + b.u > c.u || u.w + b.w > c.w) A.rack(1); A.build(); }
      else if (S.stage >= 1) { if (S.money > 200) A.rent('r9'); }
      else A.resell(bestResell(32));
    }
    if (bwUsed(l) > bwCap(l) * .7 && S.money > 500) { S.sel = l.city; A.tr('mid,1'); }
  }
  A.stage();
  if (S.stage >= 1 && !S.plans.pre.on) ['pre', 'mod', 'bed', 'net'].forEach(k => A.plan(k));
  if (S.locs.length < 2 && S.money > 5000) { A.sel('ash'); A.open(facOfType('ash', 'green')); }
  if (S.staff.support * 500 + 150 < S.customers.length && S.money > 6000) A.hire('support');
  if (!S.ddos && S.money > 4000) A.ddos(1);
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
