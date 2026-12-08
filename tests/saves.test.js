// Exporting a save to a file and importing one back as a new profile.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./load');

function game() {
  const g0 = loadGame({ 'mchost-name': 'Cubes Inc' });
  g0.g("var blobs = []; Blob = function (parts) { blobs.push(parts.join('')); }; URL = { createObjectURL: () => 'blob:x', revokeObjectURL() {} }");
  return g0;
}

test('export downloads the current game as JSON', () => {
  const { g } = game();
  g('S.money = 4321; A.exportSave("")');
  assert.equal(g('JSON.parse(blobs[0]).money'), 4321);
});

test('import adds a new profile and offers to load it; nothing is overwritten', () => {
  const { g, store } = game();
  g('save(); A.exportSave("")');
  g("S.name = 'Changed'; save(); importText(blobs[0])");
  assert.equal(JSON.parse(store['mchost-save-v6:2']).name, 'Cubes Inc');
  assert.equal(JSON.parse(store['mchost-save-v6:1']).name, 'Changed');
  assert.match(g("$('#modal').innerHTML"), /Save imported/);
  g('dlg.onOk({})');
  assert.equal(store['mchost-profile'], '2');
});

test('import rejects files that are not saves or carry script', () => {
  const { g, store } = game();
  g("importText('not json')");
  assert.match(g("$('#modal').innerHTML"), /not a game save/);
  const evil = "S.log.unshift('<img src=x onerror=alert(1)>'); JSON.stringify(S)";
  g(`importText(${JSON.stringify(g(evil))})`);
  assert.match(g("$('#modal').innerHTML"), /code that is not allowed/);
  assert.equal(store['mchost-save-v6:2'], undefined);
  assert.equal(g("checkSave(JSON.parse(JSON.stringify(S).replace('<img src=x onerror=alert(1)>', '<span class=\\\\\"good\\\\\">ok</span> <3')))"), undefined, 'the game\'s own markup is fine');
});
