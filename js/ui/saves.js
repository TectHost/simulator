// Export a profile's save to a .json file and import one back as a new profile (Settings menu and the profile list).
// Saves hold the game's own markup (log lines like <span class="good">), so an imported file may only use those harmless tags:
// anything else could run script when the log or inbox is shown.
const SAFE_TAG = /^<\/?(b|i|br|small|code|span|div)( class="[\w ]*")?\s*\/?>$/;
const unsafeSave = v => typeof v === 'string' ? (v.match(/<\/?[a-z][^>]*>?/gi) || []).some(t => !SAFE_TAG.test(t))
  : v && typeof v === 'object' ? Object.values(v).some(unsafeSave) : false;
function checkSave(s) {
  if (!s || typeof s !== 'object' || typeof s.name !== 'string' || !Number.isFinite(s.hour) || !Number.isFinite(s.money)
    || !['locs', 'servers', 'customers', 'log'].every(k => Array.isArray(s[k]))) return 'This file is not a game save.';
  if (unsafeSave(s)) return 'This save contains code that is not allowed.';
}

Object.assign(A, {
  // arg: a profile id, empty for the game being played
  exportSave(id) {
    id ||= profile;
    if (id === profile) save();
    const s = id === profile ? S : load(id);
    if (!s) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }));
    a.download = `${s.name.replace(/[^\w-]+/g, '-').slice(0, 40) || 'save'}-day-${Math.floor(s.hour / 24) + 1}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  importSave() {
    const f = document.createElement('input');
    f.type = 'file'; f.accept = '.json,application/json';
    f.onchange = () => f.files[0]?.text().then(importText, () => notice('Import failed', 'The file could not be read.'));
    f.click();
  },
});

// the save becomes a new profile next to the others; nothing is overwritten
function importText(text) {
  let s;
  try { s = JSON.parse(text); } catch { return notice('Import failed', 'This file is not a game save.'); }
  const err = checkSave(s);
  if (err) return notice('Import failed', err);
  const id = String(Math.max(0, ...profiles().map(p => +p.id || 0)) + 1);
  try { localStorage.setItem(saveKey(id), JSON.stringify(s)); } catch { return notice('Import failed', 'The browser has no room left to store this save.'); }
  render();
  ask('Save imported', `<b>${esc(s.name)}</b> (day ${Math.floor(s.hour / 24) + 1}) was added as a new profile. Load it now?`, 'Load', () => A.profile(id));
}
