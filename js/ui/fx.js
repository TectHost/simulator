// Header stats, the animated balance counter, cash popups and toasts.
function renderStats() {
  $('#coName').textContent = S.name;
  $('#coDomain').textContent = S.domain || 'no domain yet';
  $('#date').textContent = `M${month()} · Day ${dayOfMonth()}/${MONTH} · ${String(S.hour % 24).padStart(2, '0')}:00`;
  const unread = S.mail.filter(m => !m.read).length, fresh = S.news.filter(n => !n.read).length;
  $('#mailN').textContent = unread || '';
  $('#newsN').textContent = fresh || '';
  $('#invN').textContent = S.stock?.length || '';
  const due = S.ledger.rev - S.ledger.cost;
  $('#pending').textContent = `${due >= 0 ? '+' : ''}${money(due)} in ${MONTH - dayOfMonth() + 1}d`;
  $('#pending').className = due >= 0 ? 'good' : 'bad';
  $('#rep').textContent = S.rep.toFixed(0) + '/100';
  $('#custs').textContent = S.customers.length;
  $('#ram').textContent = `${usedAll()}/${cap()} GB`;
  $('#stage').textContent = STAGES[S.stage].name;
  $$('#speed button').forEach(b => b.classList.toggle('on', +b.dataset.arg === speed));
}

// balance counts toward the real value instead of jumping
let shown = null;
(function tween() {
  if (S) {
    shown = shown === null ? S.money : shown + (S.money - shown) * 0.12;
    if (Math.abs(S.money - shown) < 0.5) shown = S.money;
    const el = $('#money');
    el.textContent = money(shown);
    el.classList.toggle('neg', shown < 0);
  }
  requestAnimationFrame(tween);
})();

function pop(delta) {
  if (Math.abs(delta) < 0.5) return;
  const p = document.createElement('span');
  p.className = 'pop ' + (delta > 0 ? 'good' : 'bad');
  p.textContent = (delta > 0 ? '+' : '') + money(delta);
  $('#money').parentNode.append(p);
  setTimeout(() => p.remove(), 1400);
}

// kind: true or 'bad' for bad news, 'mail', 'news', 'coin', or nothing for good news; it also picks the sound
// kinds with their own sound but a standard look: alarm (red), stage/build/cable (green)
const TOAST_LOOK = { alarm: 'bad', stage: 'good', build: 'good', cable: 'good' };
function toast(html, kind) {
  kind = kind === true ? 'bad' : kind || 'good';
  sfx(kind);
  kind = TOAST_LOOK[kind] || kind;
  const box = $('#toasts'), t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.innerHTML = html;
  box.append(t);
  setTimeout(() => t.remove(), 3500);
  while (box.children.length > 4) box.firstChild.remove();
}
