// Music and sound effects, synthesised with the Web Audio API (no audio files to load).
// Browsers only allow audio after a user gesture, so everything starts on the first click or key press.
const AUDIO_KEY = 'mchost-audio';
// music/sfx: on or off; musicVol/sfxVol: 0-100 from the sliders in the audio menu
const audio = Object.assign({ music: true, sfx: true, musicVol: 60, sfxVol: 70 }, JSON.parse(localStorage.getItem(AUDIO_KEY) || '{}'));
let actx, musicGain, sfxGain;

const midi = m => 440 * 2 ** ((m - 69) / 12);
function note(m, t, dur, type, gain, dest) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = midi(m);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + .01);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(dest);
  o.start(t); o.stop(t + dur + .05);
}

function audioInit() {
  if (actx) return;
  actx = new (window.AudioContext || window.webkitAudioContext)();
  const master = actx.createGain();
  master.gain.value = .5; master.connect(actx.destination);
  musicGain = actx.createGain(); musicGain.connect(master);
  sfxGain = actx.createGain(); sfxGain.connect(master);
  musicInit();
  applyAudio();
  setInterval(scheduleMusic, 100);
}
// slider at 60 ≈ the old fixed music level (.22), 70 ≈ the old sfx level (.5); squared so the low end is usable
function applyAudio() {
  if (musicGain) musicGain.gain.value = audio.music ? .6 * (audio.musicVol / 100) ** 2 : 0;
  if (sfxGain) sfxGain.gain.value = audio.sfx ? (audio.sfxVol / 100) ** 2 : 0;
  $$('[data-act=music]').forEach(b => { b.classList.toggle('on', audio.music); b.textContent = audio.music ? 'On' : 'Off'; });
  $$('[data-act=sound]').forEach(b => { b.classList.toggle('on', audio.sfx); b.textContent = audio.sfx ? 'On' : 'Off'; });
  $$('[data-vol]').forEach(i => { i.value = audio[i.dataset.vol]; });
  $$('[data-volv]').forEach(v => { v.textContent = audio[v.dataset.volv]; });
}
const saveAudio = () => { localStorage.setItem(AUDIO_KEY, JSON.stringify(audio)); applyAudio(); };
function setAudio(k) { audio[k] = !audio[k]; saveAudio(); }
// volume sliders: one delegated listener; a short blip lets you hear the new sound level
document.addEventListener('input', e => {
  const k = e.target.dataset?.vol;
  if (!k) return;
  audio[k] = +e.target.value;
  saveAudio();
  if (k === 'sfxVol') sfx('click');
});
// the menu closes on any click outside it, including the dimmed backdrop (#settings::before)
document.addEventListener('click', e => { if (!e.target.closest('#settingsMenu, #settingsBtn')) $('#settings')?.classList.remove('on'); });
// Settings tabs (static markup in index.html); Mail tab: hide kinds of email (MAIL_KINDS in mail.js), their effects still apply
const mailKinds = () => Object.entries(MAIL_KINDS).map(([k, label]) =>
  `<div class="srow"><span>${label}</span>${btn('mailKind', k, mailOff[k] ? 'Hidden' : 'Shown', true, mailOff[k] ? '' : 'on')}</div>`).join('');
Object.assign(A, {
  settingsTab(k) {
    $$('#settingsMenu [data-pane]').forEach(p => { p.hidden = p.dataset.pane !== k; });
    $$('.stabs [data-arg]').forEach(b => b.classList.toggle('on', b.dataset.arg === k));
    $('#surl').textContent = `blockhost://settings/${k}`;
  },
  mailKind(k) {
    mailOff[k] = !mailOff[k];
    localStorage.setItem(MAIL_KEY, JSON.stringify(mailOff));
    $('#mailKinds').innerHTML = mailKinds();
  },
});
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, audioInit, { once: true }));

// [midi note, start offset s, length s, wave, volume]
const SFX = {
  click: [[84, 0, .04, 'square', .08]],
  good: [[76, 0, .07, 'square', .08], [83, .06, .1, 'square', .08]],
  coin: [[83, 0, .08, 'square', .12], [88, .08, .3, 'square', .12]],
  bad: [[52, 0, .14, 'sawtooth', .1], [47, .12, .25, 'sawtooth', .1]],
  mail: [[79, 0, .12, 'triangle', .3], [86, .12, .3, 'triangle', .3]],
  news: [[72, 0, .1, 'square', .1], [76, .08, .1, 'square', .1], [79, .16, .1, 'square', .1], [84, .24, .35, 'square', .1]],
  pop: [[91, 0, .05, 'sine', .25], [96, .04, .06, 'sine', .15]], // a dialog opens
  deny: [[45, 0, .08, 'square', .1], [45, .1, .1, 'square', .1]], // not allowed / input error
  buy: [[67, 0, .06, 'square', .09], [74, .05, .06, 'square', .09], [79, .1, .12, 'square', .09]],
  sell: [[79, 0, .06, 'square', .09], [72, .05, .06, 'square', .09], [67, .1, .14, 'square', .09]],
  build: [[48, 0, .1, 'triangle', .3], [55, .09, .1, 'triangle', .3], [60, .18, .25, 'triangle', .3]],
  alarm: [[81, 0, .12, 'square', .1], [74, .14, .12, 'square', .1], [81, .28, .12, 'square', .1], [74, .42, .2, 'square', .1]],
  cable: [[60, 0, .5, 'sine', .2], [67, .05, .5, 'sine', .15], [72, .1, .7, 'sine', .12]],
  stage: [[72, 0, .1, 'square', .1], [76, .1, .1, 'square', .1], [79, .2, .1, 'square', .1], [84, .3, .1, 'square', .1], [88, .4, .5, 'triangle', .3]],
};
let lastGood = 0;
function sfx(name) {
  if (!actx || !audio.sfx) return;
  const now = actx.currentTime;
  if (name === 'good') { if (now - lastGood < .5) return; lastGood = now; } // sign-ups can come in bursts
  for (const [m, dt, dur, type, g] of SFX[name]) note(m, now + dt, dur, type, g, sfxGain);
}

