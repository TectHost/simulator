// Team tab, below the staff cards: seniority, pay, training, night cover, contractors, outsourced support, office, licences (js/core/crew.js).
const crewBox = (title, body) => `<div class="card"><h3>${title}</h3>${body}</div>`;
const crewToggle = (on, act, arg, label) => btn(act, arg, `${label}: ${on ? 'on' : 'off'}`, true, on ? 'primary' : '');
function crewCards() {
  const c = crewS(), open = Object.keys(STAFF).filter(staffOpen);
  const seniority = open.map(k => { const r = rankOf(k), full = S.staff[k] >= STAFF[k].max;
    return `<tr><td>${STAFF[k].name}</td><td>${r.jr} jr / ${r.mid} / ${r.sr} sr</td><td>${Object.keys(RANKS).map(rk => btn('crewHire', `${k},${rk}`, `${RANKS[rk].name} ${money(rankWage(k, rk))}`, !full)).join(' ')}</td></tr>`; }).join('');
  const odds = k => pct(1 - (1 - quitOdds(k)) ** 12);
  const certs = cheapest(Object.keys(CERTS), k => CERTS[k].cost).map(k => `<tr><td>${CERTS[k].name} for ${STAFF[k].name.toLowerCase()}</td><td>${money(CERTS[k].cost)}</td><td>${c.cert[k] ? '<span class="good">Passed</span>' : btn('crewCert', k, 'Train', !!S.staff[k] && S.money >= CERTS[k].cost)}</td></tr>`).join('');
  const jobs = cheapest(Object.keys(JOBS), k => JOBS[k].h * JOBS[k].rate).map(k => `<tr><td>${JOBS[k].name}<br><span class="muted">${JOBS[k].desc}</span></td><td>${JOBS[k].h}h at ${money(JOBS[k].rate)}<br>${money(JOBS[k].h * JOBS[k].rate)}</td><td>${btn('crewJob', k, 'Hire', S.money >= JOBS[k].h * JOBS[k].rate)}</td></tr>`).join('');
  const offices = cheapest(OFFICES.map((o, i) => i), i => OFFICES[i].mo).map(i => { const o = OFFICES[i], lock = (o.stage ?? 0) > S.stage;
    return `<tr><td>${o.name}${o.rep ? `<br><span class="muted">+${o.rep} reputation, ${pct(o.stay)} fewer quits</span>` : ''}</td><td>${money(o.mo)}/mo</td><td>${lock ? `<span class="muted">${STAGES[o.stage].name}</span>` : btn('crewOffice', i, c.office === i ? 'Here' : 'Move', c.office !== i)}</td></tr>`; }).join('');
  const lics = cheapest(Object.keys(LICS), k => LICS[k].mo).map(k => `<tr><td>${LICS[k].name}<br><span class="muted">${LICS[k].desc}</span></td><td>${money(LICS[k].mo)}/server/mo</td><td>${crewToggle(c.lic[k], 'crewLic', k, 'Licence')}</td></tr>`).join('');
  return `<h2>Crew</h2><div class="grid">
    ${crewBox('Junior and senior hires', `<span class="muted">Juniors cost ${pct(RANKS.jr.pay)} of the pay for ${pct(RANKS.jr.fx)} of the effect, seniors ${pct(RANKS.sr.pay)} for ${pct(RANKS.sr.fx)}.</span><table class="kv">${seniority}</table>`)}
    ${crewBox('Pay and turnover', `Odds someone quits in a year: support <b>${odds('support')}</b>, others <b>${odds('sysadmin')}</b>. A quit costs a month of recruiting and the seat stays empty meanwhile.${(S.customers.length > supportCap() * 1.2) ? ' <span class="bad">Overworked support quits more.</span>' : ''}<br>
      Raise on every salary: <b>${pct(c.pay)}</b> ${btn('crewPay', -1, '-', c.pay > 0)} ${btn('crewPay', 1, '+', c.pay < RAISES.at(-1))} (each 1% cuts quits by 5%)<br>
      ${btn('crewBonus', '', `Bonus ${money(payroll() * BONUS.pay)}`, c.bonus <= 0 && payroll() > 0 && S.money >= payroll() * BONUS.pay)} ${c.bonus > 0 ? `<span class="good">halves quits for ${c.bonus} more month(s)</span>` : `halves quits for ${BONUS.months} months`}`)}
    ${crewBox('Training', `<table class="kv">${certs}</table><span class="muted">A certificate adds ${pct(CERTS.sysadmin.fx)} to that job's effect.</span>`)}
    ${crewBox('Night shifts', `${pct(NIGHT.share)} of incidents start at night and last ${NIGHT.slow}x longer unless someone is awake: a NOC operator, an on-call rota or contractor cover${coverNow() ? ' (you are covered)' : ' (you are not covered)'}.<br>
      ${crewToggle(c.oncall, 'crewShift', 'oncall', 'On-call rota')} ${pct(NIGHT.oncall)} of each sysadmin's pay extra<br>
      ${crewToggle(c.sun, 'crewShift', 'sun', 'Follow the sun')} halves every incident. Needs locations in 2 regions (you have ${crewRegions()}) and 2 sysadmins (${S.staff.sysadmin}); ${pct(NIGHT.sun)} of sysadmin and network engineer pay extra${c.sun && !sunOn() ? ' <span class="bad">(not active)</span>' : ''}`)}
    ${crewBox('Contractors', `<span class="muted">Paid by the hour, once. No hiring fee, no salary.</span><table class="kv">${jobs}</table>`)}
    ${crewBox('Managed support', `An outside help desk answers every ticket: <b>${money(mspCost(S.customers.length))}/mo</b> now (${MSP.map(([hi, p], i) => `${money(p)} each ${hi === Infinity ? 'beyond' : `up to ${hi}`}`).join(', ')}).<br>${crewToggle(c.msp, 'crewMsp', '', 'Outsource support')}`)}
    ${crewBox('Office', `<table class="kv">${offices}</table>`)}
    ${crewBox('Software licences', `<table class="kv">${lics}</table><span class="muted">Charged for each of your ${S.servers.length} servers.</span>`)}</div>`;
}
