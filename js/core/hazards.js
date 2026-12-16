// Monitoring tools (shorter outages) and regional disasters. disasterDaily() is called from daily() in sim.js.
const monCost = () => S.stage >= 2 ? MONITOR[S.mon ?? 0].mo : 0;
// hours an outage lasts once monitoring has found the fault sooner; the hours saved add up in S.monSaved
function diagnose(h) {
  const k = S.stage >= 2 ? MONITOR[S.mon ?? 0].cut : 0, out = k ? Math.max(.5, Math.round(h * (1 - k) * 2) / 2) : h;
  S.monSaved = (S.monSaved ?? 0) + Math.max(0, h - out);
  return out;
}
// each city has one signature hazard (from its description), and now and then a grid blackout instead
const hazardOf = c => /earthquake|seismic/i.test(c.con || '') ? 'quake' : /flood|storm|typhoon|monsoon|hurricane|cyclone/i.test(c.con || '') ? 'flood' : 'blackout';
const disasterChance = l => city(l.city).risk * DISASTER_K;
function disaster(l, kind = Math.random() < .35 ? 'blackout' : hazardOf(city(l.city))) {
  const c = city(l.city).name, d = DISASTERS[kind];
  if (kind === 'blackout' && Math.random() < guardOf(l, { guard: 'red' })) return log(`<span class="good">${c}: ${d.name}, but your ${REDUNDANCY[l.red ?? 0].name} kept every server running.</span>`);
  const h = Math.round((d.h[0] + (d.h[1] - d.h[0]) * Math.random()) / 2) * 2;
  const loss = d.dmg * sum(srvAt(l).filter(s => s.kind === 'own'), s => s.up), back = S.insured && loss ? Math.max(0, loss - INSURANCE.deductible) * INSURANCE.cover : 0;
  if (loss) { S.money -= loss - back; pop(-(loss - back)); }
  (S.disasters ??= []).unshift({ d: day(), city: c, kind, h, loss: loss - back }); S.disasters.length = Math.min(S.disasters.length, 5);
  offline(l, h, `${c}: ${d.name}! Offline for ${hrs(h)}${loss ? `, ${money(loss - back)} of equipment lost${back ? ` (insurance paid ${money(back)})` : ''}` : ''}.`, `the ${d.name} in ${c}`, DISASTER_REP);
}
function disasterDaily() { for (const l of S.locs) if (Math.random() < disasterChance(l)) disaster(l); }
Object.assign(A, { mon(i) { if (S.stage >= 2 && i >= 0 && i < MONITOR.length) S.mon = +i; } });
