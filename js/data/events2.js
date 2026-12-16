// Offers with a choice, regulatory events, supply-chain events and hardware lead times (logic: js/core/events2.js, cards: js/ui/events2.js).
// Offers: one at a time, first after day `first`, then every `gap` days; ignored for `wait` days they count as declined. `again`: days before the same offer returns.
const OFFER = { first: 120, gap: [50, 90], wait: 12, again: 300 };
const OFFERS = {
  buyout: { name: 'Buyout offer', min: 30, again: 360, text: c => `${c} offers to buy your company for 2 years of profit. You keep the cash, but they take 40% of your customers and your reputation falls by 10.`,
    yes: 'Sell', no: 'Stay independent' },
  exclusive: { name: 'Exclusive contract', min: 10, again: 240, text: c => `${c} wants you as their only host for 6 months and pays 6 months upfront. Rivals' customers will not sign with an exclusive partner: sign-ups fall 15% while it runs.`,
    yes: 'Sign', no: 'Decline' },
  sponsor: { name: 'League sponsorship', min: 5, again: 200, text: c => `${c} asks you to sponsor their server league for a fee. It brings goodwill: reputation +5.`,
    yes: 'Sponsor', no: 'Pass' },
};
const OFFER_FROM = { buyout: ['Nimbus Hosting Group', 'Kraken Cloud', 'Ironcast Networks'], exclusive: ['BlockWars Network', 'Realmforge Games', 'PixelPact Studios'], sponsor: ['The Cubic League', 'CraftCup Esports', 'Survival Series'] };
const EXCL = { months: 6, pay: .08, demand: .85, days: 180 }; // pay: share of monthly revenue, per month, for the client's own fee
const BUYOUT = { years: 2, keep: .6, rep: 10 }, SPONSOR = { fee: .2, min: 1500, rep: 5 }; // decline a buyout: reputation +3

// Regulatory events: one region for `days` days. local: sign-ups from that region at locations elsewhere fall to this share;
// tax: power price floor in that region; hw: hardware price floor everywhere (an export ban).
const REGS = {
  local: { name: 'Data localisation law', days: 360, local: .3, regs: ['EU', 'AS', 'SA', 'AF', 'OC'], text: r => `${r} now requires its customers' data to be hosted inside the region. Customers from there sign up at only 30% of the rate at locations outside it.` },
  powtax: { name: 'Power tax hike', days: 270, tax: .2, regs: ['EU', 'NA', 'AS'], text: r => `${r} raised its electricity tax: power costs at least 20% more there for about nine months.` },
  export: { name: 'CPU export ban', days: 270, hw: 1.2, regs: ['NA', 'AS'], text: r => `${r} restricted exports of server CPUs: hardware costs at least 20% more everywhere for about nine months.` },
};
const REG_GAP = [150, 300], REG_FIRST = 150;
// Supply-chain events: lead: extra days on parts that come from the same city, and across a border; hw: hardware price floor.
const SUPPLY = {
  port: { name: 'Port strike', days: 45, lead: [3, 14], hw: 1.08, text: 'Dock workers are on strike. Parts take 3 days longer from local suppliers and 2 weeks longer across borders. Hardware costs at least 8% more.' },
  chips: { name: 'Chip shortage', days: 120, lead: [10, 21], hw: 1.25, text: 'Chip makers cannot keep up. Parts take 10 days longer from local suppliers and 3 weeks longer across borders. Hardware costs at least 25% more.' },
};
const SUPPLY_GAP = [110, 200], SUPPLY_FIRST = 100;
// Hardware lead time: a server you build or buy on BidBay ships for this many days (the very first purchase of the game is instant).
// local: same city, cross: imported hardware or a seller across the border (BidBay: `bidFar` of listings). Inventory in your stock deploys at once.
const LEAD = { local: [1, 5], cross: [7, 21], bidFar: .35 };
