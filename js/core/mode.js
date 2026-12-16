// Difficulty modes, start scenarios, seeded runs and the endless-mode score. Data: js/data/hz2.js, cards: js/ui/hz2.js.
// State (optional in old saves): S.mode 'easy'|'normal'|'hard', S.scn, S.scnDone, S.seed (text), S.seedN, S.rng (generator state), S.rid (run id), S.hold.
const modeOf = () => MODES[S?.mode] ?? MODES.normal;
// hard mode saves only at payday (monthEnd sets S.hold); the opening day and a finished game always save
function saveOk() {
  if (S.mode !== 'hard' || S.hour < 24 || S.over) return true;
  const h = S.hold; S.hold = false; return !!h;
}

// ---- seeded runs: Math.random becomes a generator whose state is kept in the save, so a loaded game carries on the same sequence ----
// shortcut: the cosmetic audio/fx code shares Math.random, so a seed repeats the market and events only when you play the same way
function seedRng(n, state) {
  let a = (state ?? n) >>> 0;
  Math.random = () => { a = a + 0x6D2B79F5 | 0; if (S) S.rng = a; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const seedHash = t => { let h = 2166136261; for (const ch of String(t)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const rngResume = () => { if (S.seedN != null) seedRng(S.seedN, S.rng); }; // boot, after loading a save

// ---- new game options: chosen in the New game dialog, kept in localStorage until the company is founded ----
const newFields = () => [
  { name: 'mode', label: 'Difficulty', value: 'normal', options: Object.entries(MODES).map(([k, m]) => [k, `${m.name}: ${m.text}`]) },
  { name: 'scn', label: 'Start scenario', value: 'garage', options: Object.entries(SCENARIOS).map(([k, s]) => [k, `${s.name}: ${s.text}`]) },
  { name: 'seed', label: 'Seed (optional, same seed = same market and events)', value: '' },
];
const stashNew = v => localStorage.setItem(NEWKEY, JSON.stringify({ mode: v.mode, scn: v.scn, seed: v.seed ?? '' }));
function newGameSetup() { // found() in main.js: S is a plain fresh() game, rebuilt here with the chosen options
  let o = null;
  try { o = JSON.parse(localStorage.getItem(NEWKEY)); } catch { /* no options */ }
  localStorage.removeItem(NEWKEY);
  if (!o) return;
  const seed = String(o.seed ?? '').trim().slice(0, 20);
  if (seed) seedRng(seedHash(seed));
  S = fresh();
  const sc = SCENARIOS[o.scn] ?? SCENARIOS.garage, m = MODES[o.mode] ? o.mode : 'normal';
  Object.assign(S, { mode: m, scn: SCENARIOS[o.scn] ? o.scn : 'garage', money: Math.max(sc.money, MODES[m].money), debt: sc.debt ?? 0, rep: sc.rep ?? S.rep, rid: Date.now() });
  if (seed) Object.assign(S, { seed, seedN: seedHash(seed) });
}

// the ex-employee's client moves in on the first server that can take it
function scnDaily() {
  if (S.scn !== 'exemp' || S.scnDone || !S.locs.length) return;
  const ipf = ipFreeBy(), cats = Object.keys(CATS).filter(k => S.plans[k].on);
  for (const s of S.servers) for (const cat of cats) {
    const ram = Math.max(0, ...CATS[cat].sizes.filter(r => r <= freeRam(s)));
    if (!ram || !intake(s) || !fits(s, cat) || !ipRoom(s, cat, ipf)) continue;
    const l = loc(s.loc), reg = city(l.city).reg, name = `${pick(N1)}${pick(N2)} ${pick(N3)}`;
    s.used += ram;
    S.customers.push({ id: S.nid++, name, cat, ram, reg, price: +(priceFor(cat, reg) * 1.2).toFixed(2), sid: s.id, loc: l.id, since: day() - 200, ...ipTake(s, cat, ipf) });
    S.scnDone = true;
    return void log(`<span class="good">${name}, your old employer's client, followed you:</span> ${ram} GB ${CATS[cat].name} in ${city(l.city).name}, paying 20% over your plan price.`);
  }
}

// ---- score and leaderboard ----
function score() {
  const h = S.history.slice(0, 12), up = S.locs.length ? sum(S.locs, uptime) / S.locs.length : 0;
  return Math.max(0, Math.round((sum(h, m => m.rev - m.cost) / SCORE.profit + S.customers.length * SCORE.cust + clamp((up - .95) / .05, 0, 1) * SCORE.up) * modeOf().score));
}
function board() { try { return JSON.parse(localStorage.getItem(BOARD)) ?? []; } catch { return []; } }
function boardPost(end) { // the best score of this run is kept; the board lists the ten best runs on this browser
  if (S.sandbox) return; // sandbox runs are never ranked
  const id = S.rid ??= Date.now(), old = board().find(e => e.id === id), b = board().filter(e => e.id !== id);
  b.push({ id, name: S.name, mode: S.mode ?? 'normal', scn: S.scn ?? 'garage', seed: S.seed ?? '', day: day(), score: Math.max(score(), old?.score ?? 0), end });
  b.sort((x, y) => y.score - x.score).length = Math.min(b.length, 10);
  localStorage.setItem(BOARD, JSON.stringify(b));
}
function modeMonth() { // monthEnd() in sim.js
  S.hold = true;
  if (S.money < BANKRUPT) boardPost('bankrupt'); else if (month() % 12 === 0)boardPost('year');
}
