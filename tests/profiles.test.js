// Shared modal, save profiles and the remembered company name.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { loadGame, scripts } = require('./load');

test('no script uses alert, prompt or confirm', () => {
  for (const f of scripts) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), /\b(alert|prompt|confirm)\s*\(/, f);
});

test('first visit asks for a name once; later boots reuse it without asking', () => {
  const first = loadGame();
  assert.ok(first.g('!!dlg'), 'asks on first visit');
  assert.equal(first.g('dlg.onOk({ name: "" })'), 'Enter a name.');
  first.g('dlg.onOk({ name: "Cubes Inc" }); save()');
  assert.equal(first.store['mchost-name'], 'Cubes Inc');
  // new profile in the same browser: no question, remembered name
  const again = loadGame({ ...first.store, 'mchost-profile': '2' });
  assert.ok(again.g('!dlg'));
  assert.equal(again.g('S.name'), 'Cubes Inc');
  assert.ok(again.g('S.mail.length') >= 1, 'welcome email');
});

test('profiles keep separate games, old single saves migrate to profile 1', () => {
  const old = loadGame();
  old.g('dlg.onOk({ name: "Old Co" }); S.money = 4321');
  const store = { 'mchost-save-v6': old.g('JSON.stringify(S)') };
  const { g, ctx } = loadGame(store);
  assert.equal(g('S.money'), 4321);
  assert.equal(store['mchost-save-v6'], undefined);
  g('A.newGame(); dlg.onOk({ name: "Second Co" })');
  assert.equal(store['mchost-profile'], '2');
  assert.ok(ctx.reloaded);
  const two = loadGame(store);
  assert.equal(two.g('S.name'), 'Second Co');
  assert.ok(two.g('!dlg'), 'a brand-new profile skips the picker');
  assert.equal(two.g('profiles().map(p => p.s.name).join()'), 'Old Co,Second Co');
  assert.match(two.g('VIEWS.business()'), /Old Co[\s\S]*Load/);
  two.g("A.profile('1')");
  assert.equal(store['mchost-profile'], '1');
  const back = loadGame(store);
  assert.equal(back.g('S.money'), 4321);
  assert.match(back.g("$('#modal').innerHTML"), /Old Co[\s\S]*Second Co[\s\S]*Load/, 'saved game boots into the profile picker');
  assert.equal(back.g('speed'), 0, 'paused while picking');
  back.g('A.modalOk()');
  assert.equal(back.g('speed'), 1);
});

test('domain dialog validates inside the modal and charges the TLD', () => {
  const { g } = loadGame({ 'mchost-name': 'X' });
  g('S.money = 100; A.domain()');
  assert.equal(g('dlg'), null, 'no domains while reselling');
  g('S.stage = 1; A.domain()');
  assert.equal(g('dlg.onOk({ name: "a b", tld: ".com" })'), 'Use 2-30 letters, numbers or dashes.');
  assert.equal(g('dlg.onOk({ name: "blocky", tld: ".zzz" })'), 'Pick an ending from the list.');
  g('dlg.onOk({ name: "blocky", tld: ".com" })');
  assert.equal(g('S.domain'), 'blocky.com');
  assert.equal(g('S.money'), 100 - g("TLD['.com']"));
});
