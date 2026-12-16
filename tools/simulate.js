// Headless balance check: loads the game scripts with DOM stubs and lets a simple bot play.
// Usage: node tools/simulate.js [days=730] [startCity=fra] [seed]
// With a seed the run is repeatable: the same seed gives the same game, so a change can be compared with the version before it.
// Exits 1 if a self-check fails or server usage counters drift from the customer list.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const days = +process.argv[2] || 730, start = process.argv[3] || 'fra', seed = process.argv[4];
if (seed !== undefined) { let a = +seed >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; } // mulberry32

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

const scripts = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/<script src="[^"]+"/g).map(s => s.slice(13, -1)); // only scripts: images have src too
const bot = require('./bot')(days, start) + `
for (const t in VIEWS) VIEWS[t](); // every tab must render without throwing
const round = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]));
const used = {}; for (const c of S.customers) used[c.sid] = (used[c.sid] || 0) + c.ram;
if (!S.servers.every(s => (used[s.id] || 0) === s.used)) failed.push('server.used out of sync with customers');
console.log({ day: day(), money: Math.round(S.money - (S.vat || 0)), // VAT held is the tax office's; prepaid months are service owed, not cash, so they stay
   vatPenalty: Math.round(S.vatPen || 0), bankrupt: S.over, stage: STAGES[S.stage].name, customers: S.customers.length,
  locations: S.locs.map(l => city(l.city).name), ram: usedAll() + '/' + cap() + ' GB', rep: +S.rep.toFixed(1), stars: +reviews().stars.toFixed(2), coverage: +coverage().toFixed(2),
  lost: S.lost, tooFar: S.far, revenue: Math.round(monthlyRev()), costs: round(costs()),
  contracts: S.contracts.length, dealsOffered: S.mail.filter(m => m.deal).length, news: S.news.map(n => n.title).slice(0, 5),
  lastMonths: S.history.slice(0, 3).map(h => Math.round(h.rev - h.cost)) });
`;
eval(scripts.map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n;\n') + bot);
if (failed.length) { console.error('FAILED:', failed); process.exit(1); }
