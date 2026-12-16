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
  bud: { name: 'Budget', ref: 1.89, w: .30, sizes: [1, 2, 3, 4], start: true, need: 'HDD, or CPU score under 75', req: s => grade(s) === 'bud' },
  std: { name: 'Standard', ref: 3.79, w: .30, sizes: [2, 4, 6, 8], start: true, need: 'SSD + CPU score 75+, below Premium', req: s => grade(s) === 'std' },
  bed: { name: 'Bedrock', ref: 2.43, w: .08, sizes: [1, 2, 4], need: 'Any hardware', req: () => true },
  mod: { name: 'Modded', ref: 3.79, w: .15, sizes: [6, 8, 12, 16], need: 'SSD + CPU score 90+', req: s => STORAGE[s.sto].tier >= 1 && s.st >= 90 },
  pre: { name: 'Premium', ref: 6.22, w: .12, sizes: [4, 6, 8, 12], need: 'NVMe + CPU score 95+', req: s => grade(s) === 'pre' },
  net: { name: 'Networks', ref: 3.14, w: .06, sizes: [16, 24, 32, 48], need: 'NVMe server with 128 GB+', req: s => STORAGE[s.sto].tier >= 2 && s.ram >= 128 },
  // other games: smaller shares of the same demand, each with its own size and hardware profile
  ter: { name: 'Terraria', ref: 1.2, w: .04, sizes: [1, 2, 3], need: 'Any hardware', req: () => true },
  val: { name: 'Valheim', ref: 2.6, w: .03, sizes: [4, 6, 8], need: 'SSD + CPU score 80+', req: s => STORAGE[s.sto].tier >= 1 && s.st >= 80 },
  vps: { name: 'VPS', ref: 2.5, w: .06, sizes: [2, 4, 8, 16], need: 'SSD + CPU score 70+ + 32 GB+', req: s => STORAGE[s.sto].tier >= 1 && s.st >= 70 && s.ram >= 32 }, // general-purpose, not tied to Minecraft news
  rust: { name: 'Rust', ref: 3.6, w: .03, sizes: [16, 24, 32], need: 'NVMe + CPU score 90+ + 64 GB+', req: s => STORAGE[s.sto].tier >= 2 && s.st >= 90 && s.ram >= 64 },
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
  noc: { name: 'NOC operator', mo: 5000, max: 1, stage: 2, desc: 'Watches the network day and night and buys IP transit where free room runs low and cancels what is spare, by the rules you set.' },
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
const NOC_SLACK = 5; // points of free room over the target before the NOC cancels a port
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
  firmware: { name: 'forced firmware reboot window', w: 6, h: [.5, 1], guard: 'staff' },
  leak: { name: 'BGP route leak by a neighbour', w: 4, h: [.5, 2], guard: 'staff' },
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

