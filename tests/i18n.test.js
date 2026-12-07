// Translation engine (js/core/i18n.js) and the language switch. Uses a throwaway test language, so Spanish wording can change freely.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./load');

function withLang() {
  const game = loadGame();
  game.g(`addLang('xx', 'Test', {
    exact: { 'Budget': 'Cheapo', 'Europe': 'Yurop', 'Crowded, average power price': 'Full', 'Thanks,': 'Ta,' },
    pat: { '{} · {}': '{0} · {1}', '- {}': '- {0}', '{} power {}': 'POWER {0} {1}', '{} in {}': '{1}: {0}', '{#}d left': '{0} days to go',
      '{} {#}%': '{0} at {1}%', 'Hi {} team,': 'Yo {0},', 'Room in {}': 'Space in {0}' },
  })`);
  return { ...game, tr: s => game.g(`tr(${JSON.stringify(s)}, 'xx')`) };
}

test('exact text and slots, with the slot content translated too', () => {
  const { tr } = withLang();
  assert.equal(tr('Budget'), 'Cheapo');
  assert.equal(tr('Budget in Europe'), 'Yurop: Cheapo');
  assert.equal(tr('Room in Dallas'), 'Space in Dallas', 'names pass through a slot unchanged');
  assert.equal(tr('Nothing known here'), 'Nothing known here', 'unknown text stays English');
});

test('surrounding whitespace is kept and inner whitespace does not matter', () => {
  const { tr } = withLang();
  assert.equal(tr('\n    Budget  '), '\n    Cheapo  ');
  assert.equal(tr('Budget   in\n  Europe'), 'Yurop: Cheapo');
});

test('a pattern whose slots all translate beats a longer one that leaves English behind', () => {
  const { tr } = withLang();
  // '{} power {}' has more literal text, but '- {}' around a known sentence is the right reading
  assert.equal(tr('- Crowded, average power price'), '- Full');
});

test('{#} only matches numbers, so a count does not swallow the text before it', () => {
  const { tr } = withLang();
  assert.equal(tr('Budget · 7d left'), 'Cheapo · 7 days to go');
  assert.equal(tr('Europe 40.5%'), 'Yurop at 40.5%');
});

test('multi-line text with no whole match goes line by line and keeps its line breaks', () => {
  const { tr } = withLang();
  assert.equal(tr('Hi Acme team,\n\nUnknown line\nThanks,\nKai'), 'Yo Acme,\n\nUnknown line\nTa,\nKai');
});

test('English needs no dictionary and returns text untouched', () => {
  const { g } = withLang();
  assert.equal(g(`tr('Budget', 'en')`), 'Budget');
  assert.equal(g(`lang`), 'en');
});

test('the settings menu lists every language, and switching saves the choice and reloads', () => {
  const { g, store, ctx } = loadGame();
  const html = g('langButtons()');
  assert.match(html, /data-act="lang" data-arg="en"[^>]*class="on"/);
  assert.match(html, /data-arg="es"[^>]*>Español</);
  g(`A.lang('es')`);
  assert.equal(store['mchost-lang'], 'es');
  assert.equal(ctx.reloaded, true);
});

test('a saved language is used on the next load', () => {
  const { g } = loadGame({ 'mchost-lang': 'es' });
  assert.equal(g('lang'), 'es');
  assert.equal(g(`tr('Settings')`), 'Ajustes');
});
