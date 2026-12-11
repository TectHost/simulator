// Company progression, products you sell, and everything you can spend money on besides hardware.
const STAGES = [
  { name: 'Reseller', desc: 'Resell RAM from an upstream host. Thin margins.' },
  { name: 'Rented Dedicated', cost: 1000, req: 100, desc: 'Register the company, payment processor and contracts. Rent whole dedicated machines. Leave the upstream marketplace: your own domain and website.' },
  { name: 'Colocation', cost: 10000, req: 400, desc: 'Insurance, colo contracts and spares. Build your own servers, rent racks, pay for power.' },
  { name: 'Datacenter Operator', cost: 100000, req: 3000, desc: 'Permits and engineering team. Build your own facilities, top-tier CPUs, in-house scrubbing.' },
  { name: 'Tier 2 Carrier', cost: 750000, req: 5000, desc: 'Your own network and customers to match. Sell IP transit from your locations to ISPs and other hosts.' },
];

// plan categories: what players buy. req(server) decides which hardware can host it.
const CATS = {
  bud: { name: 'Budget', ref: 1.75, w: .30, sizes: [1, 2, 3, 4], start: true, need: 'HDD, or CPU score under 75', req: s => grade(s) === 'bud' },
  std: { name: 'Standard', ref: 3.5, w: .30, sizes: [2, 4, 6, 8], start: true, need: 'SSD + CPU score 75+, below Premium', req: s => grade(s) === 'std' },
  bed: { name: 'Bedrock', ref: 2.25, w: .08, sizes: [1, 2, 4], need: 'Any hardware', req: () => true },
  mod: { name: 'Modded', ref: 3.5, w: .15, sizes: [6, 8, 12, 16], need: 'SSD + CPU score 90+', req: s => STORAGE[s.sto].tier >= 1 && s.st >= 90 },
  pre: { name: 'Premium', ref: 5.75, w: .12, sizes: [4, 6, 8, 12], need: 'NVMe + CPU score 95+', req: s => grade(s) === 'pre' },
  net: { name: 'Networks', ref: 2.9, w: .06, sizes: [16, 24, 32, 48], need: 'NVMe server with 128 GB+', req: s => STORAGE[s.sto].tier >= 2 && s.ram >= 128 },
};

// daily cancel chance = base × (their price / market)^elastic × tenure × (0.5 + (100 − rep)/100)
// tenure: fresh in the first month (still shopping around), loyal after six months
const CHURN = { base: .009, elastic: 3, fresh: 1.3, loyal: .7 };
// a price rise hits existing customers at the next bill; leave chance = rise × 0.8 + share above market × 0.4 (max 90%), × tenure and rep like churn
// share of a location's (non-contract) customers that cancel: per outage day, and per congested day at 100% overload
const OUTAGE_LOSS = .1, LAG_LOSS = .03, HURT_MIN = .15; // HURT_MIN: share of a full day's damage even a short outage does
// each location you already have adds 75% to the move-in of the next one (2nd ×1.75, 3rd ×2.5, 4th ×3.25). Own facilities are exempt.
const EXPAND = .75;
const NET_WARN = .85; // network alert threshold
const HIKE = { rise: .8, over: .4, max: .9 };

// Reseller stage: players find you through the upstream's marketplace (same pull as a domain + basic site).
// From Rented Dedicated on you need your own domain and website.
const MARKETPLACE = 2;
// the website itself (builders, add-ons, SEO) lives in js/data/web.js
const TLD = { '.com': 12, '.net': 15, '.gg': 70, '.host': 60, '.io': 55 };

const MKT_RAMP = 30, MKT_OVERLAP = .8;
// each stage makes the company a bit easier to trust (real company, own hardware, own network): sign-ups ×(1 + stage × this)
const STAGE_TRUST = .2;
const MKT = {
  forum: { name: 'Forum ads', mo: 100, add: .3 },
  lists: { name: 'Server list bids', mo: 400, add: .6 },
  discord: { name: 'Discord partnerships', mo: 600, add: .8 },
  youtube: { name: 'YouTuber sponsors', mo: 2500, add: 1.5 },
  search: { name: 'Search ads', mo: 6000, add: 2.5 },
};

