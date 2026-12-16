// Crew logic (data: js/data/crew.js, UI: js/ui/crew.js). S.staff.<job> stays the head count; S.sen.<job> = { jr, sr } says how many of them
// are junior or senior (the rest are normal hires), S.crew holds the rest. Everything defaults safely for older saves.
const crewS = () => S.crew ??= { pay: 0, bonus: 0, vac: {}, cert: {}, oncall: 0, sun: 0, msp: 0, office: 0, lic: {}, cover: 0 };
function rankOf(k) {
  const n = S.staff[k] || 0, sen = (S.sen ??= {})[k] || {}, jr = Math.min(sen.jr || 0, n), sr = Math.min(sen.sr || 0, n - jr);
  return { jr, sr, mid: n - jr - sr };
}
const lic = k => !!crewS().lic[k] && S.servers.length > 0;
// effective heads: what a job's effect formula should use instead of the plain count
function staffEff(k) {
  const r = rankOf(k);
  return (r.mid + (k === 'sysadmin' && crewS().cover > day() ? 1 : 0) + r.jr * RANKS.jr.fx + r.sr * RANKS.sr.fx) * (1 + (crewS().cert[k] && CERTS[k] ? CERTS[k].fx : 0)) * (k === 'sysadmin' && lic('hyper') ? 1.15 : 1);
}
const rankWage = (k, rk) => wage(k) * (1 + crewS().pay) * (RANKS[rk]?.pay ?? 1);
const payroll = () => sum(Object.keys(S.staff), k => { const r = rankOf(k); return rankWage(k, '') * r.mid + rankWage(k, 'jr') * r.jr + rankWage(k, 'sr') * r.sr; });
const mspCost = n => { let left = n, lo = 0, t = 0; for (const [hi, p] of MSP) { t += Math.max(0, Math.min(left, hi - lo)) * p; left -= Math.max(0, Math.min(left, hi - lo)); lo = hi; } return t; };
// agents the support formulas count: your effective agents, plus enough outsourced ones to cover every customer
const crewAgents = () => staffEff('support') + (crewS().msp ? Math.ceil(Math.max(0, S.customers.length - TICKETS.own) / TICKETS.perAgent) : 0);
const crewRep = () => OFFICES[crewS().office].rep;
const crewSign = () => lic('win') ? 1.06 : 1;
const crewRegions = () => new Set(S.locs.map(l => city(l.city).reg)).size;
const sunOn = () => !!crewS().sun && crewRegions() >= 2 && S.staff.sysadmin >= 2;
const coverNow = () => S.staff.noc > 0 || sunOn() || !!crewS().oncall && S.staff.sysadmin > 0 || crewS().cover > day();
// an incident of h hours: the night ones last longer when nobody is awake; follow-the-sun halves them all; patching trims them
function crewHours(h) {
  const night = Math.random() < NIGHT.share;
  const m = (lic('patch') ? .9 : 1) * (sunOn() ? NIGHT.sunCut : night && !coverNow() ? NIGHT.slow : 1);
  return Math.max(.5, Math.round(h * m * 2) / 2);
}
function crewCosts() {
  const c = crewS(), sa = wage('sysadmin') * (1 + c.pay), n = S.servers.length, out = {};
  const set = (k, v) => { if (v) out[k] = v; };
  set('On-call pay', (c.oncall && S.staff.sysadmin ? NIGHT.oncall * sa * S.staff.sysadmin : 0) + (c.sun && sunOn() ? NIGHT.sun * (sa * S.staff.sysadmin + wage('neteng') * (1 + c.pay) * S.staff.neteng) : 0));
  set('Managed support', c.msp ? mspCost(S.customers.length) : 0);
  set('Office', OFFICES[c.office].mo);
  set('Software licences', sum(Object.keys(LICS).filter(lic), k => LICS[k].mo * n));
  return out;
}
const quitOdds = k => {
  const c = crewS(), over = S.customers.length > supportCap() * 1.2 && k === 'support';
  return (QUIT[k] ?? QUIT.other) / 12 * Math.max(0, 1 - c.pay * 5) * (c.bonus > 0 ? BONUS.cut : 1) * (1 - OFFICES[c.office].stay) * (over ? 1.5 : 1);
};
// each month: last month's vacancies are filled (one month of pay to the recruiter), then each head may quit
function crewMonth() {
  const c = crewS();
  for (const k of Object.keys(c.vac)) while (c.vac[k] > 0) {
    c.vac[k]--;
    if (S.staff[k] < STAFF[k].max) { S.staff[k]++; S.ledger.cost += rankWage(k, ''); log(`${STAFF[k].name}: a replacement started. Recruiter fee ${money(rankWage(k, ''))}.`); }
  }
  c.bonus = Math.max(0, c.bonus - 1);
  for (const k of Object.keys(S.staff)) for (let i = S.staff[k]; i > 0; i--) if (Math.random() < quitOdds(k)) {
    const r = rankOf(k), pick = Math.random() * S.staff[k];
    if (pick < r.jr) S.sen[k].jr--; else if (pick < r.jr + r.sr) S.sen[k].sr--;
    S.staff[k]--; c.vac[k] = (c.vac[k] || 0) + 1;
    log(`<span class="bad">${STAFF[k].name}: someone quit.</span> The job is open until next month.`);
  }
}
Object.assign(A, {
  crewHire(a) {
    const [k, rk] = a.split(',');
    if (!STAFF[k] || !RANKS[rk] || S.staff[k] >= STAFF[k].max || !staffOpen(k)) return;
    S.staff[k]++; ((S.sen ??= {})[k] ||= { jr: 0, sr: 0 })[rk]++;
    S.ledger.cost += rankWage(k, rk) * HIRE.hire; log(`Hired: ${RANKS[rk].name.toLowerCase()} ${STAFF[k].name}.`);
  },
  crewPay(d) { const c = crewS(), i = clamp(RAISES.indexOf(c.pay) + +d, 0, RAISES.length - 1); c.pay = RAISES[i]; },
  crewBonus() {
    const c = crewS(), fee = payroll() * BONUS.pay;
    if (c.bonus > 0 || !fee || S.money < fee) return;
    S.money -= fee; c.bonus = BONUS.months; log(`Paid a team bonus of ${money(fee)}.`);
  },
  crewCert(k) {
    const x = CERTS[k], c = crewS();
    if (!x || c.cert[k] || !S.staff[k] || S.money < x.cost) return;
    S.money -= x.cost; c.cert[k] = 1; log(`Your ${STAFF[k].name.toLowerCase()} passed the ${x.name} exam: +${pct(x.fx)} effect.`);
  },
  crewShift(k) { const c = crewS(); c[k] = c[k] ? 0 : 1; },
  crewMsp() { const c = crewS(); c.msp = c.msp ? 0 : 1; },
  crewOffice(i) { const t = OFFICES[+i]; if (t && (t.stage ?? 0) <= S.stage) crewS().office = +i; },
  crewLic(k) { if (LICS[k]) crewS().lic[k] = crewS().lic[k] ? 0 : 1; },
  crewJob(k) {
    const j = JOBS[k], cost = j && j.h * j.rate, c = crewS();
    if (!j || S.money < cost) return;
    S.money -= cost; log(`Contractor hired: ${j.name} for ${money(cost)}.`);
    if (k === 'audit') S.rep = Math.min(100, S.rep + 2);
    if (k === 'cover') c.cover = day() + 7;
    if (k === 'fixup') for (const s of S.servers.filter(s => s.broken && S.money >= faultCost(s, s.broken))) repairNow(s);
  },
});
