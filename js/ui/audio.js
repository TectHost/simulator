// Music and sound effects, synthesised with the Web Audio API (no audio files to load).
// Browsers only allow audio after a user gesture, so everything starts on the first click or key press.
const AUDIO_KEY = 'mchost-audio';
const audio = Object.assign({ music: true, sfx: true }, JSON.parse(localStorage.getItem(AUDIO_KEY) || '{}'));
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
  applyAudio();
  setInterval(scheduleMusic, 100);
}
function applyAudio() {
  if (musicGain) musicGain.gain.value = audio.music ? .22 : 0;
  if (sfxGain) sfxGain.gain.value = audio.sfx ? .5 : 0;
  $$('[data-act=music]').forEach(b => b.classList.toggle('on', audio.music));
  $$('[data-act=sound]').forEach(b => b.classList.toggle('on', audio.sfx));
}
function setAudio(k) {
  audio[k] = !audio[k];
  localStorage.setItem(AUDIO_KEY, JSON.stringify(audio));
  applyAudio();
}
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, audioInit, { once: true }));

// [midi note, start offset s, length s, wave, volume]
const SFX = {
  click: [[84, 0, .04, 'square', .08]],
  good: [[76, 0, .07, 'square', .08], [83, .06, .1, 'square', .08]],
  coin: [[83, 0, .08, 'square', .12], [88, .08, .3, 'square', .12]],
  bad: [[52, 0, .14, 'sawtooth', .1], [47, .12, .25, 'sawtooth', .1]],
  mail: [[79, 0, .12, 'triangle', .3], [86, .12, .3, 'triangle', .3]],
  news: [[72, 0, .1, 'square', .1], [76, .08, .1, 'square', .1], [79, .16, .1, 'square', .1], [84, .24, .35, 'square', .1]],
};
let lastGood = 0;
function sfx(name) {
  if (!actx || !audio.sfx) return;
  const now = actx.currentTime;
  if (name === 'good') { if (now - lastGood < .5) return; lastGood = now; } // sign-ups can come in bursts
  for (const [m, dt, dur, type, g] of SFX[name]) note(m, now + dt, dur, type, g, sfxGain);
}

// Generative chiptune: A minor, Am-F-C-G, 84 BPM in eighth notes. Bass on beats, soft pad per bar, random arpeggio.
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
let step = 0, nextNote = 0;
function scheduleMusic() {
  if (!audio.music) { nextNote = 0; return; }
  const eighth = 60 / 84 / 2;
  if (nextNote < actx.currentTime) nextNote = actx.currentTime + .05;
  while (nextNote < actx.currentTime + .4) {
    const ch = CHORDS[Math.floor(step / 8) % 4], beat = step % 8;
    if (beat % 4 === 0) note(ch[0] - 24, nextNote, eighth * 3.5, 'triangle', .4, musicGain);
    if (beat === 0) ch.forEach(m => note(m, nextNote, eighth * 8, 'sine', .05, musicGain));
    if (Math.random() < .55) note(pick(ch) + (Math.random() < .3 ? 12 : 0), nextNote, eighth * .9, 'square', .045, musicGain);
    nextNote += eighth; step++;
  }
}
