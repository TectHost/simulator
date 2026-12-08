// The simulation: customer demand, placement, daily accrual, monthly settlement, incidents and reputation.
const catRate = k => S.plans[k].on ? CATS[k].w * S.market.cat[k].d * clamp((marketPrice(k) / S.plans[k].price) ** 2, .15, 3) : 0;
const mktMult = () => 1 + sum(Object.keys(MKT).filter(k => S.mkt[k]), k => MKT[k].add);

// how players find you: the upstream marketplace while reselling, then your own domain (×0.6 without) and website
const presence = () => S.stage === 0 ? MARKETPLACE : WEB[S.web].mult * (S.domain ? 1 : .6);

// arrivals per hour, before latency filtering
function demand() {
  return 0.2 * presence() * mktMult() * (0.4 + S.rep / 100) * (1 + S.stage * 0.5)
    * PANELS[S.panel].sign * (1 + S.staff.sales * .1) * sum(Object.keys(CATS), catRate);
}

function signChance(reg, l) {
  const c = city(l.city);
  let r = Math.max(reach(reg, c.reg), c.bridge?.[reg] ?? 0);
  if (reg !== c.reg) r += CARRIERS.subsea.reach * Math.min(l.tr.subsea || 0, 2);
  for (const k of cablesAt(l)) r = Math.max(r, reach(reg, city(cablePeer(k, l).city).reg) * CABLE.reach);
  return Math.min(1, r * FAC[l.fac].sign * (c.sign ?? 1));
}
const bestChance = reg => Math.max(0, ...S.locs.map(l => signChance(reg, l)));
const coverage = () => sum(Object.entries(REGIONS), ([r, [, w]]) => w * bestChance(r));

function pickWeighted(entries) { // [[key, weight]]
  let x = Math.random() * sum(entries, e => e[1]);
  for (const [k, w] of entries) if ((x -= w) <= 0) return k;
  return entries[entries.length - 1][0];
}

function newCustomer() {
  const cats = Object.keys(CATS).map(k => [k, catRate(k)]).filter(e => e[1] > 0);
  if (!S.locs.length || !cats.length) return;
  const cat = pickWeighted(cats), reg = pickWeighted(Object.entries(REGIONS).map(([r, [, w]]) => [r, w]));
  const ram = pick(CATS[cat].sizes), name = `${pick(N1)}${pick(N2)} ${pick(N3)}`;
  if (Math.random() > bestChance(reg)) { S.far++; return; } // too much latency, went to a competitor
  const ok = s => online(s) && s.ram - s.used >= ram && fits(s, cat);
  const room = S.locs.map(l => [l, signChance(reg, l), sum(S.servers.filter(s => s.loc === l.id && ok(s)), s => s.ram - s.used)]).filter(e => e[2] > 0);
  // locations about as close as the best one share the customer by free room, so equally good sites fill together
  const best = Math.max(0, ...room.map(e => e[1])), near = room.filter(e => e[1] >= best * .9);
  if (near.length) {
    const l = pickWeighted(near.map(e => [e[0], e[2]])), srv = S.servers.find(s => s.loc === l.id && ok(s));
    srv.used += ram;
    netAlert(l);
    S.customers.push({ id: S.nid++, name, cat, ram, reg, price: S.plans[cat].price, sid: srv.id, loc: l.id, since: day() });
    log(`<span class="good">New ${CATS[cat].name}:</span> ${name} from ${REGIONS[reg][0]} (${ram} GB in ${city(l.city).name})`);
    return;
  }
  S.lost++;
  const why = S.servers.some(s => fits(s, cat)) ? 'no free capacity' : `no hardware for ${CATS[cat].name} (${CATS[cat].need})`;
  log(`<span class="bad">Lost sale:</span> ${name} wanted ${ram} GB ${CATS[cat].name}: ${why}.`);
  toast(`Lost sale: <b>${name}</b>, ${why}`, true);
}

