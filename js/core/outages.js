// Daily incidents at each location: a facility outage with a cause (INCIDENTS), or carriers failing (CARRIERS.down).
// Each lasts some hours, and the damage (reputation, customers leaving) grows with them: a 1-hour blip costs far less than a blackout.
// Power redundancy absorbs power and cooling failures; the rest of your transit carries the traffic when a carrier fails, if it has room.

const hoursOf = ([a, b]) => Math.round((a + (b - a) * Math.random() ** 2) * 2) / 2; // usually short, now and then long
const hurt = h => clamp(h / 12, .15, 1); // share of a full day's damage; 12 hours or more is the whole thing
const hrs = h => `${h}h`;

function incidents(l) {
  const c = city(l.city).name, use = bwUsed(l), big = 3 + Math.min(8, Math.round(use * 4));
  if (Math.random() < baseRisk(l)) {
    const x = INCIDENTS[pickWeighted(Object.entries(INCIDENTS).map(([k, v]) => [k, v.w]))], red = REDUNDANCY[l.red ?? 0];
    if (x.red && Math.random() < red.cut) return log(`<span class="good">${c}: ${x.name}, but your ${red.name} kept every server running.</span>`);
    const h = hoursOf(x.h);
    hitRep(Math.max(1, Math.round(big * hurt(h))), `${c}: ${x.name}, offline for ${hrs(h)}!`);
    slaBreach(l);
    return lostAt(l, OUTAGE_LOSS * hurt(h), `the ${x.name} in ${c}`);
  }
  const down = {};
  for (const [k] of trUnits(l)) if (Math.random() < CARRIERS[k].down * (1 - .15 * S.staff.neteng)) down[k] = 1;
  const names = Object.keys(down).map(k => CARRIERS[k].name).join(', ');
  if (!names) return;
  const h = hoursOf(CARRIER_HOURS), capNow = bwCap(l, down) + cableSpare(l);
  if (capNow === 0) {
    hitRep(Math.max(1, Math.round(big * hurt(h))), `${c}: all transit down for ${hrs(h)} (${names})!`);
    slaBreach(l);
    lostAt(l, OUTAGE_LOSS * hurt(h), `${c} went offline`);
  } else if (use > capNow) {
    hitRep(Math.max(1, Math.round(2 * hurt(h))), `${c}: ${names} down for ${hrs(h)}, the rest of your transit ran at ${pct(use / capNow)}.`);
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
