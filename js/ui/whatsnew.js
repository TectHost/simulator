// "What's new" dialog: shown once per browser when the game version changes, never to someone who just started.
// The notes are the first bullets of the release description on GitHub, or of this version's section in CHANGELOG.md; if neither loads only the links show.
const SEEN = 'mchost-seen', REPO = 'https://github.com/TectHost/simulator', API = 'https://api.github.com/repos/TectHost/simulator';

async function releaseNotes() {
  try {
    // the GitHub release description first (works from file:// too), then the changelog served with the page
    const sec = await fetch(`${API}/releases/tags/${VERSION}`).then(r => r.ok ? r.json() : Promise.reject()).then(j => j.body || Promise.reject())
      .catch(async () => (await (await fetch('CHANGELOG.md')).text()).split(/^## \[/m).find(s => s.startsWith(VERSION + ']')) || '');
    let kind = '';
    const items = sec.split('\n').flatMap(l => l.startsWith('### ') ? (kind = l.slice(4), []) : l.startsWith('- ') ? [[kind, l.slice(2).replace(/[`*]/g, '').split(/(?<=\.) /)[0].replace(/\.$/, '')]] : []).slice(0, 10);
    return items.length ? `<ul class="wn">${items.map(([k, t]) => `<li><span class="chip">${esc(k)}</span> ${esc(t)}</li>`).join('')}</ul>` : '';
  } catch { return ''; }
}

// returning: a save exists. done() runs when the dialog is closed, or at once when nothing is shown.
async function whatsNew(returning, done) {
  const show = returning && localStorage.getItem(SEEN) !== VERSION;
  localStorage.setItem(SEEN, VERSION); // set before showing, so a reload never shows it twice
  if (!show) return done();
  const notes = await releaseNotes();
  modal({ title: `What's new in v${VERSION}`, cancel: null, ok: 'Play', onOk: done,
    body: `${notes}<div class="wnlinks"><a class="linkbtn primary" href="${REPO}/releases/tag/${VERSION}" target="_blank" rel="noopener">Release notes on GitHub</a>
      <a class="linkbtn" href="${REPO}" target="_blank" rel="noopener">Source on GitHub</a></div>` });
}
