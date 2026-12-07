// Small shared helpers for formatting and markup.
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);
// every priced list in the UI is shown cheapest first (see DESIGN.md)
const cheapest = (arr, f) => [...arr].sort((a, b) => f(a) - f(b));
const money = n => (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 0 });
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pct = n => (n * 100).toFixed(1) + '%';

const btn = (act, arg, label, ok = true, cls = '') =>
  `<button data-act="${act}" data-arg="${arg}" class="${cls}" ${ok ? '' : 'disabled'}>${label}</button>`;
const bar = (frac, hot = frac > .85) => `<div class="bar ${hot ? 'hot' : ''}"><i style="width:${clamp(frac, 0, 1) * 100}%"></i></div>`;
const procon = (pro, con) => `<div class="good">+ ${pro}</div><div class="bad">- ${con}</div>`;
const tag = (t, cls = '') => `<span class="tag ${cls}">${t}</span>`;
const locked = (what, stage) => `<div class="card locked"><h3>${what}</h3>Unlocks at <b>${STAGES[stage].name}</b>.</div>`;