// ---- churn ----
const tenureMult = c => { const d = day() - c.since; return d < MONTH ? CHURN.fresh : d > 6 * MONTH ? CHURN.loyal : 1; };
const repMult = () => .5 + (100 - S.rep) / 100;
const churnChance = c => CHURN.base * (c.price / marketPrice(c.cat)) ** CHURN.elastic * tenureMult(c) * repMult();
// chance a customer leaves when their bill moves to now (the plan's current price)
const hikeChance = (c, now = S.plans[c.cat].price) => now <= c.price ? 0
  : Math.min(1, Math.min(HIKE.max, (now / c.price - 1) * HIKE.rise + Math.max(0, now / marketPrice(c.cat) - 1) * HIKE.over) * tenureMult(c) * repMult());

// month end: plan price changes reach existing customers (contracts keep their price); a rise makes some leave
function reprice() {
  let moved = 0;
  const left = [];
  S.customers = S.customers.filter(c => {
    const now = S.plans[c.cat].price;
    if (c.contract || c.price === now) return true;
    if (Math.random() < hikeChance(c, now)) { removeCustomer(c); left.push(c.name); return false; }
    c.price = now; moved++;
    return true;
  });
  if (!moved && !left.length) return;
  log(`Repriced ${moved} customers to your current plan prices${left.length ? `, <span class="bad">${left.length} cancelled over the rise</span> (${left.slice(0, 5).join(', ')}${left.length > 5 ? ', ...' : ''})` : ''}.`);
  if (left.length) toast(`<b>${left.length}</b> customers left over your price rise`, true);
}

// moves ram GB of a customer row to server `to`; less than the whole row splits it (contract RAM may span servers, as when signed)
function moveCustomer(c, to, ram = c.ram) {
  S.servers.find(x => x.id === c.sid).used -= ram;
  to.used += ram;
  if (ram < c.ram) { c.ram -= ram; S.customers.push({ ...c, id: S.nid++, ram, sid: to.id, loc: to.loc }); return; }
  c.sid = to.id; c.loc = to.loc;
}

// where every client on server s can go ([customer, server, GB] moves), or null if someone doesn't fit: other servers with room
// that meet the plan, same location first (contracts must stay there), then the location that reaches the client's region best;
// biggest clients first. A game server moves whole; contract RAM may be split over several servers. why.c: the client that didn't fit
function migrationPlan(s, why = {}) {
  const free = new Map(S.servers.filter(x => x !== s && online(x)).map(x => [x, x.ram - x.used])), moves = [];
  for (const c of S.customers.filter(c => c.sid === s.id).sort((a, b) => b.ram - a.ram)) {
    const ok = [...free.keys()].filter(x => free.get(x) > 0 && fits(x, c.cat) && (x.loc === s.loc || !c.contract))
      .sort((a, b) => (b.loc === s.loc) - (a.loc === s.loc) || signChance(c.reg, loc(b.loc)) - signChance(c.reg, loc(a.loc)));
    const to = ok.find(x => free.get(x) >= c.ram);
    if (to) { free.set(to, free.get(to) - c.ram); moves.push([c, to, c.ram]); continue; }
    if (!c.contract || sum(ok, x => free.get(x)) < c.ram) { why.c = c; why.gap = Math.max(0, ...ok.map(x => free.get(x))); return null; }
    let left = c.ram;
    for (const x of cheapest(ok, x => -free.get(x))) { // biggest gaps first, so the contract spans as few servers as it can
      const take = Math.min(left, free.get(x));
      free.set(x, free.get(x) - take); moves.push([c, x, take]);
      if (!(left -= take)) break;
    }
  }
  return moves;
}
// why migrationPlan(s, why) found no room: the Stock table sums free RAM, but a game server needs it in one place
const stuckText = (s, { c, gap }) => `<b>${c.name}</b> needs ${c.ram} GB on a ${CATS[c.cat].name} server (${CATS[c.cat].need})${c.contract
  ? ` in ${city(loc(s.loc).city).name}: contracts stay in their location, and the free space there adds up to less`
  : `, in one piece: a game server can't be split over two machines, and the biggest free space is ${gap} GB`}. Add a server first.`;

