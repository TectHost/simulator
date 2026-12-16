// Backup add-on: a flat monthly fee a new customer may add to any plan, sold while you run a backup service (Business > Services).
// market: what other hosts charge ($/mo per server), take: share of new customers who buy at that price (price elasticity as for the IP add-on),
// cost: storage and bandwidth per GB of the customer's RAM per month (an add-on that costs a fifth of what it sells for).
const BK = { market: 1.5, take: .15, cost: .08, min: .5, max: 6, step: .25 };

// More plan add-ons, one table. market: what hosts charge ($/mo per customer), take: share of new customers who buy it at that price,
// cost: what it costs you per GB of the customer's RAM a month, cats: plans that can buy it, ok(c): must hold for it to be billed.
const EXTRAS = {
  ddos: { name: 'Premium DDoS filtering', market: 3.5, take: .09, cost: .12, ok: c => (loc(c.loc)?.ddos || 0) >= 1, note: 'needs DDoS protection at their location' },
  cores: { name: 'Dedicated CPU cores', market: 6, take: .05, cost: .3, note: 'costs you CPU you no longer oversell' },
  domain: { name: 'Custom domain', market: 1, take: .2, cost: .01, note: 'almost free to run' },
  mods: { name: 'Modpack installer', market: 2, take: .15, cost: .03, cats: ['mod', 'pre'], note: 'Modded and Premium plans only' },
};
const EXTRA_STEP = .25, EXTRA_MIN = .25, EXTRA_MAX = 15;

// Acquisition tools: boost() is the extra sign-ups (a share of all sign-ups came through it), fee(c) what each such sign-up costs you.
const TRIAL = { cost: .5, conv: .08, tier: .03, stars: .04, min: .06, max: .16 }; // a trial user costs $0.50 of RAM, support and abuse; 8% convert, more with better support and reviews
const ACQ = {
  trial: { name: 'Free 24-hour trial', boost: () => .3, fee: () => TRIAL.cost / trialConv(), get note() { return `${Math.round(trialConv() * 100)}% of trial users convert (better support and reviews raise it); each sign-up it brings costs about ${money(TRIAL.cost / trialConv())} in trials that did not` } },
  referral: { name: 'Referral credits', boost: () => Math.min(.2, S.customers.length / 5000), fee: () => 7.5, need: () => S.customers.length >= 500, note: '$7.50 credit per referred sign-up; opens at 500 customers, up to +20% sign-ups' },
  affiliate: { name: 'Affiliate codes', boost: () => .6, fee: c => .75 * c.ram * c.price, note: 'creators earn 25% of a customer\'s first 3 months, so what they cost grows only with the sign-ups they bring (replaces flat YouTuber sponsorships)' },
};
// support quality: a monthly cost per customer, and customers put up with more
const SUPPORT_TIERS = [
  { name: 'Email only', perCust: 0, churn: 1 },
  { name: '24/7 live chat', perCust: .15, churn: .92 },
  { name: 'Dedicated engineer', perCust: .45, churn: .82 },
];
