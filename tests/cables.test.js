// Laying cables on the map, and the audio menu settings.
const test = require('node:test'), assert = require('node:assert/strict');
const { loadGame, setup } = require('./load');

test('no links are drawn until you lay a cable', () => {
  const { g } = setup('fra', { stage: 3, money: 5e6 });
  g("A.sel('ams'); A.open('ams-own')");
  assert.doesNotMatch(g('mapView()'), /class="(cable|link|draft)"/);
});

test('lay a cable by clicking two of your locations on the map', () => {
  const { g } = setup('fra', { stage: 3, money: 5e6 });
  g("A.sel('ams'); A.open('ams-own'); A.sel('fra')");
  g('A.layCable()');
  assert.match(g('mapView()'), /Click the first of your locations/);
  g("A.pin('dal')");
  assert.equal(g('laying'), 0, 'a city you are not in cannot be an end');
  g("A.pin('fra')");
  const m = g('mapView()');
  assert.ok(m.includes('From <b>Frankfurt</b>') && m.includes('class="draft"'), 'hint and draft line while laying');
  g("A.pin('ams')");
  assert.match(g("$('#modal').innerHTML"), /Lay cable Frankfurt - Amsterdam/);
  g('dlg.onOk({})');
  assert.equal(g('S.cables.length'), 1);
  assert.equal(g('laying'), null);
  assert.match(g('mapView()'), /class="cable"/);
});

test('without the money the dialog says so and nothing is built', () => {
  const { g } = setup('fra', { stage: 3, money: 5e6 });
  g("A.sel('ams'); A.open('ams-own'); S.money = 10; A.layCable(); A.pin('fra'); A.pin('ams')");
  assert.match(g('dlg.onOk({})'), /Not enough money/);
  assert.equal(g('S.cables.length'), 0);
});

test('audio settings keep a volume per channel and persist', () => {
  const { g, store } = loadGame({ 'mchost-name': 'X' });
  assert.equal(g('audio.musicVol'), 60);
  g("A.sound(); audio.musicVol = 25; saveAudio()");
  assert.deepEqual(JSON.parse(store['mchost-audio']), { music: true, sfx: false, musicVol: 25, sfxVol: 70 });
});
