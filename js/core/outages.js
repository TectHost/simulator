// Daily incidents at each location: a facility outage with a cause (INCIDENTS), or carriers failing (CARRIERS.down).
// Each lasts some hours, and the damage (reputation, customers leaving) grows with them, though even a short one is noticed.
// Every cause has a guard that can absorb it (GUARDS in state.js): power redundancy, dual core switches, sysadmins, 2+ carriers, early smoke detection.
// What gets through is softened by failover: offsite backups restore customers on free room at your other locations.

const hoursOf = ([a, b]) => crewHours(diagnose(Math.round((a + (b - a) * Math.random() ** 2) * 2) / 2)); // crewHours: night shifts, js/core/crew.js // usually short, now and then long
const hurt = h => clamp(h / 12, HURT_MIN, 1); // share of a full day's damage; 12 hours or more is the whole thing
const hrs = h => `${h}h`;
// who absorbed an incident, for the log
const GUARD_WHO = { red: l => REDUNDANCY[l.red ?? 0].name, core: () => 'dual core switches', smoke: () => 'VESDA early smoke detection', staff: () => 'sysadmins', paths: () => 'second carrier on a separate fiber path' };

// share of a location's customers that offsite backups bring back up at your other locations while it is down
function failover(l) {
  const used = sum(srvAt(l), s => s.used);
  if (bkOf(l) < 2 || !used) return 0;
  return FAILOVER * Math.min(1, sum(S.servers.filter(s => s.loc !== l.id && online(s)), freeRam) / used); // shortcut: ignores which plan fits where
}

// a location offline for h hours: reputation, SLA credits and customers lost, less what failover saves
function offline(l, h, msg, why, big) {
  l.dh = (l.dh || 0) + h;
  const saved = failover(l), k = hurt(h) * (1 - saved);
  hitRep(Math.max(1, Math.round(big * k)), msg, l);
  if (saved) log(`<span class="good">${city(l.city).name}: offsite backups restored ${pct(saved)} of its customers at your other locations.</span>`);
  slaBreach(l);
  lostAt(l, OUTAGE_LOSS * k, why);
}

// uptime over the last year (at most): hours offline fade out over 360 days. 99.9% is 43 minutes a month, the usual SLA promise
const uptime = l => 1 - Math.min(1, (l.dh || 0) / (24 * clamp(day() - (l.t0 ?? day()), 1, 360)));
function incidents(l) {
  l.t0 ??= day(); l.dh = (l.dh || 0) * (1 - 1 / 360);
  const c = city(l.city).name, use = bwUsed(l), big = 3 + Math.min(8, Math.round(use * 4));
  if (Math.random() < baseRisk(l) * mwMult(l)) { // maintenance windows: js/core/netsec.js
    const x = INCIDENTS[pickWeighted(Object.entries(INCIDENTS).map(([k, v]) => [k, v.w]))];
    if (x.guard && Math.random() < guardOf(l, x)) return log(`<span class="good">${c}: ${x.name}, but your ${GUARD_WHO[x.guard](l)} kept every server running.</span>`);
    const h = hoursOf(x.h);
    return offline(l, h, `${c}: ${x.name}, offline for ${hrs(h)}!`, `the ${x.name} in ${c}`, big);
  }
  const down = {};
  for (const [k] of trUnits(l)) if (Math.random() < CARRIERS[k].down * (1 - .15 * staffEff('neteng'))) down[k] = 1;
  const names = Object.keys(down).map(k => CARRIERS[k].name).join(', ');
  if (!names) return;
  const h = hoursOf(CARRIER_HOURS), capNow = bwCap(l, down) + cableSpare(l);
  if (capNow === 0) offline(l, h, `${c}: all transit down for ${hrs(h)} (${names})!`, `${c} went offline`, big);
  else if (use > capNow) {
    hitRep(Math.max(1, Math.round(2 * hurt(h))), `${c}: ${names} down for ${hrs(h)}, the rest of your transit ran at ${pct(use / capNow)}.`, l);
    slaBreach(l);
    lostAt(l, LAG_LOSS * Math.min(3, use / capNow) * hurt(h), `lag in ${c}`); // the more overloaded, the more leave
  } else log(`${c}: ${names} down for ${hrs(h)}, traffic rerouted.`);
}

// the carrier carrying the most here (all its units fail together), and the network load while it is down (for the Transit tab)
function worstCarrier(l) {
  const gb = ([k, n]) => CARRIERS[k].gbps * n, [k] = trUnits(l).reduce((a, b) => gb(b) > gb(a) ? b : a);
  const cap = bwCap(l, { [k]: 1 }) + cableSpare(l);
  return { name: CARRIERS[k].name, load: cap ? bwUsed(l) / cap : Infinity }; // nothing left: offline, even with no traffic yet
}
