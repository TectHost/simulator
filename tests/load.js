// Loads the real game scripts (in index.html order) into an isolated VM context with a fake DOM.
// g('expr') evaluates code inside the game, so tests can call game functions and read the state.
const vm = require('vm'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const scripts = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/src="([^"]+)"/g).map(s => s.slice(5, -1));

function el() {
  return { textContent: '', innerHTML: '', value: '', dataset: {}, scrollTop: 0, children: [], firstChild: null,
    classList: { toggle() {}, add() {}, remove() {} }, append() {}, remove() {}, setAttribute() {}, addEventListener() {},
    parentNode: { append() {} }, querySelectorAll: () => [], getBoundingClientRect: () => ({ width: 1000, height: 500 }) };
}

function loadGame() {
  const store = {}, failed = [], els = {};
  const ctx = {
    console: { ...console, assert: (ok, msg) => { if (!ok) failed.push(msg); } },
    document: { querySelector: s => els[s] || (els[s] = el()), querySelectorAll: () => [], addEventListener() {}, createElement: el, body: el() },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    location: { reload() { ctx.reloaded = true; } },
    prompt: () => 'TestHost', alert() {}, confirm: () => true,
    requestAnimationFrame() {}, setTimeout() {}, setInterval() {}, addEventListener() {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of scripts) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  const g = code => vm.runInContext(code, ctx);
  return { ctx, g, store, failed };
}

// a fresh rich company with one location, ready for most tests. Math.random is pinned for a "quiet" day.
function setup(cityId = 'dal', { stage = 1, money = 100000 } = {}) {
  const game = loadGame();
  game.g(`S = fresh(); S.money = ${money}; S.stage = ${stage}; S.rep = 60; Math.random = () => .99;
    A.sel('${cityId}'); A.open('${cityId}-local'); S.at = S.locs[0].id;
    var pickResell = (gb, slow) => cheapest(RESELL.filter(r => r.city === loc(S.at).city && r.ram === gb), r => slow ? r.st : -r.st)[0].id;`);
  return game;
}

module.exports = { loadGame, setup, scripts };
