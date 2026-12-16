// Company > Risk and legal: lawyer, audits, security, owner hours and alert rules (cards for the last two: js/ui/owner.js).
function lawyerCard() {
  const t = lawyer(), tiers = LEGAL.tiers.map((x, i) => {
    const lock = (x.stage ?? 0) > S.stage;
    return `<div class="tier ${x === t ? 'cur' : ''}"><b>${x.name}</b> <span class="muted">${x.mo ? `${money(x.mo)}/mo · pays ${pct(x.cut)} of a fine` : 'free · you pay every fine'}</span><br>
      ${x === t ? tag('Active', 'ok') : btn('lawyer', i, lock ? `Needs ${STAGES[x.stage].name}` : 'Switch', !lock)}</div>`;
  }).join('');
  const last = rk().hist.filter(h => /DMCA|GDPR/.test(h.msg))[0];
  return `<div class="card"><h3>Legal and compliance</h3>From ${LEGAL.from} customers, DMCA takedown notices and GDPR complaints reach you now and then. A fine costs ${money(LEGAL.dmca[0])} to ${money(LEGAL.dmca[1])}.
    ${tiers}${last ? `<p class="muted">Last: day ${last.d}, ${last.msg}</p>` : ''}</div>`;
}
function auditCard() {
  const rows = cheapest(Object.entries(AUDITS), ([, a]) => a.cost).map(([id, a]) => {
    const r = rk().aud[id], lock = a.stage > S.stage;
    return `<div class="tier ${r?.done ? 'cur' : ''}"><b>${a.name}</b> <span class="muted">${money(a.cost)} up front · ${a.months} months · ${money(a.cost * AUDIT.keep / 12)}/mo to keep · +${a.rep} reputation</span><br>
      ${r?.done ? tag('Certified', 'ok') : r ? `<span class="muted">Audit running, done on day ${r.start + a.months * MONTH}</span>` : btn('audit', id, lock ? `Needs ${STAGES[a.stage].name}` : `Start for ${money(a.cost)}`, !lock && S.money >= a.cost, 'primary')}</div>`;
  }).join('');
  return `<div class="card"><h3>Security audits</h3>One report opens school districts and enterprises (${pct(AUDIT.premium - 1)} above market price), cuts panel incidents and breaches by ${pct(AUDIT.cut)} and lifts reputation.${rows}</div>`;
}
function securityCard() {
  const last = rk().hist.filter(h => /Panel|breach/.test(h.msg)).slice(0, 3).map(h => `<div class="muted">Day ${h.d}: ${h.msg}</div>`).join('');
  return `<div class="card"><h3>Security</h3>A customer panel is compromised about ${(incidentChance() * 360).toFixed(1)} times a year: reputation -${SEC.rep} and one day of bills credited.
    A data breach (${pct(SEC.breach)} a year) costs ${money(SEC.rec[0])} to ${money(SEC.rec[1])} per customer record; cyber cover pays half.<br>
    ${S.stage < 1 ? '<span class="muted">Needs Rented Dedicated</span>' : btn('twofa', '', rk().twofa ? `2FA at the panel · on (${money(SEC.twofa)}/mo) · stop` : `Add 2FA at the panel (${money(SEC.twofa)}/mo, halves incidents)`, true, rk().twofa ? 'on' : '')}<br>
    Cyber cover: ${S.cyber ? 'on' : 'off'}. See Finance.${last}</div>`;
}
const insureCard = () => `<div class="card"><h3>Equipment insurance</h3>${pct(INSURANCE.rate * 12)} of your servers' price a year (${money(monthlyIns())}/mo now). Pays ${pct(INSURANCE.cover)} of a repair above ${money(INSURANCE.deductible)}; no cover under warranty.<br><br>${S.stage >= INSURANCE.stage ? btn('insure', '', S.insured ? 'Insured · cancel' : 'Insure', true, S.insured ? 'on' : '') : `<span class="muted">Needs ${STAGES[INSURANCE.stage].name}</span>`}</div>`;
VIEWS.legal = function () {
  return `<h2>Law and security</h2><div class="grid">${lawyerCard()}${auditCard()}${securityCard()}</div>
    <h2>Cover</h2><div class="grid">${riskCard()}${insureCard()}</div>
    <h2>Running the company</h2><div class="grid">${hoursCard()}${alertCard()}</div>`; // js/ui/owner.js
};
