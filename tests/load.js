// Loads the real game scripts (in index.html order) into an isolated VM context with a fake DOM.
// g('expr') evaluates code inside the game, so tests can call game functions and read the state.
const vm = require('vm'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const scripts = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/<script src="[^"]+"/g).map(s => s.slice(13, -1)); // only scripts: images have src too

function el() {
  return { textContent: '', innerHTML: '', value: '', dataset: {}, scrollTop: 0, children: [], firstChild: null,
    classList: { toggle() {}, add() {}, remove() {} }, append() {}, remove() {}, focus() {}, click() {}, querySelector: () => null, setAttribute() {}, addEventListener() {},
    parentNode: { append() {} }, querySelectorAll: () => [], getBoundingClientRect: () => ({ width: 1000, height: 500 }) };
}

// store: localStorage contents to boot with (it is used live, so tests can read what the game writes)
function loadGame(store = {}) {
  const failed = [], els = {}, listeners = {};
  const ctx = {
    console: { ...console, assert: (ok, msg) => { if (!ok) failed.push(msg); } },
    document: { querySelector: s => els[s] || (els[s] = el()), querySelectorAll: () => [], addEventListener: (t, f) => (listeners[t] ||= []).push(f), createElement: el, body: el() },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; },
      key: i => Object.keys(store)[i] ?? null, get length() { return Object.keys(store).length; } },
    location: { reload() { ctx.reloaded = true; } },
    requestAnimationFrame() {}, setTimeout() {}, setInterval() {}, addEventListener() {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of scripts) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  const g = code => vm.runInContext(code, ctx);
  // fire a DOM event at the game's document listeners, e.g. press({ key: '2' })
  const press = (e, type = 'keydown') => (listeners[type] || []).forEach(f => f({ preventDefault() {}, target: { matches: () => false }, ...e }));
  return { ctx, g, store, failed, press };
}

// a fresh rich company with one location, ready for most tests. Math.random is pinned for a "quiet" day.
function setup(cityId = 'dal', { stage = 1, money = 100000 } = {}) {
  const game = loadGame();
  game.g(`HOSTS.budget = HOSTS.green = HOSTS.hotel = HOSTS.own = 1; HOSTS.max = 99; S = fresh(); S.money = ${money}; S.stage = ${stage}; S.rep = 60; Math.random = () => .99;
    A.sel('${cityId}'); A.open('${cityId}-local'); S.at = S.locs[0].id;
    var pickResell = (gb, g = 'bud') => cheapest(resellAt(loc(S.at)).filter(r => r.ram === gb && grade(r) === g), r => -r.st)[0].id;`);
  return game;
}

module.exports = { loadGame, setup, scripts };
