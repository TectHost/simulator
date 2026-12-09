// Everything you can host customers on: reseller slices, rented machines, and parts for your own servers.
// Prices are rough late-2026 street prices in USD; purchases also follow the market's hardware index.
const GBPS_PER_GB = 0.001; // ~1 Mbps of 95th-percentile traffic per GB of hosted RAM
// daily chance an owned server needs a hardware fix: ~8%/year, in line with fleet studies (Backblaze, Google, Microsoft).
// ECC halves it, used hardware doubles it; rented: half, the provider pays. Most faults are one drive of a mirror, which costs no downtime.
const FAIL = .08 / 365;
// rented/reseller prices follow local cost of business: 0.6 + 0.4 x city space index
const localMult = c => .6 + .4 * c.rent;

// enterprise SSDs ~$0.50-0.60/GB after the 2026 NAND shortage (TrendForce: +80% in Q1, +15-20% in Q4)
const STORAGE = {
  hdd: { name: 'Seagate Exos 7E10 4TB', kind: 'HDD', tier: 0, cost: 140 },
  sata: { name: 'Samsung PM893 1.92TB', kind: 'SATA SSD', tier: 1, cost: 800 },
  nvme: { name: 'Samsung PM9A3 1.92TB', kind: 'NVMe', tier: 2, cost: 1000 },
  gen5: { name: 'Micron 9550 3.84TB', kind: 'Gen5 NVMe', tier: 3, cost: 2300 },
};
// Budget, Standard and Premium are exclusive grades: every server sells to exactly one of them (storage + CPU score).
// Bedrock, Modded and Networks overlap with them.
const GRADES = ['bud', 'std', 'pre'];
const grade = s => STORAGE[s.sto].tier >= 2 && s.st >= 95 ? 'pre' : STORAGE[s.sto].tier >= 1 && s.st >= 75 ? 'std' : 'bud';

// Reseller: you rent RAM slices of an upstream host's node. st: single-thread score (Minecraft loves single-thread speed)
// Each city has its own upstream hosts: big hubs get new hardware, small markets old or mid-range nodes.
// hub: minimum number of datacenters in the city for that node to be sold there; perGb: base $/GB/mo before local costs
const RESELL_NODES = [
  { id: 'xe26', cpu: 'Xeon E5-2680 v2', cores: '10C/20T @ 3.6 GHz', st: 45, ramType: 'DDR3-1600 ECC', sto: 'hdd', perGb: .6, hub: 0, note: 'Decade-old, HDD storage' },
  { id: 'xe23', cpu: 'Xeon E3-1240 v3', cores: '4C/8T @ 3.8 GHz', st: 52, ramType: 'DDR3-1600 ECC', sto: 'hdd', perGb: .55, hub: 0, note: 'Ancient, rock-bottom price' },
  { id: 'i87', cpu: 'Core i7-8700', cores: '6C/12T @ 4.6 GHz', st: 72, ramType: 'DDR4-2666', sto: 'sata', perGb: .8, hub: 0, note: 'Old desktop chip, SSD' },
  { id: 'r36', cpu: 'Ryzen 5 3600', cores: '6C/12T @ 4.2 GHz', st: 82, ramType: 'DDR4-3200', sto: 'sata', perGb: 1.05, hub: 0, note: 'Cheapest Standard node' },
  { id: 'x23', cpu: 'Xeon E-2388G', cores: '8C/16T @ 5.1 GHz', st: 85, ramType: 'DDR4-3200 ECC', sto: 'nvme', perGb: 1.15, hub: 1, note: 'ECC, steady' },
  { id: 'e74', cpu: 'EPYC 7443P', cores: '24C/48T @ 4.0 GHz', st: 75, ramType: 'DDR4-3200 ECC', sto: 'nvme', perGb: 1, hub: 1, note: 'Many cores, slow per core' },
  { id: 'r77', cpu: 'Ryzen 7 7700', cores: '8C/16T @ 5.3 GHz', st: 95, ramType: 'DDR5-4800', sto: 'nvme', perGb: 1.45, hub: 2, note: 'Cheapest Premium node' },
  { id: 'e45', cpu: 'EPYC 4584PX', cores: '16C/32T @ 5.7 GHz', st: 104, ramType: 'DDR5-5600 ECC', sto: 'gen5', perGb: 1.9, hub: 6, note: 'X3D cache + ECC' },
  { id: 'xe5', cpu: 'Xeon E5-2690 v4', cores: '14C/28T @ 3.5 GHz', st: 60, ramType: 'DDR4-2400 ECC', sto: 'sata', perGb: .9, hub: 0, note: 'Old but cheap' },
  { id: 'r39', cpu: 'Ryzen 9 3900X', cores: '12C/24T @ 4.6 GHz', st: 78, ramType: 'DDR4-3200', sto: 'sata', perGb: 1, hub: 0, note: 'Common budget game node' },
  { id: 'r59', cpu: 'Ryzen 9 5900X', cores: '12C/24T @ 4.8 GHz', st: 88, ramType: 'DDR4-3200', sto: 'nvme', perGb: 1.2, hub: 2, note: 'Solid all-rounder' },
  { id: 'r79', cpu: 'Ryzen 7 5800X3D', cores: '8C/16T @ 4.5 GHz', st: 92, ramType: 'DDR4-3600', sto: 'nvme', perGb: 1.35, hub: 3, note: 'Big cache, modpack-friendly' },
  { id: 'e44', cpu: 'EPYC 4464P', cores: '12C/24T @ 5.4 GHz', st: 97, ramType: 'DDR5-5200 ECC', sto: 'nvme', perGb: 1.6, hub: 4, note: 'Server-grade Zen 4, ECC' },
  { id: 'i14', cpu: 'Core i9-14900K', cores: '24C/32T @ 6.0 GHz', st: 101, ramType: 'DDR5-5600', sto: 'nvme', perGb: 1.55, hub: 5, note: 'Fast but power-hungry' },
  { id: 'r7d', cpu: 'Ryzen 9 7950X3D', cores: '16C/32T @ 5.7 GHz', st: 103, ramType: 'DDR5-5200', sto: 'nvme', perGb: 1.7, hub: 4, note: 'Premium-capable' },
  { id: 'r99', cpu: 'Ryzen 9 9950X', cores: '16C/32T @ 5.7 GHz', st: 110, ramType: 'DDR5-5600', sto: 'gen5', perGb: 2, hub: 7, note: 'Newest gen, Gen5 NVMe' },
];
const RESELL_SIZES = [4, 8, 16, 32, 64];
const RESELL_SHORTAGE = { DDR3: 1, DDR4: 1.1, DDR5: 1.2 }; // upstream price rises from the 2026 DRAM shortage
const UPSTREAMS = ['ByteBarn', 'NodeCrate', 'RackRiver', 'CoreLease', 'HostLoft', 'SlabCloud', 'PixelRack', 'Ironclad Hosting', 'BlueKelp', 'VoltNode'];

