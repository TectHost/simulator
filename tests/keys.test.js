// Speed keybinds.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame } = require('./load');

test('Space pauses and resumes the last speed, 1/2/3 pick 1x/4x/16x', () => {
  const { g, press } = loadGame({ 'mchost-name': 'KeyHost' });
  assert.equal(g('speed'), 1);
  press({ key: '2' }); assert.equal(g('speed'), 2);
  press({ key: '4' }); assert.equal(g('speed'), 8);
  press({ key: '3' }); assert.equal(g('speed'), 4);
  press({ key: ' ', code: 'Space' }); assert.equal(g('speed'), 0);
  press({ key: ' ', code: 'Space' }); assert.equal(g('speed'), 4, 'resumes at the speed before the pause');
  press({ key: '5' }); assert.equal(g('speed'), 16);
  press({ key: '1' }); assert.equal(g('speed'), 1);
});

test('keys are ignored while typing or with a dialog open', () => {
  const { g, press } = loadGame({ 'mchost-name': 'KeyHost' });
  press({ key: '3', target: { matches: () => true } });
  assert.equal(g('speed'), 1);
  g('A.rename()');
  press({ key: ' ', code: 'Space' });
  assert.equal(g('speed'), 1);
});
