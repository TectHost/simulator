// Translation coverage: plays the game headless (the balance bot from tools/bot.js) in a language and collects every
// text fragment the page would show: all tabs every day, every city panel and email, toasts, dialogs and the header.
// Prints the fragments that are still English. Usage: node tools/i18n-check.js [lang=es] [days=730] [startCity=dal]
// Exits 1 if anything is missing.
const { loadGame } = require('../tests/load');
const lang = process.argv[2] || 'es', days = +process.argv[3] || 730, start = process.argv[4] || 'dal';
const fs = require('fs'), path = require('path');

const game = loadGame({ 'mchost-lang': lang, 'mchost-name': 'Test Hosting', 'mchost-tutorial': 'done' });
const { g } = game;
if (!g(`LANGS[${JSON.stringify(lang)}]`)) { console.error(`No language "${lang}" registered.`); process.exit(1); }
const seen = new Map(); // fragment -> times seen

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const decode = s => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ENT[e]);
// what a browser would make text nodes and translatable attributes of
function collect(html) {
  if (!html) return;
  html = String(html);
  for (const m of html.matchAll(/\b(?:title|aria-label|placeholder)="([^"]*)"/g)) note(decode(m[1]));
  html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]*\btranslate="no"[^>]*>[^<]*/g, '').split(/<[^>]*>/).forEach(t => note(decode(t)));
}
// keeps line breaks: emails are shown pre-wrap and translated line by line
const note = t => { t = t.trim(); if (/[A-Za-z]{2}/.test(t)) seen.set(t, (seen.get(t) || 0) + 1); };

// dialogs and toasts: record their text instead of building DOM
game.ctx.__cap = (...a) => a.forEach(collect);
g(`modal = o => __cap(o.title, o.body, o.ok, o.cancel, ...(o.fields || []).map(f => f.label));
  const __toast = toast; toast = (h, k) => __cap(h);`);
const ids = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').match(/id="[^"]+"/g).map(s => s.slice(4, -1))
  .filter(id => !['coName', 'langs'].includes(id)); // user text and language names stay as they are
collect(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace(/<head>[\s\S]*?<\/head>/, ''));

let n = 0;
game.ctx.onDay = () => {
  const d = n++;
  g(`renderStats(); for (const t in VIEWS) { tab = t; __cap(VIEWS[t]()); }`);
  for (const id of ids) collect(g(`$('#${id}').innerHTML + '<i>' + $('#${id}').textContent`));
  if (d % 30 === 0) g(`{ const __sel = S.sel, __om = S.openMail; tab = 'map';
    for (const c of CITIES) { S.sel = c.id; __cap(VIEWS.map()); }
    for (const m of S.mail) { S.openMail = m.id; __cap(VIEWS.inbox()); }
    for (const f of ['all', 'unread', 'offers']) { mailFilter = f; __cap(VIEWS.inbox()); }
    S.sel = __sel; S.openMail = __om; mailFilter = 'all'; }`);
};
game.ctx.onDay(); // the fresh game first: no location yet, first-location screens
g(require('./bot')(days, start));
g(`for (let i = 0; i < TUT.length; i++) { tut = String(i); __cap(TUT[i].title, TUT[i].text); }`);

// proper names and technical terms stay as they are in every language
const names = g(`[...CITIES.map(c => c.name), ...Object.values(FAC).map(f => f.name), ...Object.values(OPERATORS).map(o => o.name),
  ...Object.values(CARRIERS).map(c => c.name), ...Object.values(CPUS).map(c => c.name), ...RENTED.map(r => r.cpuName),
  ...RESELL_NODES.flatMap(r => [r.cpu, r.by]), ...Object.values(STORAGE).map(s => s.name), ...PEOPLE, ...UPSTREAMS, ...Object.values(OFFER_FROM).flat(), ...Object.values(BUILDERS).map(b => b.name), ...Object.values(FEATURES).map(f => f.by), ...Object.values(SEO).map(v => v.by || ''), ...[RIRS, BROKERS, LESSORS].flatMap(t => Object.values(t).map(x => x.name)), S.name, S.domain]`).filter(Boolean).sort((a, b) => b.length - a.length);
// generated server and client names: CreeperKingdom, plus the game type after it (EnderPeak Modpack)
const GEN = new RegExp(`(${g('N1').join('|')})(${g('N2').join('|')})( [A-Z][A-Za-z]+)?`, 'g');
const unname = (t, by) => { for (const nm of names) t = t.split(nm).join(by); return t.replace(GEN, by); };
const TECH = /\b(GB|TB|Gbps|Mbps|kW|kWh|km|U|PUE|DDoS|NVMe|Gen5|HDD|SSD|SATA|ECC|GHz|DDR\d(-\d+)?|\d+C\/\d+T|RAM|CPU|IP|IPv\d|BGP|AS\d*|SLA|USD|RDIMM|mo|d|vs|OK|x\d*|M\d+)\b/g;
// covered: no words left once names and units are removed, an exact entry, a pattern whose slots are all covered,
// or (multi-line text with no whole match) every line covered. A translation may read the same as the English.
const L = g(`LANGS[${JSON.stringify(lang)}]`), pats = g('pats');
function known(t) {
  const core = t.trim().replace(/\s+/g, ' ');
  if (!/[A-Za-z]{2,}/.test(unname(core, ' ').replace(TECH, ' ')) || L.exact.has(core)) return true;
  for (const p of pats(L)) { const m = p.re.exec(core); if (m && m.slice(1).every(known)) return true; }
  return /\n\s*\S/.test(t.trim()) && t.split('\n').every(known);
}
const missing = [...seen].filter(([t]) => !known(t));
// group by shape (numbers as #, proper names as @), so live values don't list the same text hundreds of times
const shapes = new Map();
for (const [t, c] of missing) {
  const k = unname(t.replace(/\s+/g, ' '), '@').replace(/[-+]?\$?\d[\d,.]*/g, '#');
  const v = shapes.get(k) || { c: 0, ex: t }; v.c += c; shapes.set(k, v);
}
for (const [k, v] of [...shapes].sort((a, b) => b[1].c - a[1].c)) console.log(`${String(v.c).padStart(6)}  ${k}${k !== v.ex ? `   e.g. ${v.ex}` : ''}`);
console.log(`\n${lang}: ${seen.size} fragments seen, ${shapes.size} untranslated shapes (${missing.length} fragments).`);
if (game.failed.length) console.error('Self-check failed:', game.failed);
process.exit(missing.length || game.failed.length ? 1 : 0);