function removeCustomer(c) {
  const s = S.servers.find(x => x.id === c.sid);
  if (s) s.used -= c.ram;
}

// sysadmins and backups soften incidents
function hitRep(n, msg) {
  n = Math.ceil(n * (1 - BACKUPS[S.backups].cut) * (1 - .1 * S.staff.sysadmin));
  S.rep = Math.max(0, S.rep - n);
  log(`<span class="bad">${msg}</span> Reputation -${n}.`);
  toast(`${msg} Rep -${n}`, true);
}

// customers at a location (or only on server sid) with no or bad connectivity cancel; contract clients get SLA credits instead
function lostAt(l, chance, why, sid) {
  const gone = [];
  S.customers = S.customers.filter(x => {
    if (x.loc !== l.id || sid && x.sid !== sid || x.contract || Math.random() >= chance) return true;
    removeCustomer(x); gone.push(x.name);
    return false;
  });
  if (!gone.length) return;
  log(`<span class="bad">${gone.length} cancelled after ${why}:</span> ${gone.slice(0, 5).join(', ')}${gone.length > 5 ? ', ...' : ''}`);
  toast(`<b>${gone.length}</b> customers left after ${why}`, true);
}

// warns once each time a location's network goes over 85% or runs full (checked on sign-ups and daily)
function netAlert(l) {
  const f = bwUsed(l) / (bwCap(l) + cableSpare(l)), lvl = f >= 1 ? 2 : f >= NET_WARN ? 1 : 0, c = city(l.city).name;
  if (lvl > (l.netWarn || 0)) {
    const msg = lvl === 2 ? `${c} network is full (${pct(f)}): customers lag and cancel. Add IP transit on the Map.`
      : `${c} network at ${pct(f)}. Add IP transit before it fills up.`;
    log(`<span class="bad">${msg}</span>`);
    toast(msg, lvl === 2 ? 'alarm' : true);
  }
  l.netWarn = lvl;
}

// Gbps a location filters: its DDoS tier plus DDoS-filtered transit ports
const ddosCap = l => DDOS[l.ddos].gbps + sum(Object.entries(l.tr), ([k, n]) => (CARRIERS[k].scrub || 0) * n);

// protection absorbs up to its tier's Gbps; the rest must fit in spare transit (plus cable spare) or the location goes down
function ddosAttack(l, gbps) {
  const c = city(l.city), left = gbps - ddosCap(l), spare = Math.max(0, bwCap(l) - bwUsed(l)) + cableSpare(l), size = `${gbps.toFixed(1)} Gbps`;
  if (left <= 0) return log(`${c.name}: ${size} DDoS attack absorbed by your filtering.`);
  if (left <= spare) return hitRep(1, `${c.name}: ${size} DDoS attack, ${left.toFixed(1)} Gbps got past your filters into spare transit. Some lag.`);
  hitRep(6 + Math.min(10, Math.round(left / 5)), `${c.name}: ${size} DDoS attack knocked the location offline!`);
  sfx('alarm');
  slaBreach(l);
  lostAt(l, OUTAGE_LOSS, `the attack on ${c.name}`);
}