const STAFF = {
  support: { name: 'Support agents (remote)', mo: 1500, max: 30, desc: 'Raise reputation. Each handles ~500 customers with a ticket system; you handle the first 150 yourself.' },
  sysadmin: { name: 'Sysadmins', mo: 6000, max: 10, desc: 'Each cuts reputation loss from outages and failures by 10% and stops 10% of botched maintenance.' },
  neteng: { name: 'Network engineers', mo: 8000, max: 5, desc: 'Each cuts carrier outage chance by 15%.' },
  acct: { name: 'Account manager', mo: 4500, max: 1, desc: 'Signs every contract offer in your Inbox that meets all its requirements, at the listed price. Offers with anything missing stay there for you.' },
  sales: { name: 'Sales & community', mo: 3500, max: 5, desc: 'Each adds +10% sign-ups.' },
  // automation (js/core/staff.js); stage: hiring opens at that company stage
  pricing: { name: 'Pricing analyst', mo: 2500, max: 1, stage: 1, desc: 'On the last day of each month, sets every plan you sell to the market price, before the bill goes out.' },
  tech: { name: 'Field technician', mo: 3000, max: 1, stage: 2, desc: 'Repairs servers bought broken when the odds are 60% or better and you have the money. Long shots stay for you.' },
  noc: { name: 'NOC operator', mo: 5000, max: 1, stage: 2, desc: 'Watches the network day and night and buys IP transit wherever free room runs low, by the rules you set.' },
  abuse: { name: 'Abuse desk analyst', mo: 2000, max: 1, stage: 2, desc: 'Watches the IPv4 you lease out: catches half of all spam before a blocklist lists the block, and kicks offenders, requests delisting and turns away risky tenants by the rules you set.' },
  // js/core/managers.js
  cfo: { name: 'CFO', mo: 3000, max: 1, stage: 1, desc: 'Repays your loans whenever you have cash above the buffer you set, and borrows on the last day of a month that would end overdrawn.' },
  planner: { name: 'Capacity planner', mo: 3500, max: 1, stage: 1, desc: 'Rents servers or reseller slices whenever a plan you sell runs low on free room, within the monthly budget you set.' },
  facility: { name: 'Facility manager', mo: 7000, max: 1, stage: 3, desc: 'Keeps power redundancy, core switches and smoke detection at every location at the minimum tiers you set.' },
};
// capacity planner (S.planner): free: % of each plan's room kept free; src: rent, resell or cheap (either); budget: $/mo of new servers it may add a month
const PLANNER_DEFAULT = { free: 15, src: 'cheap', budget: 1000 };
// facility manager (S.fm): minimum REDUNDANCY, NETCORE and FIREDET tier at every location
const FM_DEFAULT = { red: 1, core: 1, smoke: 1 };
// CFO (S.cfo): buffer: cash kept before repaying; repay and borrow on or off
const CFO_DEFAULT = { buffer: 5000, repay: true, borrow: true };
// abuse desk rules (S.abuse): evict tenants who spam; delist: off, leased (blocks on the leasing desk) or all; ban: tenant kinds turned away (IPD_KINDS keys, comma separated)
const ABUSE_DEFAULT = { evict: true, delist: 'all', ban: '' }, ABUSE_CATCH = .5;
// NOC operator rules (S.noc, js/core/staff.js): free: % of each network kept free; size: port Gbps (0 any); pick: cheap, quality, spread or a carrier key; share: max % per carrier
const NOC_DEFAULT = { free: 15, size: 0, pick: 'cheap', share: 50 }; // 50%: never all eggs in one (flaky) carrier

