// Market events, announced in the News tab every few weeks.
// Effects multiply the current market state and slowly fade back to normal (MARKET_FADE per day).
// price/demand: per plan category, hw: hardware purchase prices, tr: transit prices, ip: IPv4 buy/lease prices, power: per-region power prices
const EVENTS = [
  { title: 'Budget price war', text: 'Several budget hosts slashed their prices to grab market share.', price: { bud: .85, bed: .9 } },
  { title: 'Big Minecraft update released', text: 'A major game update brings old players back. Everyone wants a fresh server.', demand: { bud: 1.2, std: 1.2, bed: 1.2, mod: 1.2, pre: 1.2, net: 1.2 }, release: true },
  { title: 'Modpack craze', text: 'A new tech modpack is topping every launcher chart.', demand: { mod: 1.6 }, price: { mod: 1.1 } },
  { title: 'Competitor goes bankrupt', text: 'A large host shut down overnight. Thousands of servers need a new home.', demand: { bud: 1.3, std: 1.4, pre: 1.3 } },
  { title: 'Competitor launches cheap plans', text: 'A well-funded newcomer is selling Standard plans almost at cost.', price: { std: .85, bud: .9 } },
  { title: 'Console Bedrock boom', text: 'Cross-play features pushed console players to rent their own Bedrock servers.', demand: { bed: 1.7 } },
  { title: 'Streamer SMP trend', text: 'Big streamers are running SMPs and their viewers want lag-free servers.', demand: { pre: 1.5 }, price: { pre: 1.1 } },
  { title: 'Minigame network boom', text: 'Minigame networks are growing fast and buying capacity in bulk.', demand: { net: 1.8 } },
  { title: 'DRAM shortage', text: 'Memory makers shifted production to AI servers. RAM and server prices jumped.', hw: 1.3 },
  { title: 'Server CPU price cuts', text: 'A new CPU generation launched and older parts got cheaper.', hw: .85 },
  { title: 'Cloud hardware refresh', text: 'A cloud giant dumped thousands of old servers on BidBay. Hardware got cheaper.', hw: .9 },
  { title: 'Counterfeit RAM scandal', text: 'Fake memory modules flooded the market. Trusted parts cost more for a while.', hw: 1.1 },
  { title: 'Cloud giant buys IPv4', text: 'A hyperscaler bought several /16s on the transfer market. IPv4 got pricier to buy and lease.', ip: 1.15 },
  { title: 'Registry recovers IPv4 space', text: 'Unused blocks were reclaimed and brokers have more supply. IPv4 prices dip.', ip: .9 },
  { title: 'Transit price drop', text: 'Carriers are fighting over customers. IP transit got cheaper.', tr: .8 },
  { title: 'European energy crisis', text: 'Gas shortages pushed up electricity prices across Europe.', power: { EU: 1.5 } },
  { title: 'US heat wave', text: 'Record temperatures strain the US grid and raise power prices.', power: { NA: 1.3 } },
  { title: 'Asian chip supply glitch', text: 'Shipping delays push up hardware prices and Asian power costs.', hw: 1.15, power: { AS: 1.2 } },
  { title: 'Summer holidays', text: 'School is out: kids want servers for their friends.', demand: { bud: 1.3, bed: 1.3, std: 1.15 } },
  { title: 'Back to school', text: 'Players have less time. Demand cools down for a while.', demand: { bud: .8, bed: .8, std: .85, mod: .85 } },
];
// the big update is not random: Mojang ships a major one about twice a year (first on day 60, then every RELEASE_EVERY days)
const RELEASE_EVERY = 180, RELEASE_FIRST = 60;
const NEWS_GAP = [20, 40]; // days between announcements
const MARKET_FADE = .015; // daily pull of every effect back toward normal
const MARKET_DRIFT = .06; // monthly random wobble of plan prices (+-3%)
