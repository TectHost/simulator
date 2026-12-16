// Dashboard season line: the school-year swing and the countdown to the next big Minecraft update.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

test('the countdown runs to day 60, then to 180 days after each update', () => {
  const { g } = setup('dal');
  g('S.hour = 9 * 24'); assert.equal(g('nextUpdateIn()'), 50);
  g('S.hour = 59 * 24'); assert.equal(g('nextUpdateIn()'), 0);
  g('S.nextNews = 1e9; announce()'); // the update lands and the next one is 180 days after day 60
  assert.equal(g('S.release'), 1);
  assert.equal(g('nextUpdateIn()'), 180);
  g('S.hour += 100 * 24'); assert.equal(g('nextUpdateIn()'), 80);
});

test('the line shows the season as a signed percentage and the days left', () => {
  const { g } = setup('dal');
  g('S.release = 1; S.hour = 194 * 24'); // day 195, the peak of the year, first update already out
  assert.match(g('seasonLine()'), /Season <span class="good">\+12%<\/span> · next Minecraft update in/);
  g('S.hour = 14 * 24'); // mid-winter
  assert.match(g('seasonLine()'), /<span class="bad">-12%<\/span>/);
  g('S.release = 0; S.hour = 59 * 24');
  assert.match(g('seasonLine()'), /update today$/);
});

test('the Dashboard Demand card carries the line', () => {
  const { g } = setup('dal', { stage: 1 });
  assert.match(g('VIEWS.dash()'), /Season .* next Minecraft update/);
});
