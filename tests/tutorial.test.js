// First-visit tutorial: starts only for a new browser, moves on when the player does each step, and can be skipped.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./load');
const box = g => g("$('#tut').innerHTML");

test('a first visit starts the tutorial; steps advance as the player plays', () => {
  const { g, store } = loadGame();
  g('dlg.onOk({ name: "Tut Co" }); closeModal(); render()');
  assert.match(box(g), /Tutorial 1\/9[\s\S]*Welcome/);
  g('A.tutNext(); render()');
  assert.match(box(g), /Open your first location/);
  g("A.sel('dal'); A.open('dal-local'); render()");
  assert.match(box(g), /Get server space[\s\S]*Go to Servers/, 'opening a location finishes that step');
  assert.equal(store['mchost-tut'], '2', 'progress survives a reload');
  g('for (let i = 0; i < TUT.length; i++) A.tutNext(); render()');
  assert.equal(box(g), '');
  assert.equal(store['mchost-tut'], 'done');
});

test('skip ends it for good; returning players never see it', () => {
  const { g, store } = loadGame();
  g('dlg.onOk({ name: "Tut Co" }); render(); A.tutSkip(); render()');
  assert.equal(box(g), '');
  assert.equal(store['mchost-tut'], 'done');
  const old = loadGame({ 'mchost-name': 'Old Co' }).g;
  old('render()');
  assert.equal(box(old), '', 'a browser that already named a company skips it');
});