// add the first item of every grade the list is missing (so each building can sell to Budget, Standard and Premium if the city can)
// then trim back to max, dropping from the end only items whose grade is still covered
function withGrades(on, all, max) {
  const out = [...on, ...GRADES.filter(g => !on.some(x => grade(x) === g)).map(g => all.find(x => grade(x) === g)).filter(Boolean)];
  while (out.length > max) out.splice(out.findLastIndex(x => out.filter(y => grade(y) === grade(x)).length > 1), 1);
  return out;
}
// per city: 6 nodes in small markets, up to 10 in big hubs, at least one per grade the market supports;
// price = perGb x local cost x import duties x a stable +-12%
const RESELL_BY_CITY = {};
for (const c of CITIES) {
  const hub = facilitiesIn(c.id).length - 2; // operator datacenters in the city (not the local colo or your own)
  const n = hub >= 7 ? 10 : hub >= 3 ? 8 : 6;
  // favour the newest hardware the market supports, with a stable random mix
  const ok = RESELL_NODES.filter(x => x.hub <= hub).sort((a, b) => b.hub + hash01(c.id + b.id) * 4 - a.hub - hash01(c.id + a.id) * 4);
  RESELL_BY_CITY[c.id] = withGrades(ok.slice(0, n), ok, n).map(x => {
    const r = hash01(x.id + c.id), perGb = x.perGb * RESELL_SHORTAGE[x.ramType.slice(0, 4)] * localMult(c) * (c.imp ?? 1) * (.88 + r * .24);
    const by = UPSTREAMS[Math.floor(hash01(c.id + x.cpu) * UPSTREAMS.length)];
    return { ...x, by, perGb, sizes: RESELL_SIZES.filter(gb => gb <= (hub >= 2 ? 64 : 32)).map(gb => ({
      id: `${c.id}-${x.id}-${gb}`, city: c.id, name: `${x.cpu} slice ${gb} GB`, ram: gb, st: x.st, sto: x.sto,
      mo: perGb * gb * (gb >= 32 ? .92 : 1), // bulk slices are a little cheaper
      cpuName: x.cpu, cores: x.cores + ' shared', ramType: x.ramType, disks: `shared ${STORAGE[x.sto].name} ${STORAGE[x.sto].kind}`, by,
    })) };
  });
}
const RESELL = Object.values(RESELL_BY_CITY).flat().flatMap(x => x.sizes);

