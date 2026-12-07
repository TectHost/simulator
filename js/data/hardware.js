// Everything you can host customers on: reseller slices, rented machines, and parts for your own servers.
// Prices are rough late-2026 street prices in USD; purchases also follow the market's hardware index.
const GBPS_PER_GB = 0.001; // ~1 Mbps of 95th-percentile traffic per GB of hosted RAM
const FAIL = 0.003; // daily failure chance of an owned server (ECC halves it)
const REPAIR = 400; // parts + remote hands
// rented/reseller prices follow local cost of business: 0.6 + 0.4 x city space index
const localMult = c => .6 + .4 * c.rent;

const STORAGE = {
  hdd: { name: 'Seagate Exos 7E10 4TB', kind: 'HDD', tier: 0, cost: 110 },
  sata: { name: 'Samsung PM893 1.92TB', kind: 'SATA SSD', tier: 1, cost: 190 },
  nvme: { name: 'Samsung PM9A3 1.92TB', kind: 'NVMe', tier: 2, cost: 280 },
  gen5: { name: 'Micron 9550 3.84TB', kind: 'Gen5 NVMe', tier: 3, cost: 650 },
};

// Reseller: you rent RAM slices of an upstream host's node. st: single-thread score (Minecraft loves single-thread speed)
// Each city has its own upstream hosts: big hubs get new hardware, small markets old or mid-range nodes.
// hub: minimum number of datacenters in the city for that node to be sold there; perGb: base $/GB/mo before local costs
const RESELL_NODES = [
  { id: 'xe26', cpu: 'Xeon E5-2680 v2', cores: '10C/20T @ 3.6 GHz', st: 45, ramType: 'DDR3-1600 ECC', sto: 'hdd', perGb: .6, hub: 0, note: 'Decade-old, HDD storage' },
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
const UPSTREAMS = ['ByteBarn', 'NodeCrate', 'RackRiver', 'CoreLease', 'HostLoft', 'SlabCloud', 'PixelRack', 'Ironclad Hosting', 'BlueKelp', 'VoltNode'];

// per city: 2 nodes in small markets, up to 4 in big hubs; price = perGb x local cost x import duties x a stable +-12%
const RESELL_BY_CITY = {};
for (const c of CITIES) {
  const hub = facilitiesIn(c.id).length - 2; // operator datacenters in the city (not the local colo or your own)
  const n = hub >= 7 ? 4 : hub >= 3 ? 3 : 2;
  // one old budget node everywhere, the rest favour the newest hardware the market supports (with a stable random mix)
  const old = RESELL_NODES.filter(x => x.hub === 0), budget = old[Math.floor(hash01(c.id + 'old') * old.length)];
  const rest = RESELL_NODES.filter(x => x !== budget && x.hub <= hub).sort((a, b) => b.hub + hash01(c.id + b.id) * 3 - a.hub - hash01(c.id + a.id) * 3);
  RESELL_BY_CITY[c.id] = [budget, ...rest.slice(0, n - 1)].map(x => {
    const r = hash01(x.id + c.id), perGb = x.perGb * localMult(c) * (c.imp ?? 1) * (.88 + r * .24);
    const by = UPSTREAMS[Math.floor(hash01(c.id + x.cpu) * UPSTREAMS.length)];
    return { ...x, by, perGb, sizes: RESELL_SIZES.filter(gb => gb <= (hub >= 2 ? 64 : 32)).map(gb => ({
      id: `${c.id}-${x.id}-${gb}`, city: c.id, name: `${x.cpu} slice ${gb} GB`, ram: gb, st: x.st, sto: x.sto,
      mo: perGb * gb * (gb >= 32 ? .92 : 1), // bulk slices are a little cheaper
      cpuName: x.cpu, cores: x.cores + ' shared', ramType: x.ramType, disks: `shared ${STORAGE[x.sto].name} ${STORAGE[x.sto].kind}`, by,
    })) };
  });
}
const RESELL = Object.values(RESELL_BY_CITY).flat().flatMap(x => x.sizes);

// up: setup fee
const RENTED = [
  { id: 'e3', cpuName: 'Xeon E3-1270 v6', cores: '4C/8T @ 4.2 GHz', ram: 32, ramType: 'DDR4-2400 ECC', st: 70, sto: 'hdd', mo: 40, up: 0 },
  { id: 'r5', cpuName: 'Ryzen 5 3600', cores: '6C/12T @ 4.2 GHz', ram: 64, ramType: 'DDR4-2666', st: 82, sto: 'sata', mo: 55, up: 40 },
  { id: 'r7', cpuName: 'Ryzen 7 7700', cores: '8C/16T @ 5.3 GHz', ram: 64, ramType: 'DDR5-4800', st: 95, sto: 'nvme', mo: 70, up: 80 },
  { id: 'i9', cpuName: 'Core i9-13900', cores: '24C/32T @ 5.6 GHz', ram: 64, ramType: 'DDR5-4800', st: 98, sto: 'nvme', mo: 90, up: 90 },
  { id: 'r9', cpuName: 'Ryzen 9 7950X', cores: '16C/32T @ 5.7 GHz', ram: 128, ramType: 'DDR5-4800', st: 100, sto: 'nvme', mo: 130, up: 100 },
  { id: 'r99', cpuName: 'Ryzen 9 9950X', cores: '16C/32T @ 5.7 GHz', ram: 192, ramType: 'DDR5-5600', st: 110, sto: 'gen5', mo: 190, up: 120 },
  { id: 'ep', cpuName: 'EPYC 7443P', cores: '24C/48T @ 4.0 GHz', ram: 256, ramType: 'DDR4-3200 ECC', st: 75, sto: 'nvme', mo: 220, up: 150 },
  { id: 'ep2', cpuName: '2x EPYC 7543', cores: '64C/128T @ 3.7 GHz', ram: 512, ramType: 'DDR4-3200 ECC', st: 78, sto: 'nvme', mo: 480, up: 200 },
].map(r => ({ ...r, disks: `2x ${STORAGE[r.sto].name} ${STORAGE[r.sto].kind}` }));

// parts for servers you own (Colocation stage+). ch: chassis, w: CPU watts
const CPUS = {
  r7x: { name: 'Ryzen 7 7700X', cores: '8C/16T @ 5.4 GHz', ramType: 'DDR5-5200', st: 95, w: 105, cost: 250, maxRam: 128, ch: '1U' },
  r9x: { name: 'Ryzen 9 7950X', cores: '16C/32T @ 5.7 GHz', ramType: 'DDR5-5200', st: 100, w: 170, cost: 480, maxRam: 192, ch: '1U' },
  r99x: { name: 'Ryzen 9 9950X', cores: '16C/32T @ 5.7 GHz', ramType: 'DDR5-5600', st: 110, w: 170, cost: 580, maxRam: 192, ch: '1U' },
  e4: { name: 'EPYC 4564P', cores: '16C/32T @ 5.7 GHz', ramType: 'DDR5-5200 ECC', st: 98, w: 170, cost: 700, maxRam: 192, ch: '1U', ecc: true },
  x6: { name: 'Xeon Gold 6430', cores: '32C/64T @ 3.4 GHz', ramType: 'DDR5-4400 RDIMM', st: 70, w: 270, cost: 2100, maxRam: 1024, ch: '2U', ecc: true },
  e9: { name: 'EPYC 9454', cores: '48C/96T @ 3.8 GHz', ramType: 'DDR5-4800 RDIMM', st: 78, w: 290, cost: 4500, maxRam: 1536, ch: '2U', ecc: true },
  e96: { name: 'EPYC 9654', cores: '96C/192T @ 3.7 GHz', ramType: 'DDR5-4800 RDIMM', st: 80, w: 360, cost: 8000, maxRam: 3072, ch: '2U', ecc: true, stage: 3 },
};
// barebone: chassis + motherboard + PSUs
const CHASSIS = { '1U': { name: '1U barebone (Supermicro-class)', cost: 900, u: 1 }, '2U': { name: '2U dual-PSU barebone', cost: 3000, u: 2 } };
const RAM_STEPS = [32, 64, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048, 3072];
const RAM_PRICE = 4, ECC_PRICE = 6; // $ per GB, DDR5
const DRIVES = 2; // mirrored drives per server