// Power redundancy per location. cut: share of power and cooling failures it absorbs (INCIDENTS with red). Rented datacenters sell it per rack/mo (mo);
// in your own facility you build the plant yourself (up, one-time) and run it at OWN_RED x the monthly price.
const REDUNDANCY = [
  { name: 'Single feed', cut: 0, mo: 0, up: 0, desc: 'One power feed, no backup' },
  { name: 'A+B power feeds', cut: .4, mo: 120, up: 15000, desc: 'Two independent feeds to every rack' },
  { name: 'N+1 UPS and generators', cut: .65, mo: 300, up: 60000, desc: 'Battery bridge and a spare diesel generator' },
  { name: '2N full redundancy', cut: 1, mo: 700, up: 180000, desc: 'Every power and cooling path doubled' },
];
const OWN_RED = 2.5;
// What takes a facility down (js/core/outages.js). w: share of incidents, roughly as in industry outage surveys (power leads, then
// cooling, network and human error); h: [min, max] hours offline, usually near min; guard: what can absorb it (GUARDS in state.js)
const INCIDENTS = {
  power: { name: 'power failure', w: 40, h: [1, 8], guard: 'red' },
  cooling: { name: 'cooling failure', w: 15, h: [2, 10], guard: 'red' },
  fabric: { name: 'core switch failure', w: 15, h: [.5, 4], guard: 'core' },
  human: { name: 'botched maintenance', w: 15, h: [.5, 3], guard: 'staff' },
  fiber: { name: 'fiber cut outside the building', w: 10, h: [3, 12], guard: 'paths' },
  fire: { name: 'fire alarm and gas suppression', w: 5, h: [6, 24], guard: 'smoke' },
};
// core network per location: dual switches absorb most core switch failures. mo: per location
const NETCORE = [
  { name: 'Single core switch', mo: 0, cut: 0, desc: 'One switch stack: if it dies, the location is offline' },
  { name: 'Dual core switches', mo: 300, cut: .97, desc: 'Two switches with failover links: one can die without downtime' },
];
// smoke detection per location: air-sampling detectors (VESDA) catch overheating gear minutes before the ceiling detectors release the gas
const FIREDET = [
  { name: 'Ceiling smoke detectors', mo: 0, cut: 0, desc: 'By the time they trigger, the room floods with gas and every server stops' },
  { name: 'VESDA early smoke detection', mo: 200, cut: .95, desc: 'Air-sampling detectors warn while it is still a hot PSU, so staff pull it before the gas goes off' },
];
// per sysadmin: botched changes caught in review (10 of them catch all); each different paid carrier after the first routes around this share of the fiber cuts left,
// up to the building's paths (2 carriers 75%, 3 94%, 4 98%); more units of one carrier share its fiber and add nothing
const SYSADMIN_CATCH = .1, PATHS_CUT = .75;
const FAILOVER = .8; // offsite backups restore this share of a downed location's customers elsewhere (as room allows); the rest notice
const CARRIER_HOURS = [.5, 8]; // a failed carrier: BGP trouble or a fiber cut, minutes to a working day
// gbps: attack size the tier absorbs; the rest has to fit in spare transit or the location goes down (ddosAttack in sim.js)
const DDOS = [
  { name: 'None', mo: 0, gbps: 0, rep: 0 },
  { name: 'Basic filtering', mo: 150, gbps: 5, rep: 4 },
  { name: 'Advanced mitigation', mo: 1200, gbps: 50, rep: 8 },
  { name: 'In-house scrubbing', mo: 9000, gbps: 500, rep: 10, stage: 3 },
];
// smallest attack by stage; each attack is 1x to 16x this (bigger hosts draw bigger attacks)
const ATTACK_GBPS = [.5, 1, 3, 10, 30];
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
const LOAN_LIMIT = [5000, 50000, 500000, 3000000, 10000000]; // by stage

const HOST_SUFFIX = ['Host', 'Nodes', 'Servers', 'Cloud', 'Hosting', 'Racks'];
const N1 = ['Creeper', 'Diamond', 'Block', 'Ender', 'Nether', 'Pixel', 'Craft', 'Redstone', 'Sky', 'Obsidian', 'Lava', 'Cube', 'Emerald', 'Iron', 'Frost'];
const N2 = ['Kingdom', 'Realm', 'Land', 'Hub', 'Isles', 'Lords', 'Mines', 'Valley', 'Bros', 'Union', 'Forge', 'Peak'];
const N3 = ['SMP', 'Network', 'Survival', 'Skyblock', 'Creative', 'Modpack', 'Prison', 'Factions', 'Minigames', 'Anarchy'];
