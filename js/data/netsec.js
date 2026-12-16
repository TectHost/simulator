// Routing security, abuse, IPv6 adoption, CDN offload and maintenance windows (logic: js/core/netsec.js, cards: js/ui/netsec.js).
// RPKI: signing your prefixes costs nothing but takes `days` days to set up; after that it stops `cut` of BGP route leaks.
const RPKI = { days: 14, cut: .85 };
// BGP routers: the full table is about 1.05M routes on day 1 and grows `yr` a year. A router that cannot hold it overflows now and then
// (`crash` a day at a location announcing your prefixes), taking the location offline for `hours`. mo: $/mo per location.
const ROUTERS = [
  { name: 'Edge router', routes: 5e5, mo: 0, note: 'Holds 500k routes: cannot keep the full table' },
  { name: 'Core router', routes: 1.2e6, mo: 220, note: 'Holds 1.2M routes: fine for about three years of table growth' },
  { name: 'Carrier router', routes: 4e6, mo: 650, note: 'Holds 4M routes: no worries for a decade' },
];
const BGP_TABLE = { start: 1.05e6, yr: .06, crash: .02, hours: [1, 3] };
// Abuse reports about hosted customers (spam, proxies, scans): a daily chance per customer by plan; the chance of a report is `chance`
// unless the plan is listed. Each report adds to a score that fades `fade` a day; the score costs reputation through IP reputation.
const ABUSE = { chance: .0003, by: { bud: .0006, vps: .0009, net: .0002, pre: .0001 }, fade: .04, rep: .25, max: 3, human: 1.5, desk: .3 };
// Share of people with IPv6 (45% when the game starts, +3 points a year, at most 85%): the IPv6 reputation bonus follows it.
const V6_ADOPT = { start: .45, yr: .03, max: .85 };
// Share of a customer's traffic a website CDN absorbs: web pages and panel, and cached map and mod downloads.
const CDN = { web: .3, dl: .15 };
// Maintenance window: `len` hours of planned downtime (one SLA credit for contract clients, no cancellations), announced `wait` days ahead.
// For `lasts` days after it, `cut` of the incidents caused by changes and firmware (the kinds listed) never happen.
const MAINT = { len: 2, wait: 3, lasts: 45, cut: .6, kinds: ['human', 'firmware', 'leak', 'fabric'] };