// $/GB/mo hosts added for the 2026 DRAM shortage, by memory generation
const RAM_SURCHARGE = { DDR3: 0, DDR4: .15, DDR5: .3 };
// up: setup fee; mo: pre-shortage list price, the surcharge is added below
const RENTED = [
  { id: 'e3', cpuName: 'Xeon E3-1270 v6', cores: '4C/8T @ 4.2 GHz', ram: 32, ramType: 'DDR4-2400 ECC', st: 70, sto: 'hdd', mo: 40, up: 0 },
  { id: 'x2', cpuName: '2x Xeon E5-2680 v4', cores: '28C/56T @ 3.3 GHz', ram: 128, ramType: 'DDR4-2400 ECC', st: 55, sto: 'hdd', mo: 70, up: 0 },
  { id: 'xs', cpuName: 'Xeon Silver 4314', cores: '16C/32T @ 3.4 GHz', ram: 128, ramType: 'DDR4-3200 ECC', st: 60, sto: 'sata', mo: 95, up: 80 },
  { id: 'x22', cpuName: 'Xeon E-2236', cores: '6C/12T @ 4.8 GHz', ram: 32, ramType: 'DDR4-2666 ECC', st: 80, sto: 'sata', mo: 50, up: 30 },
  { id: 'x23', cpuName: 'Xeon E-2388G', cores: '8C/16T @ 5.1 GHz', ram: 64, ramType: 'DDR4-3200 ECC', st: 85, sto: 'nvme', mo: 75, up: 50 },
  { id: 'r57', cpuName: 'Ryzen 7 5700X', cores: '8C/16T @ 4.6 GHz', ram: 64, ramType: 'DDR4-3200', st: 86, sto: 'nvme', mo: 60, up: 50 },
  { id: 'r59', cpuName: 'Ryzen 9 5950X', cores: '16C/32T @ 4.9 GHz', ram: 128, ramType: 'DDR4-3200', st: 90, sto: 'nvme', mo: 95, up: 60 },
  { id: 'x24', cpuName: 'Xeon E-2488', cores: '8C/16T @ 5.6 GHz', ram: 64, ramType: 'DDR5-4800 ECC', st: 96, sto: 'nvme', mo: 95, up: 80 },
  { id: 'e46', cpuName: 'EPYC 4464P', cores: '12C/24T @ 5.4 GHz', ram: 128, ramType: 'DDR5-5200 ECC', st: 97, sto: 'nvme', mo: 140, up: 100 },
  { id: 'e45', cpuName: 'EPYC 4584PX', cores: '16C/32T @ 5.7 GHz', ram: 192, ramType: 'DDR5-5600 ECC', st: 104, sto: 'gen5', mo: 210, up: 120 },
  { id: 'e93', cpuName: 'EPYC 9354P', cores: '32C/64T @ 3.8 GHz', ram: 384, ramType: 'DDR5-4800 ECC', st: 80, sto: 'nvme', mo: 420, up: 200 },
  { id: 'r5', cpuName: 'Ryzen 5 3600', cores: '6C/12T @ 4.2 GHz', ram: 64, ramType: 'DDR4-2666', st: 82, sto: 'sata', mo: 55, up: 40 },
  { id: 'r7', cpuName: 'Ryzen 7 7700', cores: '8C/16T @ 5.3 GHz', ram: 64, ramType: 'DDR5-4800', st: 95, sto: 'nvme', mo: 70, up: 80 },
  { id: 'i9', cpuName: 'Core i9-13900', cores: '24C/32T @ 5.6 GHz', ram: 64, ramType: 'DDR5-4800', st: 98, sto: 'nvme', mo: 90, up: 90 },
  { id: 'r9', cpuName: 'Ryzen 9 7950X', cores: '16C/32T @ 5.7 GHz', ram: 128, ramType: 'DDR5-4800', st: 100, sto: 'nvme', mo: 130, up: 100 },
  { id: 'r99', cpuName: 'Ryzen 9 9950X', cores: '16C/32T @ 5.7 GHz', ram: 192, ramType: 'DDR5-5600', st: 110, sto: 'gen5', mo: 190, up: 120 },
  { id: 'ep', cpuName: 'EPYC 7443P', cores: '24C/48T @ 4.0 GHz', ram: 256, ramType: 'DDR4-3200 ECC', st: 75, sto: 'nvme', mo: 220, up: 150 },
  { id: 'ep2', cpuName: '2x EPYC 7543', cores: '64C/128T @ 3.7 GHz', ram: 512, ramType: 'DDR4-3200 ECC', st: 78, sto: 'nvme', mo: 480, up: 200 },
].map(r => ({ ...r, mo: Math.round(r.mo + r.ram * RAM_SURCHARGE[r.ramType.slice(0, 4)]), disks: `2x ${STORAGE[r.sto].name} ${STORAGE[r.sto].kind}` }));

