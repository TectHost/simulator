// More products and operations: dedicated server rental, monitoring tools, SLA stance and regional disasters (logic: js/core/rentals.js, js/core/hazards.js).
// DED: a whole idle server leased to one renter. Price = base + per GB of RAM + per storage tier + a bonus for a CPU score of 90+.
// fill: daily chance of finding a renter (times 0.4 + rep/100); leave: daily chance the renter goes (about 5% a month, a third of game-plan churn).
const DED = { stage: 2, base: 12, perGb: 1.2, tier: 8, fast: 15, fill: .1, leave: .0017 };
// Monitoring: remote console and alerting find faults sooner, so every outage lasts `cut` shorter (diagnosis is most of an outage)
const MONITOR = [
  { name: 'No tools', mo: 0, cut: 0, note: 'A technician drives out to look.' },
  { name: 'IPMI console', mo: 20, cut: .2, note: 'Out-of-band console and power control on every server.' },
  { name: 'Remote KVM + alerts', mo: 80, cut: .35, note: 'KVM over IP, uptime probes and pager alerts.' },
  { name: 'Full monitoring suite', mo: 200, cut: .5, note: 'Metrics, tracing and an on-call rota: faults are found in minutes.' },
];
// Regional disasters: daily chance = the city's `risk` x k (about 6% a year in a risky city). h: hours offline, dmg: share of your own servers' price destroyed.
const DISASTERS = {
  blackout: { name: 'regional grid blackout', h: [12, 36], dmg: 0 },
  flood: { name: 'flood', h: [48, 96], dmg: .15 },
  quake: { name: 'earthquake', h: [72, 168], dmg: .2 },
};
const DISASTER_K = .03, DISASTER_REP = 8;
