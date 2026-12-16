// Crew: seniority, turnover, training, night cover, contractors, outsourced support, offices and licences (logic in js/core/crew.js).
// Seniority: pay and effect against a normal hire. Junior is the cheaper way to scale; senior packs more into each of the few slots.
const RANKS = { jr: { name: 'Junior', pay: .7, fx: .8 }, sr: { name: 'Senior', pay: 1.5, fx: 1.3 } };
// yearly turnover by job (support burns out fastest); a raise or a bonus lowers it
const QUIT = { support: .15, other: .1 };
const RAISES = [0, .05, .1]; // company-wide raise on every salary; each 1% of raise cuts the odds of quitting by 5%
const BONUS = { pay: .25, months: 3, cut: .5 }; // one-off bonus: share of a month's payroll; for this many months the odds are cut in half
// certificates: one-time fee, adds fx to that job's effect
const CERTS = { sysadmin: { name: 'RHCE', cost: 2500, fx: .1 }, neteng: { name: 'CCNA', cost: 1500, fx: .1 } };
// night shifts: share of incidents that start at night, how much longer they last without anyone awake, and what each cover costs
const NIGHT = { share: 1 / 3, slow: 1.5, oncall: .1, sun: .25, sunCut: .5 }; // oncall: share of a sysadmin's pay per sysadmin; sun: share of sysadmin + network engineer pay
// contractors by the hour, for one-off jobs
const JOBS = {
  audit: { name: 'Security audit', h: 12, rate: 120, desc: 'A freelancer finds and fixes the holes: +2 reputation.' },
  cover: { name: 'Week of on-call cover', h: 40, rate: 70, desc: 'A freelancer sits on the pager for 7 days: no night penalty, and counts as one more sysadmin.' },
  fixup: { name: 'Hardware fix-up', h: 20, rate: 80, desc: 'Repairs every broken server you own (parts are extra).' },
};
// managed service provider: $ per customer per month, by band of customers (cheaper per head as you grow)
const MSP = [[100, 8], [300, 6], [Infinity, 4]];
// offices: rent per month, reputation, and how much less staff quit
const OFFICES = [
  { name: 'Home (kitchen table)', mo: 0, rep: 0, stay: 0 },
  { name: 'Coworking desks', mo: 600, rep: 1, stay: .1, stage: 1 },
  { name: 'Small office', mo: 2500, rep: 2, stay: .2, stage: 2 },
];
// software licences, per server per month: sysadmin tools, a Windows option and patching
const LICS = {
  patch: { name: 'Patch management', mo: 5, desc: 'Incidents last 10% fewer hours.' },
  hyper: { name: 'Hypervisor support (Proxmox subscription)', mo: 12, desc: 'Sysadmins do 15% more.' },
  win: { name: 'Windows Server licences', mo: 25, desc: 'A Windows option: +6% sign-ups.' },
};
