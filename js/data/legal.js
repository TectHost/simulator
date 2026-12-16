// Legal and compliance, audits, security incidents, owner time, alert rules and two more managers.
// Logic: js/core/legal.js, security.js, owner.js, agents.js. UI: js/ui/legal.js, owner.js. State lives in S.risk (defaults in rk()).
// Legal events: from LEGAL.from customers a month has (customers - from) / per chances of a notice (at most cap); a lawyer cuts what it costs.
const LEGAL = { from: 40, per: 3000, cap: .25, dmca: [2000, 10000], gdpr: [1000, 6000],
  tiers: [{ name: 'No lawyer', mo: 0, cut: 0 }, { name: 'Lawyer on call', mo: 500, cut: .5, stage: 1 },
    { name: 'Law firm on retainer', mo: 1500, cut: .65, stage: 2 }, { name: 'General counsel', mo: 3000, cut: .8, stage: 3 }] };
// audits: paid up front, take `months` to finish, then cost AUDIT.keep of their price each year. rep: reputation target; cuts: incident and breach chance
const AUDITS = { soc2: { name: 'SOC 2', cost: 20000, months: 6, rep: 2, stage: 2 }, iso: { name: 'ISO 27001', cost: 60000, months: 12, rep: 3, stage: 3 } };
const AUDIT = { keep: .2, premium: 1.15, cut: .35 };
// security: a compromised panel (per day, from `min` customers); 2FA is an add-on; a data breach is rare and priced per customer record
const SEC = { twofa: 50, day: .0025, min: 10, twofaCut: .5, rep: 5, breach: .005, rec: [50, 200], leave: .15 };
// owner time: hours a month you can work, what each action costs, and what working too much does to your reputation
const OWNER_TIME = { base: 120, perStaff: 6, own: .4, repPer: 20, repMax: 8 };
const ACT_HRS = { open: 12, build: 3, rent: 1, resell: 1, drop: 1, cable: 8, tr: 1, hire: 4, fire: 3, plan: 1, price: .25, match: .25, mkt: 2, ddos: 2, backups: 1, panel: 2,
  borrow: 2, domain: 3, stage: 6, accept: 3, haggle: 1, decline: .5, rack: 1, insure: 1 };
// pausing the game on a warning (S.risk.alert[key]); all off by default
const ALERTS = { outage: 'A location goes offline', ddos: 'A DDoS attack knocks a location offline', cash: 'The month would end with negative cash' };
// how many customers the marketing manager's estimates assume, and the buyer's cap per day
const AGENT = { signups: 720, builds: 3 };
Object.assign(STAFF, {
  mktmgr: { name: 'Marketing manager', mo: 3500, max: 1, stage: 1, desc: 'On the first day of each month, switches off ad channels that cost more per sign-up than you allow and switches on the cheapest ones that do not, within the monthly budget you set.' },
  buyer: { name: 'Procurement agent', mo: 3000, max: 1, stage: 2, desc: 'Builds servers with the Servers builder settings, but only while the hardware index is low and a plan you sell runs short of room. Uses the normal build action and your monthly budget.' },
});
// clients that only sign with a certified host (js/core/legal.js: clientKinds). Schools used to be open to everyone.
CLIENT_KINDS.find(k => k.kind === 'School district').cert = 1;
CLIENT_KINDS.push({ kind: 'Enterprise', suffix: ['Corp', 'Systems', 'Group'], cats: ['std', 'mod'], ram: [96, 320], cert: 1, about: 'a company running Minecraft for team events and training, and its security team wants an audit report' });