// card processor cut of revenue by stage (2.9% retail rate, negotiated down as you grow; Reseller: the upstream bills for you) and employer payroll taxes on top of salaries
const FEES = { card: [0, .029, .022, .016, .016], payroll: .12 };
// demand follows the school year: +-12% over 360 days, peaking in mid-summer (day 195), average 1
const SEASON = .12, seasonal = d => 1 + SEASON * Math.sin(2 * Math.PI * ((d - 1) % 360 - 105) / 360);
// owned servers resell for 55% of the price at first, minus 10 points a year, never under 10% (new servers lose about 30% in the first year, then a bit less each year)
const RESALE = { start: .55, year: .1, floor: .1 };
// carrier hotels bill a cross-connect for every carrier you pay there ($/mo)
const CROSSCONNECT = 150;
// equipment insurance (Colocation+): premium per month as a share of what your owned servers cost, pays `cover` of a repair above the deductible.
// 1%/yr is about what repairs cost on average (8% fault rate x ~$450 a fault), so it evens out the bad years rather than making money
const INSURANCE = { rate: .01 / 12, cover: .8, deductible: 200, stage: 2 };
// corporate tax by head-office region (US federal 21%, EU 22-25%, Australia 25%, Brazil about 30%), half rate on the first `small` dollars of a year's taxable profit
const TAX = { rate: { NA: .21, EU: .22, AS: .20, OC: .25, SA: .30, AF: .25 }, small: 50000, relief: .5 };
// support desk: each customer files this many tickets a month; you answer the first 150 customers' yourself and each agent covers 500 more
const TICKETS = { perCust: .15, own: 150, perAgent: 500, churn: .4 };
// regional pricing: your plan price times a per-region factor (S.reg, default 100%), in steps of REGION_PRICE.step
const REGION_PRICE = { min: .5, max: 1.5, step: .05 };
// oversubscription (per location, Infrastructure > Operations): sell up to this multiple of a server's RAM. A server filled past 100% lags: its customers cancel
// (1 + churn x overshoot) times as often, and the share of all RAM sold beyond what you own costs rep points.
// a new customer may ask for their money back in the first `days` days: `daily` chance, more when reputation is low or the server is overloaded; the refund is the first month's fee
const BANK_FEE = 30; // business account, $/mo
const CASH = { above: 50000, apr: .035 }; // savings interest on cash above `above`
const OWNER = { max: 15000, step: 1000, fair: 3000, profit: 100000, penalty: .1 }; // owner draw; a year over `profit` with a draw under `fair` a month pays `penalty` more tax
const HIRE = { hire: .5, fire: 1 }; // months of pay to recruit / to let someone go
const PROMO = { days: 30, cool: 90, boost: 1.4, off: .3, churn: 1.5 }; // launch discount: +40% sign-ups for 30 days, 30% off month one, 1.5x churn, then a 90-day wait
const VAT = { rate: { NA: .07, EU: .21, SA: .18, AS: .10, OC: .10, AF: .15 }, every: 3, penalty: .075 }; // sales tax / VAT passes through: collected from customers, paid to the tax office every 3 months, 7.5% penalty on what you can't pay
const PREPAY = { q: .8, take: .5 }; // annual-discount customers who prepay a quarter leave 0.8x as often (a year: ANNUAL.churn)
const ANNUAL = { max: .15, take: 4, maxTake: .6, churn: .6 }; // annual billing: share of new customers = 4 x discount (max 60%), they churn 0.6x
const PAY = { late: .05, bad: .005, recover: .5, fee: .2 }; // contract clients: share a month late, share that never pay, what collections recovers and keeps
const CB = { rate: .005, fee: 15, filter: 99, filterCut: .5, thin: 1.5 }; // chargebacks: share of customers a month, fee each, fraud filter price and effect, factor with too little support
const CYBER = { rate: .005, min: 50, max: 1500, cut: .5 }; // cyber cover: share of revenue, limits, share of a data-loss event you still bear
const INFLATION = { yr: .025, lag: 180 }; // power and rent rise 2.5% a year; the market's plan prices follow 180 days later
const WAGE_REG = { NA: 1, EU: .95, OC: 1.05, AS: .6, SA: .5, AF: .45 }; // pay level by the region of your first location
const WAGE_RISE = .03; // yearly pay rise for every staff member (inflation)
const REFUND = { days: 7, daily: .002 };
const OVERSELL ={ max: 1.3, step: .05, churn: 4, rep: 50 };
const BANKRUPT = -2500; // the bank closes the account below this balance
// new owned servers have a 3-year parts warranty; a repair at a rented colo needs remote hands ($/visit x space index) unless a sysadmin goes
const WARRANTY_DAYS = 1080, REMOTE_HANDS = 100;
const LOAN_RATE = .008; // monthly interest (~10% APR)
const EQUITY = { stage: 2, step: .05, max: .4, mult: 2, buyback: 1.5 }; // investors: from Colocation, 5% steps up to 40% of profit, priced at 2x yearly revenue, bought out at 1.5x what they paid
const EXIT = { stage: 4, mult: 8 }; // sale of the company at the top stage: 8x the last 12 months' profit
const TAXFILE = { above: 2000, fee: 25 }; // sales tax / VAT filing: $/mo for every region whose customers pay you more than this a month
const FX = { step: .04, pull: .03, min: .75, max: 1.3 }; // currency: monthly move up to 4%, pulled 3% back toward the dollar
const NOISY = { fill: .85, chance: .004, days: 7, churn: 1.5, tps: 6 }; // noisy neighbour: servers 85% full or more, 0.4% a day, lasts a week, customers there leave 1.5x as often, TPS -6
const WIRE = { min: 25, max: 45 }; // bank wire fee on hardware imports and IPv4 purchases
const PEAK = { base: 1.25, per: .08, share: .15, lag: 1.15, churn: .4 }; // evening peak: 1.25x average in one time zone, 0.08 less per extra region with 15%+ of a location's customers; stress above 1.15x RAM; customers leave (1 + 0.4 x stress) as often
const EQLOAN = { share: .8, apr: .08, months: 36 }; // equipment financing: 80% of a built server over 36 months at 8% a year
const IPO = { pct: .15, mult: 12, min: 200000 }; // going public: 15% of the company at 12x the year's profit, from $200,000 of profit
const LINE = { rate: .013, limit: .5, keep: 10000 }; // credit line: monthly interest (~17% APR), share of the loan limit, cash kept before it repays itself
const LOAN_LIMIT = [5000, 50000, 500000, 3000000, 10000000]; // by stage

const HOST_SUFFIX = ['Host', 'Nodes', 'Servers', 'Cloud', 'Hosting', 'Racks'];
const N1 = ['Creeper', 'Diamond', 'Block', 'Ender', 'Nether', 'Pixel', 'Craft', 'Redstone', 'Sky', 'Obsidian', 'Lava', 'Cube', 'Emerald', 'Iron', 'Frost'];
const N2 = ['Kingdom', 'Realm', 'Land', 'Hub', 'Isles', 'Lords', 'Mines', 'Valley', 'Bros', 'Union', 'Forge', 'Peak'];
const N3 = ['SMP', 'Network', 'Survival', 'Skyblock', 'Creative', 'Modpack', 'Prison', 'Factions', 'Minigames', 'Anarchy'];
