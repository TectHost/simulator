// Incidents (pandemic, ransom DDoS, bad game versions, corrupted worlds), difficulty modes, start scenarios and scoring.
// Logic: js/core/hz2.js and js/core/mode.js, cards: js/ui/hz2.js. Gaps are in days; hard mode shortens them (MODES.inc).
const PAND = { first: 300, gap: [600, 900], days: 90, demand: 1.4 }; // a lockdown: sign-ups +40% for 3 months, parts arrive late (SUPPLY.lockdown)
SUPPLY.lockdown = { name: 'Lockdown', hidden: true, days: PAND.days, lead: [3, 7], hw: 1.1, text: 'A pandemic keeps everyone at home. Sign-ups are up 40% for about three months, but shipping is slow: parts take longer and hardware costs at least 10% more.' };
// ransom: an email asks for money (a share of monthly sales between min and max) within `wait` days, or a big attack follows. Paying stops it `pay` of the time.
const RANSOM = { first: 240, gap: [300, 500], minCust: 40, min: 2000, max: 10000, share: .5, wait: 5, pay: .4, x: 2 }; // x: attack size, times the stage's smallest attack
// a bad game release: `share` of the servers with customers crash for about a day (a sysadmin rolls back in hours)
const GBUG = { first: 60, gap: [250, 420], minCust: 20, share: .05, days: 2, fix: .7 };
FAULTS.bug = { name: 'Bad game version', w: 0, cost: () => 0, days: 1, fix: 1 }; // shown while a server is down from it (js/ui/used.js)
// a modpack corrupts a customer's world: a restore from backups costs staff time, without them a refund and a bad review
const WORLD = { rate: .0001, fix: 8, rep: 1, gone: .3 }; // rate: per customer a day
const MODES = {
  easy: { name: 'Easy', money: 5000, churn: .75, risk: .8, loan: 1, inc: .8, score: .7, text: 'You start with $5,000, customers leave 25% less and facility incidents are 20% rarer.' },
  normal: { name: 'Normal', money: 0, churn: 1, risk: 1, loan: 1, inc: 1, score: 1, text: 'The standard game.' },
  hard: { name: 'Hard', money: 0, churn: 1, risk: 1.5, loan: 1.5, inc: 1.5, score: 1.5, text: 'Loans cost 50% more, facility incidents are 50% more likely, events come more often, and the game saves only at payday.' },
};
const SCENARIOS = {
  garage: { name: 'Garage host', money: 1000, text: 'The standard start: $1,000 and a dream.' },
  exemp: { name: 'Ex-employee', money: 50000, text: 'You left a big host with $50,000 and one loyal client who follows you to your first server.' },
  failing: { name: 'Inherited a failing host', money: 3000, debt: 25000, rep: 15, text: 'You inherit a struggling host: $3,000 in the bank, a $25,000 loan and a poor reputation.' },
};
const SCORE = { profit: 50, cust: 8, up: 1000 }; // score = profit of the last 12 months / 50 + 8 a customer + up to 1,000 for uptime above 95%, times the mode
const NEWKEY = 'mchost-new', BOARD = 'mchost-board'; // options for the next new game, and the local leaderboard
