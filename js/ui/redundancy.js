// Outage protection per location (map drawer, Protect tab): power redundancy, the core network, and a table of every outage cause
// with what absorbs it here. Logic: js/core/outages.js; guards: GUARDS in js/core/state.js.
// Rented datacenters sell it per rack/mo; in your own facility you build it once and run it at a higher monthly cost.

function redundancyPanel(l) {
  const own = isOwn(l), cur = l.red ?? 0;
  const tiers = REDUNDANCY.map((t, i) => {
    const up = own ? Math.max(0, t.up - REDUNDANCY[cur].up) : 0;
    const price = `${money(redMo(l, i))}/mo${own && t.up ? ` · build ${money(t.up)}` : ''}`;
    return `<div class="tier ${i === cur ? 'cur' : ''}"><b>${t.name}</b> <span class="muted">${price}${t.cut ? ` · absorbs ${pct(t.cut)} of power and cooling failures` : ''}</span><br><small class="muted">${t.desc}</small><br>
      ${i === cur ? tag('Active', 'ok') : btn('red', i, up ? `Build for ${money(up)}` : 'Switch', S.money >= up)}</div>`;
  }).join('');
  return `<h2>Power redundancy</h2><div class="card">${tiers}<span class="muted">${own ? 'Your own building: you pay for the whole plant, so it costs more. Downgrading refunds nothing.' : 'Billed by the datacenter per rack.'}</span></div>`;
}

// a per-location option with a monthly price (NETCORE, FIREDET): its tiers, the active one marked; field is both l[field] and the action name
const addonPanel = (l, list, field, title, what) => `<div class="card"><h3>${title}</h3>${list.map((t, i) => `<div class="tier ${i === (l[field] ?? 0) ? 'cur' : ''}"><b>${t.name}</b>
  <span class="muted">${money(t.mo)}/mo${t.cut ? ` · absorbs ${pct(t.cut)} of ${what}` : ''}</span><br><small class="muted">${t.desc}</small><br>
  ${i === (l[field] ?? 0) ? tag('Active', 'ok') : btn(field, i, 'Switch')}</div>`).join('')}</div>`;
const corePanel = l => addonPanel(l, NETCORE, 'core', 'Core network', 'core switch failures') + addonPanel(l, FIREDET, 'smoke', 'Fire detection', 'fire alarms');

// every cause, how often and how long, and how much of it this location absorbs
function outageTable(l) {
  const who = { red: REDUNDANCY[l.red ?? 0].name, core: NETCORE[l.core ?? 0].name, smoke: FIREDET[l.smoke ?? 0].name, staff: `${S.staff.sysadmin} sysadmin(s), ${pct(SYSADMIN_CATCH)} each (Staff tab)`,
    paths: `${paidCarriers(l)} different paid carrier(s), each one more helps; this building allows up to ${pct(FAC[l.fac].paths)} (Transit tab)` };
  const rows = Object.values(INCIDENTS).map(x => { const g = guardOf(l, x);
    return `<tr><td>${x.name}</td><td>${pct(x.w / INC_W)}</td><td>${x.h[0]}-${x.h[1]}h</td>
      <td class="${g >= .75 ? 'good' : g > 0 ? 't2' : 'bad'}">${g ? `${pct(g)} absorbed` : 'not absorbed'}<br><small class="muted">${who[x.guard]}</small></td></tr>`; }).join('');
  const r = outageRisk(l), fo = failover(l);
  return `<div class="card"><h3>Outages</h3><table class="tight"><tr><th>Cause</th><th>Share</th><th>Lasts</th><th>Protection here</th></tr>${rows}</table>
    <b>Offline chance here: ${pct(r)}/day, about ${(r * 365).toFixed(1)} times a year</b><br>
    <span class="muted">${S.backups >= 2 ? `Failover: offsite backups restore ${pct(fo)} of the customers here at your other locations while it is down.`
      : 'Failover: with Offsite replicated backups (Business tab), customers of a downed location are restored on free room at your other locations.'}</span></div>`;
}

Object.assign(A, {
  core(i) { const l = locIn(S.sel); if (l) { l.core = +i; log(`${city(l.city).name}: core network set to ${NETCORE[i].name}.`); } },
  smoke(i) { const l = locIn(S.sel); if (l) { l.smoke = +i; log(`${city(l.city).name}: fire detection set to ${FIREDET[i].name}.`); } },
  red(i) { const l = locIn(S.sel); if (l) setRed(l, +i); },
});
// in your own facility the plant is built once (the difference to the current tier); rented datacenters bill it monthly. False when money is short
function setRed(l, i) {
  const cur = l.red ?? 0, up = isOwn(l) ? Math.max(0, REDUNDANCY[i].up - REDUNDANCY[cur].up) : 0;
  if (i === cur || S.money < up) return false;
  S.money -= up; if (up) pop(-up);
  l.red = i;
  log(`${city(l.city).name}: power redundancy set to ${REDUNDANCY[i].name}.`);
  return true;
}
