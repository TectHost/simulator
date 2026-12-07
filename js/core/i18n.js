// Translations. The code is written in English; other languages swap text at display time, so game logic and saves never change.
// A language is a folder js/lang/<code>/ whose files call addLang(code, name, { exact, pat }) (several files may add to one language).
//   exact: { 'English text': 'translation' } for a whole text fragment.
//   pat:   { 'English with {} slots': 'translation with {0} {1}' } for fragments with numbers or names inside.
//          What fills a slot is translated too, so a city name reads the same inside a sentence as on its own.
//          {#} is a slot that only matches a number ($1,234 / -15% / 0.8), for text like "{} {#}%" where {} alone would split too early.
//          If a pattern changes nothing, the next matching one is tried; multi-line text with no whole match goes line by line.
// A fragment is the text between two HTML tags, trimmed. Elements with translate="no" (company name, language names) are left alone.
const LANG_KEY = 'mchost-lang';
const LANGS = { en: { name: 'English', exact: new Map(), pats: [] } };
let lang = localStorage.getItem(LANG_KEY) || 'en';

function addLang(code, name, { exact = {}, pat = {} } = {}) {
  const L = LANGS[code] ||= { name, exact: new Map(), pats: [] };
  for (const [k, v] of Object.entries(exact)) L.exact.set(k, v);
  for (const [k, v] of Object.entries(pat)) {
    const re = new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{#?\}/g, s => s === '{}' ? '(.+?)' : '([-+]?\\$?[\\d.,]+)') + '$');
    L.pats.push({ re, to: v, lit: k.replace(/\{#?\}/g, '').length });
  }
  L.sorted = false;
}

// most literal text first, so 'Hire {}' is tried after 'Hire a sysadmin {}'
const pats = L => { if (!L.sorted) { L.pats.sort((a, b) => b.lit - a.lit); L.sorted = true; } return L.pats; };
const memo = new Map();
function trCore(s, L, code) {
  const hit = L.exact.get(s);
  if (hit !== undefined) return hit;
  // the first pattern whose slots all translate wins; '{} power {}' must not beat '- {}' around a known sentence.
  // Slots holding names or numbers never translate, so failing that, the first pattern that changed anything.
  let partial;
  for (const p of pats(L)) {
    const m = p.re.exec(s);
    if (!m) continue;
    let clean = true;
    const out = p.to.replace(/\{(\d)\}/g, (_, i) => {
      const c = m[+i + 1], t = tr(c, code);
      if (t === c && /[A-Za-z]/.test(c) && !L.exact.has(c.trim())) clean = false;
      return t;
    });
    if (clean) return out;
    if (out !== s) partial ??= out;
  }
  return partial ?? s;
}
// translate one fragment into the active language, keeping its surrounding whitespace
function tr(s, code = lang) {
  const L = LANGS[code], core = s.trim().replace(/\s+/g, ' '); // HTML collapses whitespace, so keys do too
  if (!L || code === 'en' || !/[A-Za-z]/.test(core)) return s;
  const key = code + '\n' + core;
  let out = memo.get(key);
  if (out === undefined) {
    if (memo.size > 20000) memo.clear(); // fragments with live numbers never repeat; keep the cache bounded
    memo.set(key, out = trCore(core, L, code));
  }
  // no whole match: multi-line text (emails, shown pre-wrap) is translated line by line, keeping its line breaks
  if (out === core) return /\n\s*\S/.test(s.trim()) ? s.split('\n').map(l => tr(l, code)).join('\n') : s;
  return s.match(/^\s*/)[0] + out + s.match(/\s*$/)[0];
}

// ---- DOM: translate everything the game writes, as it is written ----
const TR_ATTRS = ['title', 'aria-label', 'placeholder'];
const done = new WeakMap(); // text node -> what we wrote, so our own writes are not translated again
const skip = n => n.parentElement?.closest('[translate=no], script, style');
function trNode(n) {
  if (n.nodeType === 3) { if (done.get(n) !== n.data && !skip(n)) { const t = tr(n.data); if (t !== n.data) n.data = t; done.set(n, t); } return; }
  if (n.nodeType !== 1 || n.closest('[translate=no]')) return;
  for (const el of [n, ...n.querySelectorAll('[title], [aria-label], [placeholder]')])
    for (const a of TR_ATTRS) if (el.hasAttribute(a) && !el.closest('[translate=no]')) { const v = el.getAttribute(a), t = tr(v); if (t !== v) el.setAttribute(a, t); }
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) trNode(t);
}
function startI18n() {
  if (lang === 'en' || !LANGS[lang] || typeof MutationObserver === 'undefined') return; // English, or headless (tests)
  document.documentElement.lang = lang;
  trNode(document.body);
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') trNode(m.target);
      else if (m.type === 'attributes') trNode(m.target);
      else m.addedNodes.forEach(trNode);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: TR_ATTRS });
}

// settings menu: one button per registered language, each in its own name
const langButtons = () => Object.entries(LANGS).map(([k, L]) => btn('lang', k, L.name, true, k === lang ? 'on' : '')).join('');
// switching reloads, so every text (including the static page) is rebuilt in the new language
Object.assign(A, { lang(code) { if (LANGS[code] && code !== lang) { localStorage.setItem(LANG_KEY, code); save(); location.reload(); } } });
