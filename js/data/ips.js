// IP addresses (Colocation and later): where IPv4 and IPv6 come from, what they cost, and the regional registries (RIRs).
// Logic: js/core/ips.js (pools, add-on, daily) and js/core/ipmarket.js (registries, brokers, leases). Prices: late-2026 USD.
// Before Colocation, reseller slices and rented servers come with their provider's IPs and none of this applies.
const IP_STAGE = 2;
// a block of n addresses loses the network, gateway and broadcast address of every /24 (or of itself if smaller): a /29 gives 5, a /24 253
const IP_USABLE = n => n - 3 * Math.max(1, Math.ceil(n / 256));
// the colo includes a /29 (5 usable) with your racks; your own facility starts with nothing
const IP_INCLUDED = 8;

// Provider-assigned (PA) space: rented by the month from the datacenter or from a carrier you pay for transit at that location.
// It only works in that building (with that carrier), and is gone if you leave it. Providers want justification:
// you get a new block only once what you have is IP_JUSTIFY used. max: the most a provider gives you per location.
const IP_JUSTIFY = .8;
const PA_HOUSE = { mo: 1.5, sizes: [8, 16, 32, 64], max: 64 }; // the datacenter's own IPs: $/IP/mo
const PA_CARRIER = { 1: .75, 2: .6 }; // $/IP/mo by carrier tier; a /24 at most, needs a paid port with that carrier
const PA_SIZES = [8, 16, 32, 64, 128, 256], PA_MAX = 256;

// Transfer market: $/IP by prefix length (smaller blocks cost more per IP; 2026 auctions ~$22-27). Times S.market.ip.
const IP_PRICE = { 24: 26, 23: 25.5, 22: 25, 21: 24, 20: 23, 19: 22.5, 18: 22, 17: 21.5, 16: 21 };
const IP_LEASE = .45; // $/IP/mo for a clean leased /24 (a /24 ~$115/mo); bigger leases a bit cheaper per IP
const IP_DIRTY = { buy: .8, lease: .65, rep: 1.5, repMax: 6, delist: 250, days: [30, 60], ok: .8 }; // blocks on spam blocklists
// owned space leased out through a marketplace: you keep this share of the lease rate; a tenant may get it blocklisted (chance a day)
const IP_LEASE_OUT = { keep: .75, abuse: .0004 };
const IP_SELL_FEE = .08; // broker commission when you sell a block

// Dedicated IPv4 add-on for game servers on your own hardware: market price $/mo (times S.market.ip) and the share of new customers
// who buy it at the market price. Networks plans always need one, included in the plan.
const ADDON_REF = 3;
const ADDON_TAKE = { bud: .04, std: .1, bed: .04, mod: .15, pre: .3 };
const IP_NEED = { net: true };
// contract clients who want their own IPs: chance per offer and sizes; they pay ADDON_DEAL x the add-on market price per IP
const DEAL_IPS = { chance: .35, sizes: [4, 8, 16, 32], price: .8 };

// IPv6: plenty, but not infinite. Counted in /64s (one per customer and per server).
// From the datacenter a /56 (256), from a carrier with a paid port a /48 (65,536), from your own registry /32 a /48 per location.
const V6 = { house: 256, carrier: 65536, own: 65536, rep: 2 };

// Regional internet registries. Membership makes you a LIR: you can hold IPv4 bought on the market (blocks stay registered where
// they came from), get an ASN (needed to announce your own or leased space) and an IPv6 /32. join: one-time, yr: yearly fee
// (ARIN by size category of what you hold there). wait: days on the IPv4 waiting list for one small block (first one only;
// ARIN: only while you hold a /20 or less). hold: days before a block can be sold on (waiting-list / bought blocks).
// days: how long a transfer takes; fee: registry transfer fee.
const RIRS = {
  arin: { name: 'ARIN', regs: ['NA'], join: 0, yr: 0, fee: 300, days: [14, 30], wait: [540, 900], waitSize: 1024, hold: [1800, 360], first: [23, 104, 162, 199], v6: '2602:f' },
  ripe: { name: 'RIPE NCC', regs: ['EU'], join: 1100, yr: 1700, fee: 0, days: [20, 40], wait: [300, 540], waitSize: 256, hold: [720, 720], first: [185, 91, 45, 193], v6: '2a0e:' },
  apnic: { name: 'APNIC', regs: ['AS', 'OC'], join: 350, yr: 1300, fee: 100, days: [20, 40], wait: [360, 720], waitSize: 512, hold: [360, 360], first: [103, 43, 110, 202], v6: '2401:' },
  lacnic: { name: 'LACNIC', regs: ['SA'], join: 0, yr: 1250, fee: 0, days: [30, 60], wait: [360, 720], waitSize: 1024, hold: [360, 360], first: [177, 186, 190, 200], v6: '2803:' },
  afrinic: { name: 'AFRINIC', regs: ['AF'], join: 1000, yr: 1400, fee: 0, days: [60, 120], wait: [90, 240], waitSize: 1024, hold: [360, 360], first: [102, 41, 154, 196], v6: '2c0f:' },
};
// ARIN Registration Services Plan: yearly fee by IPv4 held at ARIN (3X-Small to Large)
const ARIN_FEE = [[256, 250], [1024, 500], [4096, 1000], [16384, 2000], [65536, 4000], [Infinity, 8000]];
const RIR_W = { arin: .35, ripe: .35, apnic: .2, lacnic: .05, afrinic: .05 }; // share of market listings

// Fictional brokers (buying) and lease marketplaces. fee: on top of the price; days: added to the registry's transfer time;
// dirty: chance a listing sits on spam blocklists. Listings refresh every IP_REFRESH days.
const BROKERS = {
  blockbroker: { name: 'BlockBroker', fee: .05, days: 0, dirty: .1, desc: 'Low fee, you file the registry paperwork' },
  prefix: { name: 'Prefix Partners', fee: .08, days: -10, dirty: .05, desc: 'Escrow and paperwork done for you: faster transfers' },
  addrmart: { name: 'AddressMart', fee: .03, days: 7, dirty: .35, desc: 'Cheapest auctions, little vetting' },
};
const LESSORS = {
  addrly: { name: 'Addrly', mult: 1, term: 1, dirty: .12, desc: 'Monthly leases, cancel any time' },
  prefixpool: { name: 'PrefixPool', mult: .88, term: 12, dirty: .06, desc: '12-month minimum, 12% cheaper' },
  netrent: { name: 'NetRent Exchange', mult: .75, term: 3, dirty: .45, desc: 'Cheapest, many ranges on blocklists' },
};
const IP_REFRESH = 7, IP_LISTINGS = 5;
const ASN_DAYS = [3, 10];
