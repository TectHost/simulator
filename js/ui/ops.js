// Business > Services: dedicated rentals, monitoring tools, SLA stance and regional hazards (logic: js/core/rentals.js, js/core/hazards.js).
const needStage = n => `<span class="muted">Needs ${STAGES[n].name}</span>`;
function dedCard() {
  if (S.stage < DED.stage) return `<div class="card"><h3>Dedicated rentals</h3>${needStage(DED.stage)}</div>`;
  const list = cheapest(S.servers.filter(s => s.ded || dedOk(s)), s => s.ded?.price ?? dedPrice(s)), n = S.servers.filter(s => s.ded?.rented).length;
  const rows = list.map(s => `<tr><td>${esc(s.name)}<br><span class="muted">${s.ram} GB · CPU ${s.st} · ${STORAGE[s.sto].kind} · ${esc(city(loc(s.loc).city).name)}</span></td>
    <td>${money(s.ded?.price ?? dedPrice(s))}/mo<br><span class="muted">${s.ded ? (s.ded.rented ? 'rented' : 'listed, looking for a renter') : 'idle'}</span></td>
    <td>${btn('ded', s.id, s.ded ? 'Take back' : 'Lease out', true, s.ded ? 'on' : '')}</td></tr>`).join('');
  return `<div class="card" style="grid-column: span 2"><h3>Dedicated rentals</h3>Lease a whole idle server to one renter at a flat fee, like OVH or Hetzner. It leaves your game plans until you take it back. A renter takes about ${Math.round(1 / (DED.fill * (.4 + S.rep / 100)))} days to find and stays for about ${Math.round(1 / DED.leave / 30)} months.<br>
    ${n ? `${n} rented now: <b>${money(dedRev())}/mo</b><br>` : ''}${rows ? `<table class="kv">${rows}</table>` : '<p class="muted">No idle servers: only servers with no customers can be leased.</p>'}</div>`;
}
function monCard() {
  if (S.stage < 2) return `<div class="card"><h3>Monitoring tools</h3>${needStage(2)}</div>`;
  const cur = S.mon ?? 0, saved = Math.round(S.monSaved ?? 0);
  return `<div class="card"><h3>Monitoring tools</h3>Remote consoles and alerts find faults sooner. Outages last <b>${pct(MONITOR[cur].cut)}</b> shorter${saved ? `; they have saved you ${saved} hours offline so far` : ''}.<br><br>
    ${MONITOR.map((m, i) => `<div class="tier ${i === cur ? 'cur' : ''}"><b>${m.name}</b> <span class="muted">${m.mo ? money(m.mo) + '/mo' : 'free'} · -${pct(m.cut)} outage time · ${m.note}</span><br>${i === cur ? tag('Active', 'ok') : btn('mon', i, 'Switch')}</div>`).join('')}</div>`;
}
function slaCard() {
  if (S.stage < 2) return `<div class="card"><h3>Contract SLAs</h3>${needStage(2)}</div>`;
  const cur = slaMax(), best = S.locs.length ? Math.max(...S.locs.map(uptime)) : 1;
  const opt = (i, name, note) => `<div class="tier ${i === cur ? 'cur' : ''}"><b>${name}</b> <span class="muted">${note}</span><br>${i === cur ? tag('Active', 'ok') : btn('slaMax', i, 'Accept')}</div>`;
  return `<div class="card"><h3>Contract SLAs</h3>Business clients ask for an uptime promise: they pay a premium, but every outage at their location credits part of their month, and the location needs that uptime over its last year (best of yours now: ${(best * 100).toFixed(2)}%). Pick the highest promise you accept.<br><br>
    ${opt(-1, 'No SLAs', 'plain contracts, 10% credit per outage')}${SLA.tiers.map((t, i) => opt(i, `Up to ${slaPct(i)}`, `+${pct(t.premium)} price · ${pct(t.credit)} credit per outage`)).join('')}</div>`;
}
function hazardCard() {
  const rows = S.locs.map(l => `<tr><td>${esc(city(l.city).name)}</td><td>${DISASTERS[hazardOf(city(l.city))].name}</td><td>${pct(1 - (1 - disasterChance(l)) ** 360)} a year</td></tr>`).join('');
  const last = (S.disasters ?? []).map(x => `day ${x.d}: ${DISASTERS[x.kind].name} in ${esc(x.city)}, ${x.h}h offline${x.loss ? `, ${money(x.loss)} lost` : ''}`).join('<br>');
  return `<div class="card"><h3>Regional hazards</h3>Floods, earthquakes and grid blackouts take a whole location offline for days. Redundant power absorbs blackouts; insurance pays ${pct(INSURANCE.cover)} of the equipment lost; offsite backups restore customers elsewhere.<br>
    ${rows ? `<table class="kv">${rows}</table>` : '<p class="muted">No locations yet.</p>'}${last ? `<span class="bad">${last}</span>` : ''}</div>`;
}
const opsCards = () => dedCard() + monCard() + slaCard() + hazardCard() + gpuCard() + netCards() + eventCards() + hz2Cards(); // js/ui/netsec.js, js/ui/events2.js
