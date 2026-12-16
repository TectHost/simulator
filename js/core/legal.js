// Legal and compliance (lawyer retainer, DMCA and GDPR notices) and security audits. Data: js/data/legal.js. State: S.risk.
// Everything defaults safely for older saves: rk() creates the record the first time it is read.
const rk = () => S.risk ??= { lawyer: 0, aud: {}, twofa: false, hrs: 0, hm: 0, alert: {}, hist: [], tlog: [] };
Object.assign(MAIL_KINDS, { legal: 'Legal notices, audits and security incidents' });

const lawyer = () => LEGAL.tiers[Math.min(rk().lawyer, LEGAL.tiers.length - 1)];
const held = id => !!rk().aud[id]?.done;
const certified = () => Object.keys(AUDITS).some(held);
const auditRep = () => sum(Object.keys(AUDITS).filter(held), id => AUDITS[id].rep);
const auditCut = () => certified() ? AUDIT.cut : 0;
// clients that need a certified host (schools and enterprises) only write to you once you hold an audit report
const clientKinds = () => CLIENT_KINDS.filter(k => !k.cert || certified());
// lawyer, upkeep of the audits you hold (AUDIT.keep of their price a year) and the 2FA add-on
const riskCosts = () => ({ Legal: S.stage >= 1 ? lawyer().mo : 0, Audits: sum(Object.keys(AUDITS).filter(held), id => AUDITS[id].cost * AUDIT.keep / 12), 'Security tools': S.stage >= 1 && rk().twofa ? SEC.twofa : 0 });

// the last events shown on the Risk page; msg is plain text
function riskNote(msg, bad = true) {
  log(`<span class="${bad ? 'bad' : 'good'}">${msg}</span>`);
  const h = rk().hist; h.unshift({ d: day(), msg }); h.length = Math.min(h.length, 8);
}

// a notice reaches you with (customers - from) / per chances a month, at most cap; a lawyer pays most of the fine
function legalDaily() {
  const n = S.customers.length;
  if (S.stage < 1 || Math.random() >= clamp((n - LEGAL.from) / LEGAL.per, 0, LEGAL.cap) / MONTH) return;
  const eu = S.customers.filter(c => c.reg === 'EU').length / n, gdpr = Math.random() < eu / 2, r = gdpr ? LEGAL.gdpr : LEGAL.dmca, t = lawyer();
  const fine = Math.round((r[0] + Math.random() * (r[1] - r[0])) / 100) * 100, pay = Math.round(fine * (1 - t.cut));
  S.money -= pay; pop(-pay);
  const what = gdpr ? 'GDPR complaint' : 'DMCA takedown notice';
  riskNote(`${what}: ${t.cut ? `your ${t.name.toLowerCase()} settled it for ${money(pay)}` : `nobody answered in time, fine ${money(pay)}`}.`, !t.cut);
  mail('Legal', what, `${gdpr ? 'A customer in the EU says you kept their data without a legal basis.' : 'A rights holder says a customer server hosts copied material.'}\n\n${t.cut
    ? `${t.name} handled it. You paid ${money(pay)} instead of ${money(fine)}.` : `You have no lawyer, so nobody answered in time. The fine is ${money(pay)}. A lawyer on retainer would have cut it.`}`, null, 'legal');
}

// an audit takes AUDITS.months to finish; the report then lifts reputation and opens the client kinds that need one
function auditDaily() {
  for (const [id, a] of Object.entries(rk().aud)) {
    if (a.done || day() < a.start + AUDITS[id].months * MONTH) continue;
    a.done = true;
    riskNote(`${AUDITS[id].name} audit passed. Schools and enterprises now write to you, and reputation rises.`, false);
    mail('Auditor', `${AUDITS[id].name} report`, `Your ${AUDITS[id].name} audit is complete and you passed.\n\nIt costs ${money(AUDITS[id].cost * AUDIT.keep)} a year to keep.`, null, 'legal');
  }
}

Object.assign(A, {
  lawyer(i) { const t = LEGAL.tiers[+i]; if (t && (t.stage ?? 0) <= S.stage) rk().lawyer = +i; },
  audit(id) {
    const a = AUDITS[id];
    if (!a || a.stage > S.stage || rk().aud[id] || S.money < a.cost) return;
    S.money -= a.cost; pop(-a.cost); rk().aud[id] = { start: day(), done: false };
    log(`Started a ${a.name} audit: ${a.months} months.`);
  },
});
