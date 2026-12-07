// Business clients who email you with bigger, contract-based requests.
const CLIENT_KINDS = [
  { kind: 'Network', suffix: ['Network', 'MC', 'Games'], cats: ['net', 'pre'], ram: [64, 256], about: 'a minigame network with a few thousand daily players' },
  { kind: 'Modpack studio', suffix: ['Studios', 'Modding', 'Packs'], cats: ['mod'], ram: [32, 128], about: 'a modpack team that hosts official servers for our packs' },
  { kind: 'Esports org', suffix: ['Esports', 'Gaming', 'League'], cats: ['pre'], ram: [16, 64], about: 'an esports organisation running Minecraft tournaments' },
  { kind: 'School district', suffix: ['Schools', 'Academy', 'Education'], cats: ['std', 'bed'], ram: [32, 96], about: 'a school district using Minecraft in classrooms' },
  { kind: 'Content creator', suffix: ['SMP', 'Crew', 'Live'], cats: ['pre', 'std'], ram: [16, 48], about: 'a group of streamers starting a new SMP season' },
  { kind: 'Bedrock community', suffix: ['Realm', 'Bedrock', 'Hub'], cats: ['bed'], ram: [16, 64], about: 'a console-first community on Bedrock' },
  { kind: 'Game agency', suffix: ['Agency', 'Interactive', 'Labs'], cats: ['std', 'mod'], ram: [48, 160], about: 'an agency building branded Minecraft maps for big companies' },
];
const PEOPLE = ['Alex', 'Sam', 'Jordan', 'Taylor', 'Riley', 'Morgan', 'Casey', 'Jamie', 'Robin', 'Charlie', 'Noa', 'Kai'];
const DEAL_MONTHS = [3, 6, 12];
const DEAL_DAYS = 7; // days to answer before the offer expires
const EXIT_FEE = .5; // ending a contract early costs this share of what is left on it
