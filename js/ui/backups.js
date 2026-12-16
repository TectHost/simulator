// Infrastructure > Backups: the backup service of each location. The same controls show in the map drawer's Protect tab.
const bkPrice = t => `$${t.perGb}/GB/mo · -${pct(t.cut)} incident damage`;
function bkPanel(l) {
  const t = bkOf(l), used = sum(srvAt(l), s => s.used), fo = failover(l);
  const tiers = BACKUPS.map((b, i) => `<div class="tier ${i === t ? 'cur' : ''}"><b>${b.name}</b> <span class="muted">${bkPrice(b)}</span><br>
    ${i === t ? tag('Active', 'ok') : btn('backups', `${i}:${l.id}`, 'Switch')}</div>`).join('');
  return `<div class="card"><h3>${city(l.city).name} backups</h3>${tiers}
    <table class="kv"><tr><td>Customer data here</td><td>${used} GB</td></tr>
    <tr><td>Backups here cost</td><td>${money(BACKUPS[t].perGb * bkTier(l) * used)}/mo</td></tr>
    <tr><td>If a drive dies</td><td class="${t ? 'good' : 'bad'}">${t ? 'customers are restored on servers with room' : 'customer data is lost'}</td></tr>
    <tr><td>If the location goes down</td><td class="${fo ? 'good' : 'bad'}">${t < 2 ? 'everyone waits: needs Offsite replicated' : `${pct(fo)} come back up at your other locations`}</td></tr>
    <tr><td>Stored on</td><td>${btn('cold', l.id, coldOf(l) ? 'Cold HDD pool' : 'Hot storage', t > 0, coldOf(l) ? 'on' : '')}</td></tr></table>
    <span class="muted">Cold storage costs ${pct(COLD.cost)} of the price, and a restore costs ${COLD.rep} more reputation.</span></div>`;
}

VIEWS.backups = function () {
  const all = BACKUPS.map((b, i) => `<div class="tier"><b>${b.name}</b> <span class="muted">${bkPrice(b)}</span><br>${btn('backups', i, 'Use everywhere')}</div>`).join('');
  return `<h2>Backups</h2><p class="muted">Each location runs its own backup service. An incident at a location is softened by the backups of that location; company-wide incidents by the average over your customers.</p>
    ${S.locs.length ? `<div class="grid">${S.locs.map(bkPanel).join('')}</div>` : `<p class="card tip">Open a location on the Map first. ${btn('go', 'map', 'Go to map', true, 'primary')}</p>`}
    <h2>All locations at once</h2><div class="grid"><div class="card"><h3>Set every location</h3>${all}
      <p class="muted">Also the setting new locations start with. Now: <b>${BACKUPS[S.backups].name}</b>.</p></div>${bkCard()}</div>`;
};