// parts for servers you own (Colocation stage+). ch: chassis, w: CPU watts
const CPUS = {
  r5x: { name: 'Ryzen 5 7600X', cores: '6C/12T @ 5.3 GHz', ramType: 'DDR5-5200', st: 95, w: 105, cost: 200, maxRam: 128, ch: '1U' },
  xe24: { name: 'Xeon E-2488', cores: '8C/16T @ 5.6 GHz', ramType: 'DDR5-4800 ECC', st: 96, w: 95, cost: 600, maxRam: 128, ch: '1U', ecc: true },
  r93d: { name: 'Ryzen 9 9950X3D', cores: '16C/32T @ 5.7 GHz', ramType: 'DDR5-5600', st: 112, w: 170, cost: 700, maxRam: 192, ch: '1U' },
  e45: { name: 'EPYC 4584PX', cores: '16C/32T @ 5.7 GHz', ramType: 'DDR5-5600 ECC', st: 104, w: 120, cost: 700, maxRam: 192, ch: '1U', ecc: true },
  xs4: { name: 'Xeon Silver 4510', cores: '12C/24T @ 4.1 GHz', ramType: 'DDR5-4400 RDIMM', st: 72, w: 150, cost: 900, maxRam: 512, ch: '1U', ecc: true },
  e91: { name: 'EPYC 9124', cores: '16C/32T @ 3.7 GHz', ramType: 'DDR5-4800 RDIMM', st: 80, w: 200, cost: 1100, maxRam: 768, ch: '1U', ecc: true },
  e9f: { name: 'EPYC 9175F', cores: '16C/32T @ 5.0 GHz', ramType: 'DDR5-6000 RDIMM', st: 96, w: 320, cost: 4200, maxRam: 1536, ch: '2U', ecc: true },
  x8: { name: 'Xeon Platinum 8580', cores: '60C/120T @ 4.0 GHz', ramType: 'DDR5-5600 RDIMM', st: 72, w: 350, cost: 10000, maxRam: 2048, ch: '2U', ecc: true, stage: 3 },
  r7x: { name: 'Ryzen 7 7700X', cores: '8C/16T @ 5.4 GHz', ramType: 'DDR5-5200', st: 95, w: 105, cost: 250, maxRam: 128, ch: '1U' },
  r9x: { name: 'Ryzen 9 7950X', cores: '16C/32T @ 5.7 GHz', ramType: 'DDR5-5200', st: 100, w: 170, cost: 480, maxRam: 192, ch: '1U' },
  r99x: { name: 'Ryzen 9 9950X', cores: '16C/32T @ 5.7 GHz', ramType: 'DDR5-5600', st: 110, w: 170, cost: 580, maxRam: 192, ch: '1U' },
  e4: { name: 'EPYC 4564P', cores: '16C/32T @ 5.7 GHz', ramType: 'DDR5-5200 ECC', st: 100, w: 170, cost: 700, maxRam: 192, ch: '1U', ecc: true },
  x6: { name: 'Xeon Gold 6430', cores: '32C/64T @ 3.4 GHz', ramType: 'DDR5-4400 RDIMM', st: 70, w: 270, cost: 2100, maxRam: 1024, ch: '2U', ecc: true },
  e9: { name: 'EPYC 9454', cores: '48C/96T @ 3.8 GHz', ramType: 'DDR5-4800 RDIMM', st: 78, w: 290, cost: 4500, maxRam: 1536, ch: '2U', ecc: true },
  e96: { name: 'EPYC 9654', cores: '96C/192T @ 3.7 GHz', ramType: 'DDR5-4800 RDIMM', st: 80, w: 360, cost: 8000, maxRam: 3072, ch: '2U', ecc: true, stage: 3 },
};
// barebone: chassis + motherboard + PSUs
const CHASSIS = { '1U': { name: '1U barebone (Supermicro-class)', cost: 900, u: 1 }, '2U': { name: '2U dual-PSU barebone', cost: 3000, u: 2 } };
// Moving an owned server between locations (js/ui/inventory.js). Air/express freight for a boxed server (1U ~16 kg, 2U ~28 kg): about $2/kg in town, +$1.1 per kg per 1,000 km.
// handling = crating plus remote hands at both sites (~30 min each at $150/h). insure = share of the server's price. route = real path over great-circle distance.
const SHIP = { handling: 150, perKg: 2, perKgKm: .0011, insure: .01, route: 1.2, kgBase: 4, kgPerU: 12 };
const RAM_STEPS = [32, 64, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048, 3072];
// $ per GB, Dec 2026 DRAM shortage: cheapest DDR5 kits ~$13.5/GB; 64 GB DDR5 RDIMM $1,500 on contract, ~$3,000 spot (Sep 2026)
const RAM_PRICE = 15, ECC_PRICE = 45;
const DRIVES = 2; // mirrored drives per server

