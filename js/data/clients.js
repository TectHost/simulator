// Business clients who email you with bigger, contract-based requests.
const CLIENT_KINDS = [
  { kind: 'Network', suffix: ['Network', 'MC', 'Games'], cats: ['net', 'pre'], ram: [64, 256], about: 'a minigame network with a few thousand daily players' },
  { kind: 'Modpack studio', suffix: ['Studios', 'Modding', 'Packs'], cats: ['mod'], ram: [32, 128], about: 'a modpack team that hosts official servers for our packs' },
  { kind: 'Esports org', suffix: ['Esports', 'Gaming', 'League'], cats: ['pre'], ram: [16, 64], about: 'an esports organisation running Minecraft tournaments' },
  { kind: 'School district', suffix: ['Schools', 'Academy', 'Education'], cats: ['std', 'bed'], ram: [32, 96], about: 'a school district using Minecraft in classrooms' },
  { kind: 'Content creator', suffix: ['SMP', 'Crew', 'Live'], cats: ['pre', 'std'], ram: [16, 48], about: 'a group of streamers starting a new SMP season' },
  { kind: 'Bedrock community', suffix: ['Realm', 'Bedrock', 'Hub'], cats: ['bed'], ram: [16, 64], about: 'a console-first community on Bedrock' },
  { kind: 'Panel reseller', suffix: ['Hosting', 'Servers', 'Cloud'], cats: ['bud', 'std'], ram: [48, 200], res: true, about: 'a small host that resells capacity to its own customers under its own brand' },
  { kind: 'Game agency', suffix: ['Agency', 'Interactive', 'Labs'], cats: ['std', 'mod'], ram: [48, 160], about: 'an agency building branded Minecraft maps for big companies' },
];
const PEOPLE = ['Alex', 'Sam', 'Jordan', 'Taylor', 'Riley', 'Morgan', 'Casey', 'Jamie', 'Robin', 'Charlie', 'Noa', 'Kai'];
const DEAL_MONTHS = [3, 6, 12];
const DEAL_DAYS = 7; // days to answer before the offer expires
// about a third of offers come with an uptime SLA (picked from the client's name, so it never changes the random draws): the location must have kept `up` over the last year,
// the price is `premium` higher, and every outage credits `credit` of a month's bill instead of the usual 10%
const SLA = { chance: .3, tiers: [{ up: .999, premium: .08, credit: .25 }, { up: .9995, premium: .15, credit: .5 }, { up: .9999, premium: .22, credit: .5 }], plain: .1 };
const RES = { price: .6, exit: .0013 }; // resellers pay 40% under market and may leave on any day without notice or fee (about 4% a month)
const EXIT_FEE = .5; // ending a contract early costs this share of what is left on it

// Who signs up. w: share of sign-ups, churn: cancel rate against the average, tix: support tickets a month, ppg: players per GB of RAM.
// Weighted means: churn 0.99, tickets 0.15, 4.5 players per GB; bandwidth follows player density (the average stays 1 Mbps per GB).
const SEGMENTS = [
  { id: 'hobby', name: 'Hobbyist', w: .45, churn: 1.2, tix: .10, ppg: 2.5, about: 'a few friends, price-sensitive' },
  { id: 'comm', name: 'Community', w: .35, churn: .95, tix: .14, ppg: 5, about: 'a public server with regulars' },
  { id: 'biz', name: 'Business', w: .20, churn: .6, tix: .28, ppg: 8, about: 'a network or brand that expects support' },
];
const MEAN_PPG = 4.475;
