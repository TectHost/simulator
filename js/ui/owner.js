// Owner hours and alert rules cards (on the Risk and legal page) and the shared staff log page.
function hoursCard() {
  const used = ownerUsed(), cap = ownerCap();
  return `<div class="card"><h3>Your hours</h3>You can work <b>${cap}</b> hours a month: ${OWNER_TIME.base} of your own and ${OWNER_TIME.perStaff} more for every person you hire.
    ${bar(used / cap)}<b class="${used > cap ? 'bad' : ''}">${used}</b> of ${cap} used this month: ${ownerChores()} answering your first customers, the rest on buttons you pressed.
    <p class="muted">Past your hours, reputation falls by up to ${OWNER_TIME.repMax} points. Nothing else is blocked.${ownerRep() ? ` Now: ${ownerRep().toFixed(1)}.` : ''}</p></div>`;
}
function alertCard() {
  const rows = Object.entries(ALERTS).map(([k, label]) => `<tr><td>${label}</td><td>${btn('alert', k, rk().alert[k] ? 'Pauses · stop' : 'Keeps running', true, rk().alert[k] ? 'on' : '')}</td></tr>`).join('');
  return `<div class="card"><h3>Alert rules</h3>Choose which warnings stop the clock, so a long run at 16x never sails past one.<table class="kv">${rows}</table></div>`;
}

let tlogFilter = '';
A.tlogFilter = k => { tlogFilter = k; };
VIEWS.teamlog = function () {
  const all = rk().tlog ?? [], who = [...new Set(all.map(e => e.k))].filter(k => STAFF[k]);
  const list = all.filter(e => STAFF[e.k] && (!tlogFilter || e.k === tlogFilter)).slice(0, 100);
  const filters = ['', ...who].map(k => btn('tlogFilter', k, k ? STAFF[k].name : 'Everyone', true, k === tlogFilter ? 'on' : '')).join(' ');
  return `<h2>Team log</h2><p class="muted">What your staff did, newest first, from every automation. The last ${all.length} actions are kept.</p>
    ${all.length ? `<p>${filters}</p><table><tr><th>Day</th><th>Who</th><th>What</th></tr>${list.map(e => `<tr><td>${e.d}</td><td class="nowrap">${STAFF[e.k].name}</td><td>${e.msg}</td></tr>`).join('')}</table>`
      : '<p class="muted">Nothing yet. Hire a manager or an operator in Staff and what they do shows up here.</p>'}`;
};
