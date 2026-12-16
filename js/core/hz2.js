// Pandemic, ransom DDoS, bad game versions and corrupted worlds. Data: js/data/hz2.js. hz2Daily() is called from ev2Daily() (events2.js).
// State (optional in old saves): S.hz { pandNext, ran { amt, until, loc, no }, ranNext, bugNext, bugs, restored, refunded, paid, hit }.
const HZ = () => S.hz ??= {};
const incGap = g => Math.max(10, Math.round(gapOf(g) / modeOf().inc));
const pandOn = () => supOn().some(x => x.k === 'lockdown');
const pandMult = () => pandOn() ? PAND.demand : 1; // demand() in sim.js

function pandDaily() {
  const H = HZ();
  if (day() < PAND.first || pandOn()) return;
  if (day() < (H.pandNext ??= day() + incGap(PAND.gap))) return;
  (E2().sup ??= []).push({ k: 'lockdown', until: day() + PAND.days });
  newsAdd(SUPPLY.lockdown.name, SUPPLY.lockdown.text, ['About 3 months']);
  H.pandNext = day() + incGap(PAND.gap);
}

// ---- ransom: pay (40% it stops) or refuse and let your filtering take the attack ----
const ranSize = () => ATTACK_GBPS[S.stage] * RANSOM.x;
const ranTarget = () => S.locs.find(l => l.id === S.hz?.ran?.loc) ?? S.locs[0];
function ranHit(why) {
  const H = HZ(), l = ranTarget(); H.ran = null;
  if (!l) return;
  H.hit = (H.hit ?? 0) + 1;
  log(`<span class="bad">${why}</span>`);
  ddosAttack(l, ranSize());
}
function ranDaily() {
  const H = HZ(), R = H.ran;
  if (R) return void (day() >= R.until && ranHit(R.no ? 'You refused the ransom: the attack came.' : 'The ransom deadline passed: the attack came.'));
  if (S.stage < 2 || S.customers.length < RANSOM.minCust || day() < RANSOM.first || !S.locs.length) return;
  if (day() < (H.ranNext ??= day() + incGap(RANSOM.gap))) return;
  H.ranNext = day() + incGap(RANSOM.gap);
  const amt = Math.round(clamp(monthlyRev() * RANSOM.share, RANSOM.min, RANSOM.max) / 100) * 100;
  const t = pickWeighted(S.locs.map(l => [l, custAt(l).length + 1]));
  H.ran = { amt, until: day() + RANSOM.wait, loc: t.id };
  mail('Anonymous', `Pay ${money(amt)} or go offline`, `We will flood ${city(t.city).name} with traffic in ${RANSOM.wait} days unless you pay ${money(amt)}.\n\nAnswer on Infrastructure > Operations.`);
  toast(`Ransom demand: <b>${money(amt)}</b>`, 'alarm');
}
function ranPay() {
  const R = S.hz?.ran;
  if (!R) return;
  if (S.money < R.amt) return `Not enough money: they want ${money(R.amt)}.`;
  S.money -= R.amt; pop(-R.amt); HZ().paid = (HZ().paid ?? 0) + R.amt;
  if (Math.random() < RANSOM.pay) { S.hz.ran = null; log(`Paid ${money(R.amt)}. The attackers went quiet, for now.`); }
  else ranHit(`You paid ${money(R.amt)} and they attacked anyway.`);
}

// ---- a bad game release crashes some servers for a day; a sysadmin rolls it back in hours ----
function bugDaily() {
  const H = HZ();
  if (day() < GBUG.first || S.customers.length < GBUG.minCust || day() < (H.bugNext ??= day() + incGap(GBUG.gap))) return;
  H.bugNext = day() + incGap(GBUG.gap);
  const live = S.servers.filter(s => online(s) && s.used), hit = [];
  for (const s of live) if (Math.random() < GBUG.share) hit.push(s); // each server on its own: a small host is rarely hit
  if (!hit.length) return;
  let quick = 0;
  for (const s of hit) { const fast = Math.random() < clamp(GBUG.fix * staffEff('sysadmin'), 0, .9); quick += fast; s.down = { fault: 'bug', days: fast ? 1 : GBUG.days }; }
  H.bugs = (H.bugs ?? 0) + 1;
  log(`<span class="bad">A bad game release crashed ${hit.length} server(s).</span> ${quick ? `Your sysadmin rolled ${quick} back in hours.` : 'They are back in about a day.'}`);
  toast(`Bad game release: <b>${hit.length}</b> server(s) down`, true);
}

// ---- corrupted worlds ----
function worldDaily() {
  const H = HZ();
  for (const c of S.customers.slice()) {
    if (c.contract || Math.random() >= WORLD.rate) continue;
    if (bkOf(loc(c.loc))) { S.money -= WORLD.fix; H.restored = (H.restored ?? 0) + 1; log(`${c.name}: a modpack corrupted their world. Restored from backups (${money(WORLD.fix)} of staff time).`); continue; }
    const back = c.ram * c.price; S.money -= back; H.refunded = (H.refunded ?? 0) + 1;
    log(`<span class="bad">${c.name}: a modpack corrupted their world and you had no backups.</span> Refunded ${money(back)}.`);
    hitRep(WORLD.rep, `${c.name} left a bad review.`, loc(c.loc));
    if (Math.random() < WORLD.gone) { removeCustomer(c); S.customers = S.customers.filter(x => x !== c); }
  }
}

function hz2Daily() { pandDaily(); ranDaily(); bugDaily(); worldDaily(); scnDaily(); } // scnDaily: js/core/mode.js
Object.assign(A, {
  ranPay() { const e = ranPay(); if (e) toast(e, true); },
  ranNo() { const R = S.hz?.ran; if (R) { R.no = true; log('You refused to pay. Make sure your filtering is ready.'); } },
});
