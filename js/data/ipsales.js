// Selling IP space as a service: the leasing desk (Colocation and later) and IP space for transit buyers (Tier 2 Carrier).
// Logic: js/core/ipdesk.js. IPv6 here is counted in /48s; one registry /32 holds 65,536 of them.

// ---- leasing desk: your own blocks leased to named tenants ----
// Tenants: w share, abuse chance a day that they get the block on spam blocklists, stay chance to renew at a fair price,
// price how hard they react to your price against the market (exponent), pay their bid against the market.
const IPD_KINDS = {
  host: { name: 'VPS / cloud host', suffix: ['Cloud', 'VPS', 'Hosting'], w: .35, abuse: .0005, stay: .8, price: 2, pay: 1 },
  isp: { name: 'Regional ISP', suffix: ['Broadband', 'Fiber', 'Net'], w: .25, abuse: .0001, stay: .9, price: 1.5, pay: 1 },
  saas: { name: 'SaaS / email platform', suffix: ['Mail', 'Apps', 'Software'], w: .2, abuse: .001, stay: .85, price: 1.2, pay: 1 },
  vpn: { name: 'VPN / proxy provider', suffix: ['VPN', 'Proxy', 'Privacy'], w: .2, abuse: .003, stay: .6, price: 3, pay: 1.15 },
};
// chance a day of a tenant for a block offered, per /24 (sqrt of the size), divided by the sqrt of how many blocks you offer,
// times your price pull (at most IPD_PULL however low you go); blocklisted blocks draw 40%. A clean /24 at market waits ~3 months.
const IPD_RATE = .011, IPD_PULL = 2, IPD_DIRTY = .4;
const IPD_BIG = 1024; // a /22 or bigger: tenants always ask in the Inbox, at 85-100% of the market
const IPD_MONTHS = [1, 3, 6, 12];
const IPD_POLICY = { on: true, pct: 100 };

// ---- IP space with transit (stage 4): buyers ask for IPv4 from your own space at their PoP and an IPv6 assignment ----
// chance a buyer wants IPs; v4: block sizes (addresses); v6: assignment sizes in /48s (1 = /48, 16 = /44, 256 = /40, 4096 = /36)
const TS_IPS = {
  isp: { chance: .6, v4: [64, 128, 256], big4: [256, 512, 1024], v6: [256, 4096] },
  host: { chance: .5, v4: [16, 32, 64], big4: [256, 512], v6: [16, 256] },
  ent: { chance: .4, v4: [8, 16, 32], big4: [32], v6: [1] },
  cdn: { chance: .15, v4: [32], big4: [64], v6: [16] },
};
// carriers charge $0.50-1.00 per IPv4 a month with transit; IPv6 is usually free. v6: buyers who take IPv6 at a fee f a month: 1 / (1 + f / V6_SENS)
const TSIP_V4 = .8, V6_SENS = 20;
const TSIP_POLICY = { v4: TSIP_V4, v6: 0 };
// a registry /32 is 65,536 /48s; past 75% used it extends your allocation one bit at a time (2 /32s, 4, ... up to a /28)
const V6_32 = 65536, V6_EXTEND = .75, V6_MAX = 16;