// ---- music: generative chiptune ----
// A minor, 92 BPM in eighth notes, one chord per bar, song form A A B A (16 bars) that loops.
// The lead plays a two-bar motif (new one every loop) so it sounds like a tune, snapped to chord tones on strong beats,
// through an echo. Bass, soft pad and synthesised drums underneath; drums and lead rest while the game is paused.
const BPM = 92;
const PROG = {
  A: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], // Am F C G
  B: [[50, 53, 57], [53, 57, 60], [52, 55, 59], [52, 56, 59]], // Dm F Em E
};
const FORM = 'AABA', SCALE = [0, 2, 3, 5, 7, 8, 10]; // A natural minor
const degMidi = d => 69 + 12 * Math.floor(d / 7) + SCALE[((d % 7) + 7) % 7];
let step = 0, nextNote = 0, motif = [], musicBus, leadBus, noise;

// 16 eighths: a note or null. Mostly stepwise, a few leaps, rests on weak beats.
function newMotif() {
  let d = pick([0, 2, 4]);
  motif = Array.from({ length: 16 }, (_, i) => {
    if (Math.random() > (i % 2 ? .45 : .8)) return null;
    d = clamp(d + pick([-1, -1, 1, 1, 0, 2, -2, 3]), -2, 9);
    return d;
  });
}

function musicInit() {
  musicBus = actx.createBiquadFilter(); // soften the square waves
  musicBus.type = 'lowpass'; musicBus.frequency.value = 3200; musicBus.connect(musicGain);
  leadBus = actx.createGain(); leadBus.connect(musicBus);
  const echo = actx.createDelay(), fb = actx.createGain(), wet = actx.createGain();
  echo.delayTime.value = 60 / BPM * .75; fb.gain.value = .3; wet.gain.value = .3;
  leadBus.connect(echo); echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(musicBus);
  noise = actx.createBuffer(1, actx.sampleRate * .3, actx.sampleRate);
  const ch = noise.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  newMotif();
}

function drum(kind, t) {
  const g = actx.createGain();
  g.connect(musicBus);
  if (kind === 'kick') {
    const o = actx.createOscillator();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + .12);
    g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .16);
    o.connect(g); o.start(t); o.stop(t + .2);
    return;
  }
  const s = actx.createBufferSource(), f = actx.createBiquadFilter(), hat = kind === 'hat';
  s.buffer = noise; f.type = 'highpass'; f.frequency.value = hat ? 7000 : 1800;
  g.gain.setValueAtTime(hat ? .06 : .14, t); g.gain.exponentialRampToValueAtTime(.001, t + (hat ? .04 : .14));
  s.connect(f); f.connect(g); s.start(t); s.stop(t + .2);
}

// nearest chord tone (in the lead's octave) to a midi note
const snap = (m, ch) => ch.flatMap(c => [c + 12, c + 24]).reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a);

function scheduleMusic() {
  if (!audio.music) { nextNote = 0; return; }
  const eighth = 60 / BPM / 2, live = speed > 0 && !S?.over;
  if (nextNote < actx.currentTime) nextNote = actx.currentTime + .05;
  while (nextNote < actx.currentTime + .4) {
    const bar = Math.floor(step / 8), sec = FORM[Math.floor(bar / 4) % 4], ch = PROG[sec][bar % 4], beat = step % 8, t = nextNote;
    if (step % 128 === 0 && step) newMotif(); // new tune every loop of the form
    // bass: root on the beat, octave bounce in the B section
    if (beat % 2 === 0) note(ch[0] - 24 + (sec === 'B' && beat % 4 === 2 ? 12 : 0), t, eighth * 1.8, 'triangle', .38, musicBus);
    if (beat === 0) ch.forEach(m => note(m, t, eighth * 8, 'triangle', .035, musicBus));
    if (live) {
      if (beat === 0 || beat === 4 || (beat === 7 && bar % 4 === 3)) drum('kick', t);
      if (beat === 2 || beat === 6) drum('snare', t);
      drum('hat', t);
      const d = motif[step % 16];
      if (d !== null) {
        const m = degMidi(d + (sec === 'B' ? 1 : 0)); // B section sings a step higher
        note(beat % 4 === 0 ? snap(m, ch) : m, t, eighth * (motif[(step + 1) % 16] === null ? 1.8 : .9), 'square', .05, leadBus);
      }
    }
    nextNote += eighth; step++;
  }
}
