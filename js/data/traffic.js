// Bandwidth billing, your own transit contracts, peering, traffic mix, latency and anycast (js/core/traffic.js, js/core/latency.js).
// Fair use for your customers: monthly GB per GB of plan RAM (a few heavy servers with map downloads and big player counts use 4x).
const BW_GB = 40, BW_HEAVY = .1, BW_HEAVYX = 4;
const FAIR_CAPS = [25, 50, 75, 100, 150, 200], FAIR_FEES = [.005, .01, .02, .03, .05]; // GB per GB of RAM a month, $/GB over it
const OVER_CHURN = 1.25; // customers who pay overage leave this much faster
// Your own transit: carriers bill the 95th percentile of the last P95_DAYS days of traffic, and a day's traffic swings by up to +-20%.
const P95_DAYS = 30;
// Commit: pay for a share of the port (x COMMIT_X for metered billing), and the 95th percentile above it at BURST_X the unit price.
const COMMIT_X = 1.1, BURST_X = 1.6, COMMITS = [100, 80, 60, 40];
// Terms: months -> discount on the transit bill. Leaving early costs EXIT_FEE (data/clients.js) of the discounted months left.
const TERMS = { 0: 0, 12: .05, 24: .12, 36: .2 };
// Peering at an IX: needs your ASN and an IX port; peers grow with the market and the building. 5+ peers keep 20-40% of the traffic off paid transit.
const PEERS_PER_HUB = 10, PEERS_MIN = 5, PEER_SHARE = [.2, .4];
// Where traffic comes from (shares of customer traffic; backups only with offsite backups on)
const TRAFFIC_MIX = [['Gameplay packets', .12], ['Map & mod downloads', .38], ['Web & panel', .15], ['Backups', .35]];
// Anycast: 3+ locations announcing your own prefixes with BGP share every attack, for a fee per site.
const ANY_MIN = 3, ANY_MO = 350;
// Latency (ms, round trip) = km / 100 + 10 from the middle of a region's players; the sign-up chance falls off after FREE_MS.
const REG_AT = { NA: [-95, 38], EU: [12, 49], SA: [-58, -22], AS: [105, 25], OC: [150, -30], AF: [20, 5] };
const FREE_MS = 50, MS_FALL = 40, MS_FLOOR = .08;
