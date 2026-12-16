// Owner time (hours a month you can work), alert rules (which warnings pause the game), the shared staff log, and riskDaily(),
// the one daily hook that sim.js calls for js/core/legal.js, security.js and agents.js. Data: js/data/legal.js.

// ---- owner time: buttons cost hours (counted in main.js after each click); only working past your hours costs reputation ----
const ownerCap = () => OWNER_TIME.base + OWNER_TIME.perStaff * sum(Object.values(S.staff), n => n);
const ownerChores = () => Math.round(Math.min(TICKETS.own, S.customers.length) * OWNER_TIME.own); // the customers you answer yourself
function ownerUsed() { const R = rk(); if (R.hm !== month()) Object.assign(R, { hm: month(), hrs: 0, warned: false }); return R.hrs + ownerChores(); }
const ownerRep = () => -Math.min(OWNER_TIME.repMax, Math.max(0, ownerUsed() - ownerCap()) / ownerCap() * OWNER_TIME.repPer);
const riskRep = () => auditRep() + ownerRep(); // added to the reputation target in sim.js
function ownerAct(act) {
  const h = ACT_HRS[act];
  if (!h || S.over) return;
  ownerUsed(); rk().hrs += h;
  if (!rk().warned && ownerUsed() > ownerCap()) { rk().warned = true; toast('You are out of hours this month: more work now costs reputation. Hire staff to get hours back.', true); }
}

// ---- alerts: a warning can stop the clock (speed 0) so a long run at 16x never sails through it ----
function pauseOn(key, why) {
  if (!rk().alert[key] || !speed) return;
  speed = 0;
  toast(`Paused: ${why}`, 'alarm'); log(`<span class="bad">Paused: ${why}</span>`);
}
// shortcut: wraps offline() and ddosAttack() instead of editing outages.js and sim.js; move the call into them if either is rewritten
const offlineRaw = offline, ddosRaw = ddosAttack;
offline = function (l, ...a) { offlineRaw(l, ...a); pauseOn('outage', `${city(l.city).name} went offline.`); };
ddosAttack = function (l, ...a) { const k = S.stats.knocked || 0; ddosRaw(l, ...a); if ((S.stats.knocked || 0) > k) pauseOn('ddos', `a DDoS attack knocked ${city(l.city).name} offline.`); };
A.alert = key => { if (ALERTS[key]) rk().alert[key] = !rk().alert[key]; };
function cashAlert() { // the last day of the month, before the bill: is the month going to end below zero?
  if (dayOfMonth() === MONTH && S.money + S.ledger.rev - S.ledger.cost < 0) pauseOn('cash', 'this month will end with negative cash.');
}

// ---- one log of what every staff member did (staffLog in js/core/staff.js calls teamLog) ----
function teamLog(k, msg) { const t = rk().tlog ??= []; t.unshift({ d: day(), k, msg }); t.length = Math.min(t.length, 300); }

function riskDaily() {
  legalDaily(); auditDaily(); secDaily(); cashAlert();
  if (S.staff.mktmgr) mmDaily(); // js/core/agents.js
  if (S.staff.buyer) buyDaily();
}
