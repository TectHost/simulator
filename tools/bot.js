// The balance bot shared by tools/simulate.js and tools/i18n-check.js: code to run inside the game, playing a simple strategy.
// onDay(), if defined in the game context, runs after every in-game day (the i18n checker renders the tabs there).
module.exports = (days, start) => `
// value pick: lowest price per unit of CPU speed at the current location
// Budget, Standard and Premium need separate servers: the bot buys for the grade with the least free RAM
const bestResell = (gb, k) => cheapest(resellAt(loc(S.at)).filter(r => r.ram === gb && grade(r) === k), r => r.mo / r.st)[0]?.id; // best price per CPU score
const freeFor = k => S.servers.filter(s => fits(s, k)).reduce((n, s) => n + s.ram - s.used, 0);
const needy = () => cheapest(GRADES, freeFor)[0];
const BUILD = { pre: { cpu: 'r9x', ram: 192, sto: 'nvme' }, std: { cpu: 'r5x', ram: 128, sto: 'sata' }, bud: { cpu: 'r5x', ram: 128, sto: 'hdd' } };
A.sel(${JSON.stringify(start)}); A.open(goodBudget(${JSON.stringify(start)})); for (const k of GRADES) A.resell(bestResell(16, k));
A.panel(1);
// what a player comparing buildings picks: a budget colo with the cheapest non-HDD reseller node, decent carriers breaking ties
function goodBudget(cid) {
  const score = ([k, f]) => Math.min(...resellNodesAt({ fac: k, city: cid }).filter(n => n.sto !== 'hdd').map(n => n.perGb)) - (f.carriers.some(c => CARRIERS[c].q >= 0) ? .1 : 0);
  return cheapest(facilitiesIn(cid).filter(([, f]) => f.type === 'budget'), score)[0][0];
}
function botCarrier(l) {
  const ok = FAC[l.fac].carriers.filter(k => !CARRIERS[k].stage && CARRIERS[k].q >= 0 && !CARRIERS[k].scrub && k !== 'subsea');
  const size = ok.filter(k => CARRIERS[k].gbps === (bwUsed(l) > 2 ? 10 : 1));
  return cheapest(size.length ? size : ok.length ? ok : FAC[l.fac].carriers, k => trMo(l, k))[0];
}
// IPv4 for own servers: the cheapest provider's biggest block it will assign
function botIps(l) {
  if (ipFree(l) >= 4) return;
  const o = paOffers(l)[0], n = o && [...o.sizes].reverse().find(n => paOk(o, n) && n <= 64);
  if (n) { S.ipAt = l.id; A.ipPa(o.prov + ',' + n); }
}
for (let i = 0; i < 24 * ${days}; i++) {
  tick();
  if (S.hour % 24) continue;
  const k = needy(), free = freeFor(k);
  for (const l of S.locs) {
    S.at = l.id;
    if (free < 16) {
      S.build = { ...BUILD[k] }; const b = buildSpec();
      if (S.stage >= 2 && S.money > b.cost + 3000) { const u = rackUse(l), c = rackCap(l); if (u.u + b.u > c.u || u.w + b.w > c.w) A.rack(1); botIps(l); A.build(); }
      else if (S.stage >= 1) { const r = cheapest(rentedAt(l).filter(r => grade(r) === k), r => r.mo / r.ram)[0]; if (r && S.money > 200) A.rent(r.id); }
      else if (bestResell(32, k)) A.resell(bestResell(32, k));
    }
    if (bwUsed(l) > bwCap(l) * .7 && S.money > 500) { S.sel = l.city; A.tr(botCarrier(l) + ',1'); }
  }
  A.stage();
  if (S.stage >= 1) { S.domain ||= 'sim.com'; if (!S.site.builder && !S.site.build) A.builder('freelance'); }
  if (S.stage >= 1 && !S.plans.pre.on) ['pre', 'mod', 'bed', 'net'].forEach(k => A.plan(k));
  if (S.locs.length < 2 && S.money > 5000) { A.sel('ash'); A.open(facOfType('ash', 'green')); }
  if (S.staff.support * 500 + 150 < S.customers.length && S.money > 6000) A.hire('support');
  for (const l of S.locs) if (!l.ddos && S.money > 4000) { S.sel = l.city; A.ddos(1); }
  if (!S.backups && S.money > 4000) A.backups(1);
  if (!S.mkt.forum && S.money > 3000) A.mkt('forum');
  if (S.stage >= 2 && !S.ipAddon.on) A.ipAddon('on');
  if (S.stage >= 2) for (const l of S.locs) botIps(l);
  for (const m of S.mail) if (m.deal?.status === 'open' && dealCheck(m.deal).ok) A.accept(m.id);
  if (typeof onDay === 'function') onDay();
}
`;
