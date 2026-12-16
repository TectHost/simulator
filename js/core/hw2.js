// Switches, generator upkeep, RAID rebuilds, blade and ECC fault rates, cold backups. Data: js/data/hw2.js; card: js/ui/hw2.js.
const torOf = l => TOR[l.tor ?? 0];
const torMo = l => l.racks * torOf(l).cost / TOR_MONTHS;
const genOn = l => isOwn(l) && (l.red ?? 0) >= 2;
const fuelMo = l => genOn(l) ? REDUNDANCY[l.red].up * GENSET.fuel / 12 : 0;
const hwFixedMo = l => torMo(l) + fuelMo(l); // added to Space & racks
const genAge = l => day() - (l.gtest ?? l.t0 ?? day());
const genFail = l => genOn(l) ? clamp(GENSET.fail + GENSET.perDay * Math.max(0, genAge(l) - GENSET.grace), 0, GENSET.max) : 0;
const genOk = l => 1 - genFail(l); // multiplies the power guard in GUARDS (js/core/state.js)
// daily fault chance of a server relative to FAIL; the builder previews it per year
const hwMult = s => s.kind === 'rent' ? .5 : (CPUS[s.cpu].ecc ? .5 : 1) * (s.worn ? 2 : 1) * (CPUS[s.cpu].ch === '2U4N' ? BLADE_FAIL : 1);
const faultsYr = s => FAIL * 365 * hwMult(s);
const bkTier = () => S.cold ? COLD.cost : 1;
const coldRep = () => S.cold ? COLD.rep : 0;
const rebuildHours = s => RAID.hours[s.sto] ?? 12;

// a drive died: the mirror rebuilds; the other drive may die before it is done (data lost, as 'Both mirrored drives failed')
function rebuildStart(s) { if (s.kind === 'own') s.rebuild = { h: rebuildHours(s) }; }
function rebuildTick(s) {
  if (!s.rebuild) return;
  const h = s.rebuild.h; delete s.rebuild;
  if (Math.random() < RAID.second * h / 24) { log(`<span class="bad">${s.name}: the second drive died during the ${h} h rebuild.</span>`); hwFault(s, 'disk'); }
  else log(`${s.name}: mirror rebuilt after ${h} h.`);
}
// a rack switch with no pair can die: the location is offline for the day
function hw2Daily() {
  for (const l of S.locs) {
    if (!l.racks || !srvAt(l).some(s => s.kind === 'own') || Math.random() >= l.racks * torOf(l).fail) continue;
    hitRep(1, `${city(l.city).name}: a top-of-rack switch died, one rack was offline for a day.`);
    lostAt(l, .03, 'the switch failure');
  }
}
Object.assign(A, {
  tor(arg) { const [id, i] = arg.split(':'), l = loc(+id); if (l && TOR[+i]) l.tor = +i; },
  gtest(id) { const l = loc(+id); if (!l || !genOn(l) || S.money < GENSET.test) return; S.money -= GENSET.test; pop(-GENSET.test); l.gtest = day(); log(`${city(l.city).name}: generator test run, it started.`); },
  cold() { S.cold = !S.cold; },
});