function daily() {
  S.ledger.rev += monthlyRev() / MONTH;
  S.ledger.cost += monthlyCosts() / MONTH;
  S.customers = S.customers.filter(c => {
    if (c.contract) return true; // contract clients leave only when the contract ends
    if (Math.random() >= churnChance(c)) return true;
    removeCustomer(c);
    log(`<span class="bad">Cancelled:</span> ${c.name}`);
    return false;
  });
  for (const l of S.locs) {
    const c = city(l.city), use = bwUsed(l);
    if (!use) { l.netWarn = 0; continue; }
    const down = {};
    for (const [k] of trUnits(l)) if (Math.random() < CARRIERS[k].down * (1 - .15 * S.staff.neteng)) down[k] = 1;
    const capNow = bwCap(l, down) + cableSpare(l), names = Object.keys(down).map(k => CARRIERS[k].name).join(', ');
    const big = 3 + Math.min(8, Math.round(use * 4));
    if (Math.random() < outageRisk(l)) { hitRep(big, `${c.name}: facility outage!`); slaBreach(l); lostAt(l, OUTAGE_LOSS, `the outage in ${c.name}`); }
    else if (capNow === 0) { hitRep(big, `${c.name}: all transit down (${names})!`); slaBreach(l); lostAt(l, OUTAGE_LOSS, `${c.name} went offline`); }
    else if (use > capNow) {
      hitRep(2, `${c.name}: network congested${names ? ` (${names} down)` : ''}.`); slaBreach(l);
      lostAt(l, LAG_LOSS * Math.min(3, use / capNow), `lag in ${c.name}`); // the more overloaded, the more leave
    }
    else if (names) log(`${c.name}: ${names} went down, traffic rerouted.`);
    netAlert(l);
  }
  hwDaily();
  usedRefresh();
  if (S.customers.length > 5 && Math.random() < Math.min(.15, .02 + S.customers.length / 2000)) {
    const target = pickWeighted(S.locs.map(l => [l, custAt(l).length]).filter(e => e[1]));
    ddosAttack(target, ATTACK_GBPS[S.stage] * 2 ** (Math.random() * 4));
  }
  fadeMarket();
  announce();
  dailyMail();
  if (dayOfMonth() === MONTH) monthEnd();
  // dashboard charts: one point a day, the last 90 days (older saves start the list here)
  (S.trend ??= []).push({ d: day(), cash: Math.round(S.money + S.ledger.rev - S.ledger.cost), cust: S.customers.length });
  if (S.trend.length > MONTH * 3) S.trend.shift();
  save();
}

// the month's revenue and costs hit the bank account at once
function monthEnd() {
  const { rev, cost } = S.ledger, profit = rev - cost;
  S.money += profit;
  pop(profit);
  toast(`Payday: <b>${profit >= 0 ? '+' : ''}${money(profit)}</b> paid into your balance`, profit >= 0 ? 'coin' : 'bad');
  S.history.unshift({ month: month(), rev, cost, customers: S.customers.length });
  S.history.length = Math.min(S.history.length, 24);
  S.ledger = { rev: 0, cost: 0 };
  reprice();
  driftMarket();
  mail('Bank', `Statement for month ${month()}: ${profit >= 0 ? '+' : ''}${money(profit)}`,
    `Revenue: ${money(rev)}
Costs: ${money(cost)}
Profit: ${money(profit)}

New balance: ${money(S.money)}` +
    (S.money < 0 ? `

Your account is overdrawn. Below ${money(-2500)} we will close it.` : ''), null, 'bank');
  if (S.money < -2500) { S.over = true; speed = 0; log('<span class="bad">Bankrupt.</span> The bank closed your account.'); }
}

// players judge DDoS protection where their own server runs
const ddosRep = () => S.customers.length ? sum(S.customers, c => DDOS[loc(c.loc).ddos].rep) / S.customers.length : 0;

function repTarget() {
  const load = S.customers.length / (S.staff.support * 500 + 150);
  const q = S.locs.length ? sum(S.locs, quality) / S.locs.length : 0;
  return clamp(40 + Math.min(25, S.staff.support * 5) - clamp((load - 1) * 10, 0, 25) + ddosRep()
    + BACKUPS[S.backups].rep + (S.stage === 0 ? 3 : S.web * 3) + PANELS[S.panel].rep + q, 0, 100);
}

function tick() {
  S.hour++;
  if (Math.random() < demand()) newCustomer();
  S.rep += (repTarget() - S.rep) * 0.005;
  if (S.hour % 24 === 0) { daily(); render(); } else renderStats();
}
