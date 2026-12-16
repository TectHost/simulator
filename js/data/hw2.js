// Hardware details: 2U 4-node blade chassis, top-of-rack switches, generator upkeep, RAID rebuilds, cold backup storage. Logic: js/core/hw2.js.
// A 2U chassis holding 4 nodes costs $3,900 (1.3x a 2U server); each node is 0.5U but all four share the PSUs, so faults are likelier and a PSU death has no spare.
CHASSIS['2U4N'] = { name: '2U 4-node chassis (shared PSUs)', cost: 975, u: .5 };
Object.assign(CPUS, {
  xb24: { name: 'Xeon E-2488 (2U4N node)', cores: '8C/16T @ 5.6 GHz', ramType: 'DDR5-4800 ECC', st: 96, w: 95, cost: 600, maxRam: 128, ch: '2U4N', ecc: true },
  eb45: { name: 'EPYC 4584PX (2U4N node)', cores: '16C/32T @ 5.7 GHz', ramType: 'DDR5-5600 ECC', st: 104, w: 120, cost: 700, maxRam: 192, ch: '2U4N', ecc: true },
});
const BLADE_FAIL = 1.5; // faults of a blade node against a standalone server
// Top-of-rack switch per rack, paid over 36 months. fail: chance a rack's switch dies on a day (offline for the day); a redundant pair absorbs it.
const TOR = [{ name: '1G switch', cost: 1500, fail: .0004 }, { name: '10G switch', cost: 4000, fail: .0002 }, { name: 'Redundant 25G pair', cost: 8000, fail: 0 }];
const TOR_MONTHS = 36;
// Diesel for the generators of an N+1 or 2N plant you built: fuel and upkeep ~1.5% of the plant a year. A test costs `test`; with none in
// `grace` days the generator fails to start more and more often (the plant's power cut shrinks by that share), up to `max`.
const GENSET = { fuel: .015, test: 150, grace: 30, fail: .02, perDay: .004, max: .3 };
// Rebuilding a mirror after one drive died: hours by drive, and the chance (for a full day) that the other drive dies meanwhile
const RAID = { hours: { hdd: 24, sata: 6, nvme: 6, gen5: 10 }, second: .06 };
// Cold HDD pool for backups: a third of the price, but a restore is slow, so customers notice (+2 reputation lost)
const COLD = { cost: .35, rep: 2 };
const TB = { hdd: 4, sata: 1.92, nvme: 1.92, gen5: 3.84 }; // drive sizes for $/TB