// Hardware faults (sim: hwFault in js/core/repair.js). w: relative chance, cost(s): parts + remote hands before the hardware index,
// days: downtime while it is fixed, spare(s): a redundant part takes over (no downtime), data: the server's data is gone (backups restore it),
// fix: chance a seller's broken server with this fault can be repaired
// w follows real replacement shares: drives most, then RAM, PSUs and fans; boards rare, CPUs almost never; both drives of a mirror at once is rare
const FAULTS = {
  drive: { name: 'One mirrored drive failed', w: 8, cost: s => STORAGE[s.sto].cost + 50, days: 0, fix: .95 },
  fan: { name: 'Fan failed', w: 2, cost: () => 60, days: 0, fix: .95 },
  psu: { name: 'Power supply died', w: 2, cost: () => 250, days: 1, spare: s => CPUS[s.cpu]?.ch === '2U', fix: .9 },
  ram: { name: 'RAM stick failed', w: 2, cost: s => 16 * (CPUS[s.cpu]?.ecc ? ECC_PRICE : RAM_PRICE) + 100, days: 1, fix: .8 },
  disk: { name: 'Both mirrored drives failed', w: .3, cost: s => STORAGE[s.sto].cost * DRIVES + 100, days: 1, data: true, fix: .75 },
  board: { name: 'Motherboard failed', w: .6, cost: s => CHASSIS[CPUS[s.cpu]?.ch ?? '1U'].cost * .6, days: 2, fix: .55 },
  cpu: { name: 'CPU died', w: .1, cost: s => (CPUS[s.cpu]?.cost ?? 300) + 100, days: 3, fix: .4 },
};
// BidBay, the used-hardware marketplace (Colocation stage+): working servers at 45-65% of new, broken ones at 12-30%.
// doa: chance a "working" server arrives dead, + 1% per seller rating point under 100. New listings every week.
const USED = { n: 8, every: 7, used: [.45, .65], broken: [.12, .3], doa: .03, scrap: .1, maxRam: 256,
  sellers: ['rackflipper', 'dc_liquidations', 'homelab_hank', 'serverbarn', 'byte_reseller', 'colo_clearout', 'mr_epyc', 'pixelparts'] };

// ---- offers per building ----
// Upstream hosts and dedicated providers rack their gear in some buildings, not all: carrier hotels host the most,
// budget colos the fewest. Same gear costs a little more or less per building. Stable per building (hash), so nothing flickers.
const HOSTS = { budget: .5, green: .55, hotel: .8, own: .9, max: 10 }; // chance a given node or model is offered per building type; max offers of each kind
const dcMult = (fid, key) => .92 + hash01(fid + '$' + key) * .16;
// items offered at building fid; never fewer than min (the ones with the luckiest hash fill up)
function atSite(fid, items, key, min) {
  const h = x => hash01(fid + ':' + key(x)), p = HOSTS[FAC[fid].type], byLuck = [...items].sort((a, b) => h(a) - h(b));
  const on = byLuck.filter(x => h(x) < p).slice(0, HOSTS.max);
  return withGrades(on.length >= min ? on : byLuck.slice(0, min), byLuck, HOSTS.max);
}
const resellNodesAt = l => atSite(l.fac, RESELL_BY_CITY[l.city], n => n.id, 6).map(n => {
  const m = dcMult(l.fac, n.id);
  return { ...n, perGb: n.perGb * m, sizes: n.sizes.map(r => ({ ...r, mo: r.mo * m })) };
});
const resellAt = l => resellNodesAt(l).flatMap(n => n.sizes);
const rentedAt = l => atSite(l.fac, RENTED, r => r.id, 6).map(r => ({ ...r, mo: r.mo * localMult(CITIES.find(c => c.id === l.city)) * dcMult(l.fac, r.id) }));
