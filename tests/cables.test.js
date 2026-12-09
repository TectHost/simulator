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
  assert.match(g('mapView()'), /class="cable/);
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

test('a new cable takes days to deploy, then lights up and can be upgraded', () => {
  const { g } = setup('fra', { stage: 3, money: 5e8 });
  g("A.sel('ams'); A.open('ams-own'); A.sel('fra'); A.layCable(); A.pin('fra'); A.pin('ams'); dlg.onOk({ plan: 'wave,1' })");
  assert.equal(g('S.cables[0].lit'), false);
  assert.equal(g('cablesAt(locIn("fra")).length'), 0, 'not live yet');
  assert.equal(g('cableMo(S.cables[0])'), 0, 'no monthly fee before it is live');
  g('S.hour = S.cables[0].ready; cableTick()');
  assert.equal(g('cableGbps(S.cables[0])'), 100);
  g("A.cableUp(S.cables[0].a + ',' + S.cables[0].b)");
  assert.equal(g('cableGbps(S.cables[0])'), 100, 'still 100 while installing');
  g('S.hour = S.cables[0].next.ready; cableTick()');
  assert.equal(g('cableGbps(S.cables[0])'), 400);
  assert.equal(g('cableUpgrade(S.cables[0])'), null, 'a wave tops out at 400 Gbps');
});

test('dark fiber and own conduit are land only, and cost more up front than a wave', () => {
  const { g } = setup('fra', { stage: 3, money: 5e8 });
  g("A.sel('ams'); A.open('ams-own')");
  const o = g('cableOptions(locIn("fra"), locIn("ams")).filter(p => p.tier === 1).map(p => [p.kind, Math.round(p.up), Math.round(p.mo)])');
  const by = Object.fromEntries(o.map(([k, up, mo]) => [k, { up, mo }]));
  assert.ok(by.wave.up < by.dark.up && by.dark.up < by.build.up);
  assert.ok(by.wave.mo > by.dark.mo && by.dark.mo > by.build.mo);
});
