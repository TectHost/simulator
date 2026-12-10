// Settings > Header: show or hide each stat in the header, and the red count badges in the nav (js/ui/nav.js).
// View settings kept per browser (like audio), not part of the save.
const HEAD_STATS = { money: 'Balance', pending: 'Payday', date: 'Date', rep: 'Reputation', custs: 'Customers', ram: 'RAM used', stage: 'Stage' };
const HEAD_KEY = 'mchost-head-off', headOff = (() => { try { return JSON.parse(localStorage.getItem(HEAD_KEY)) || {}; } catch { return {}; } })();

// badges: nav page -> setting label; stored in headOff as 'badge:<page>'
const BADGES = { inbox: 'Unread mail count', news: 'Unread news count', inventory: 'Inventory count' };
const badgeOn = t => !headOff['badge:' + t];
const headRow = (k, label) => `<div class="srow"><span>${label}</span>${btn('headStat', k, headOff[k] ? 'Hidden' : 'Shown', true, headOff[k] ? '' : 'on')}</div>`;
const headStats = () => Object.entries(HEAD_STATS).map(([k, label]) => headRow(k, label)).join('') +
  `<h4>Red badges</h4>${Object.entries(BADGES).map(([t, label]) => headRow('badge:' + t, label)).join('')}`;
// the same values on the Dashboard's Status card, so a hidden stat is always one click away
const dateText = () => `M${month()} · Day ${dayOfMonth()}/${MONTH} · ${String(S.hour % 24).padStart(2, '0')}:00`;
const paydayText = () => { const due = S.ledger.rev - S.ledger.cost; return `${due >= 0 ? '+' : ''}${money(due)} in ${MONTH - dayOfMonth() + 1}d`; };
const statusCard = () => `<div class="card"><h3>Status</h3><table class="kv">
  <tr><td>Balance</td><td><b class="${S.money < 0 ? 'bad' : ''}">${money(S.money)}</b></td></tr>
  <tr><td>Payday</td><td class="${S.ledger.rev >= S.ledger.cost ? 'good' : 'bad'}">${paydayText()}</td></tr>
  <tr><td>Date</td><td>${dateText()}</td></tr><tr><td>Reputation</td><td>${S.rep.toFixed(0)}/100</td></tr>
  <tr><td>Customers</td><td>${S.customers.length}</td></tr><tr><td>RAM used</td><td>${usedAll()}/${cap()} GB</td></tr>
  <tr><td>Stage</td><td>${STAGES[S.stage].name}</td></tr></table></div>`;
const applyHead = () => $$('#stats [data-stat]').forEach(el => { el.hidden = !!headOff[el.dataset.stat]; });

Object.assign(A, {
  headStat(k) {
    headOff[k] = !headOff[k];
    localStorage.setItem(HEAD_KEY, JSON.stringify(headOff));
    $('#headStats').innerHTML = headStats();
    applyHead();
    navBadges();
  },
});
