// IP transit you sell as a Tier 2 carrier (js/core/transit.js). Prices in $/Mbps per month of committed bandwidth.
// Market price at 1 Gbps; bigger commits pay less per Mbps (TeleGeography 2026: ~$0.30 for a 1G port from a small carrier,
// ~$0.12 at 10G, ~$0.05 at 100G in the big US/EU hubs). Times the city's transit index (max 3) and the market's transit multiplier.
const TS_BASE = .30, TS_VOLUME = .35; // $/Mbps = TS_BASE x Gbps^-TS_VOLUME
// Buyers commit to a port size and pay for max(commit, their 95th-percentile traffic): bursting over the commit is billed at the same rate.
// use: their 95th percentile as a share of the commit when they sign; it grows with internet traffic (TS_GROWTH a day, ~25% a year).
// stay: chance they renew at a fair price with no outages; price: how hard they react to your price against the market (exponent).
// small: commits that sign by themselves; big: commits that come as an offer in the Inbox. w: share of buyers.
const TS_KINDS = {
  isp: { name: 'Regional ISP', suffix: ['Broadband', 'Fiber', 'Net'], w: .4, use: [.5, .75], stay: .88, price: 2, months: [12, 24, 36], small: [1, 2, 5], big: [10, 20, 40] },
  host: { name: 'Hosting company', suffix: ['Hosting', 'Cloud', 'Servers'], w: .35, use: [.3, .6], stay: .72, price: 3.5, months: [12, 24], small: [1, 2, 5, 10], big: [10, 20] },
  ent: { name: 'Enterprise / campus', suffix: ['University', 'Group', 'Logistics'], w: .2, use: [.15, .4], stay: .92, price: 1.2, months: [12, 36], small: [1, 2], big: [] },
  cdn: { name: 'CDN / content network', suffix: ['CDN', 'Media', 'Edge'], w: .05, use: [.55, .85], stay: .55, price: 5, months: [12], small: [], big: [20, 40, 100] },
};
const TS_GROWTH = .0006;
// how much a building attracts transit buyers: carriers' customers shop in carrier hotels, rarely in a budget colo
const TS_FAC = { hotel: 1, own: .9, green: .35, budget: .12 };
// paid upstream carriers you have there: nobody buys transit from a single-homed network
const TS_HOMED = [0, .25, .7, 1];
const TS_RATE = .07; // small buyers a day at a big hub carrier hotel with 3+ carriers, fair price and reputation 70 (about 2-4 a month)
const TS_DEAL = .035; // chance a day of a big-buyer offer in the Inbox, times your best PoP's interest (max 1)
const TS_CREDIT = .1; // SLA credit: share of a buyer's monthly bill per breach (outage or congestion)
const TS_CHRONIC = 3; // breaches in one contract term that let a buyer walk away early (chronic outage clause)
