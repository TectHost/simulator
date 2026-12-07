// Company progression, products you sell, and everything you can spend money on besides hardware.
const STAGES = [
  { name: 'Reseller', desc: 'Resell RAM from an upstream host. Thin margins.' },
  { name: 'Rented Dedicated', cost: 1000, req: 25, desc: 'Register the company, payment processor and contracts. Rent whole dedicated machines.' },
  { name: 'Colocation', cost: 10000, req: 150, desc: 'Insurance, colo contracts and spares. Build your own servers, rent racks, pay for power.' },
  { name: 'Datacenter Operator', cost: 100000, req: 1500, desc: 'Permits and engineering team. Build your own facilities, top-tier CPUs, in-house scrubbing.' },
];

// plan categories: what players buy. req(server) decides which hardware can host it.
const CATS = {
  bud: { name: 'Budget', ref: 1.5, w: .30, sizes: [1, 2, 3, 4], start: true, need: 'Any hardware', req: () => true },
  std: { name: 'Standard', ref: 3, w: .30, sizes: [2, 4, 6, 8], start: true, need: 'SSD storage', req: s => STORAGE[s.sto].tier >= 1 },
  bed: { name: 'Bedrock', ref: 2, w: .08, sizes: [1, 2, 4], need: 'Any hardware', req: () => true },
  mod: { name: 'Modded', ref: 3, w: .15, sizes: [6, 8, 12, 16], need: 'SSD + CPU score 90+', req: s => STORAGE[s.sto].tier >= 1 && s.st >= 90 },
  pre: { name: 'Premium', ref: 5, w: .12, sizes: [4, 6, 8, 12], need: 'NVMe + CPU score 95+', req: s => STORAGE[s.sto].tier >= 2 && s.st >= 95 },
  net: { name: 'Networks', ref: 2.5, w: .06, sizes: [16, 24, 32, 48], need: 'NVMe server with 128 GB+', req: s => STORAGE[s.sto].tier >= 2 && s.ram >= 128 },
};

const WEB = [
  { name: 'No website', mult: 1 },
  { name: 'Basic landing page (freelancer)', cost: 300, mult: 2 },
  { name: 'Shop + billing system', cost: 3000, mult: 3.5 },
  { name: 'Full brand site + status page (agency)', cost: 15000, mult: 5 },
];
const TLD = { '.com': 12, '.net': 15, '.gg': 70, '.host': 60, '.io': 55 };

const MKT = {
  forum: { name: 'Forum ads', mo: 100, add: .3 },
  lists: { name: 'Server list bids', mo: 400, add: .6 },
  discord: { name: 'Discord partnerships', mo: 600, add: .8 },
  youtube: { name: 'YouTuber sponsors', mo: 2500, add: 1.5 },
  search: { name: 'Search ads', mo: 6000, add: 2.5 },
};

const STAFF = {
  support: { name: 'Support agents (remote)', mo: 1500, max: 30, desc: 'Raise reputation. Each handles ~500 customers with a ticket system; you handle the first 150 yourself.' },
  sysadmin: { name: 'Sysadmins', mo: 6000, max: 10, desc: 'Each cuts reputation loss from outages and failures by 10%.' },
  neteng: { name: 'Network engineers', mo: 8000, max: 5, desc: 'Each cuts carrier outage chance by 15%.' },
  sales: { name: 'Sales & community', mo: 3500, max: 5, desc: 'Each adds +10% sign-ups.' },
};

const DDOS = [
  { name: 'None', mo: 0, block: 0, rep: 0 },
  { name: 'Basic filtering', mo: 150, block: .6, rep: 4 },
  { name: 'Advanced mitigation', mo: 1200, block: .9, rep: 8 },
  { name: 'In-house scrubbing', mo: 9000, block: .99, rep: 10, stage: 3 },
];
const BACKUPS = [
  { name: 'None', perGb: 0, cut: 0, rep: 0 },
  { name: 'Local snapshots', perGb: .03, cut: .5, rep: 5 },
  { name: 'Offsite replicated', perGb: .08, cut: .75, rep: 8 },
];
const PANELS = [
  { name: 'Manual setup', perSrv: 0, up: 0, sign: .85, rep: -3, desc: 'Customers email you for every change.' },
  { name: 'Open-source panel', perSrv: 0, up: 300, sign: 1, rep: 0, desc: 'Free software you host and patch yourself.' },
  { name: 'Commercial panel', perSrv: 5, up: 1000, sign: 1.2, rep: 3, desc: 'Polished panel with one-click modpacks.' },
];

const LOAN_RATE = .008; // monthly interest (~10% APR)
const LOAN_LIMIT = [5000, 50000, 500000, 3000000]; // by stage

const N1 = ['Creeper', 'Diamond', 'Block', 'Ender', 'Nether', 'Pixel', 'Craft', 'Redstone', 'Sky', 'Obsidian', 'Lava', 'Cube', 'Emerald', 'Iron', 'Frost'];
const N2 = ['Kingdom', 'Realm', 'Land', 'Hub', 'Isles', 'Lords', 'Mines', 'Valley', 'Bros', 'Union', 'Forge', 'Peak'];
const N3 = ['SMP', 'Network', 'Survival', 'Skyblock', 'Creative', 'Modpack', 'Prison', 'Factions', 'Minigames', 'Anarchy'];
