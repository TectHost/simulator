// Security incidents (a compromised customer panel) and the rare data breach. Data: SEC in js/data/legal.js.
// 2FA at the panel halves the chance of an incident; a held audit cuts incidents and breaches. Cyber cover (js/core/finance.js) pays part of a breach.
const twofaOn = () => S.stage >= 1 && !!rk().twofa;
const incidentChance = () => SEC.day * (twofaOn() ? 1 - SEC.twofaCut : 1) * (1 - auditCut());
const breachChance = () => SEC.breach / 360 * (1 - auditCut());

// a panel is compromised: reputation drops and a forced password reset day credits customers one day of their bill
function incident() {
  const credit = monthlyRev() / MONTH;
  S.ledger.cost += credit;
  hitRep(SEC.rep, 'A customer panel was compromised and everyone had to reset their password.');
  riskNote(`Panel compromised: forced password reset, customers credited ${money(credit)}.`);
}

// every customer record is lost: SEC.rec dollars each, of which cyber cover pays the share dataLossCut() leaves out
function breach() {
  const n = S.customers.length, full = n * (SEC.rec[0] + Math.random() * (SEC.rec[1] - SEC.rec[0])), pay = Math.round(full * dataLossCut());
  S.money -= pay; pop(-pay);
  hitRep(10 * dataLossCut(), 'Data breach: customer records leaked.');
  for (const l of S.locs) lostAt(l, SEC.leave * dataLossCut(), 'the data breach');
  riskNote(`Data breach: ${n} customer records leaked, you paid ${money(pay)}${S.cyber ? ` (cyber cover took ${money(full - pay)})` : ''}.`);
  mail('Security', 'Data breach', `Someone got into your customer database.\n\n${n} customer records leaked, which costs ${money(full)}.${S.cyber ? ` Cyber cover paid ${money(full - pay)} of it.` : ' You have no cyber cover, so you pay all of it.'}`, null, 'legal');
}

function secDaily() {
  if (S.stage < 1 || S.customers.length < SEC.min) return;
  if (Math.random() < incidentChance()) incident();
  if (Math.random() < breachChance()) breach();
}
A.twofa = () => { if (S.stage >= 1) rk().twofa = !rk().twofa; };
