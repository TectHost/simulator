// The simulation: customer demand, placement, daily accrual, monthly settlement, incidents and reputation.
const catRate = k => S.plans[k].on ? CATS[k].w * S.market.cat[k].d * clamp((marketPrice(k) / S.plans[k].price) ** 2, .15, 3) : 0;
const mktMult = () => 1 + sum(Object.keys(MKT).filter(k => S.mkt[k]), k => MKT[k].add);

// arrivals per hour, before latency filtering
function demand() {
  return 0.2 * WEB[S.web].mult * mktMult() * (0.4 + S.rep / 100) * (1 + S.stage * 0.5) * (S.domain ? 1 : 0.6)
    * PANELS[S.panel].sign * (1 + S.staff.sales * .1) * sum(Object.keys(CATS), catRate);
}

function signChance(reg, l) {
  const c = city(l.city);
  let r = Math.max(reach(reg, c.reg), c.bridge?.[reg] ?? 0);
  if (reg !== c.reg) r += CARRIERS.subsea.reach * Math.min(l.tr.subsea || 0, 2);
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
  const order = [...S.locs].sort((a, b) => signChance(reg, b) - signChance(reg, a));
  for (const l of order) {
    const srv = S.servers.find(s => s.loc === l.id && s.ram - s.used >= ram && fits(s, cat));
    if (!srv) continue;
    srv.used += ram;
    S.customers.push({ id: S.nid++, name, cat, ram, reg, price: S.plans[cat].price, sid: srv.id, loc: l.id, since: day() });
    log(`<span class="good">New ${CATS[cat].name}:</span> ${name} from ${REGIONS[reg][0]} (${ram} GB in ${city(l.city).name})`);
    toast(`New ${CATS[cat].name} customer <b>${name}</b> · ${ram} GB · ${city(l.city).name}`);
    return;
  }
  S.lost++;
  const why = S.servers.some(s => fits(s, cat)) ? 'no free capacity' : `no hardware for ${CATS[cat].name} (${CATS[cat].need})`;
  log(`<span class="bad">Lost sale:</span> ${name} wanted ${ram} GB ${CATS[cat].name}: ${why}.`);
  toast(`Lost sale: <b>${name}</b>, ${why}`, true);
}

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

function daily() {
  S.ledger.rev += monthlyRev() / MONTH;
  S.ledger.cost += monthlyCosts() / MONTH;
  S.customers = S.customers.filter(c => {
    if (c.contract) return true; // contract clients leave only when the contract ends
    const p = 0.004 + Math.max(0, c.price / marketPrice(c.cat) - 1) * 0.03 + (100 - S.rep) / 100 * 0.01;
    if (Math.random() >= p) return true;
    removeCustomer(c);
    log(`<span class="bad">Cancelled:</span> ${c.name}`);
    return false;
  });
  for (const l of S.locs) {
    const c = city(l.city), use = bwUsed(l);
    if (!use) continue;
    const down = {};
    for (const [k] of trUnits(l)) if (Math.random() < CARRIERS[k].down * (1 - .15 * S.staff.neteng)) down[k] = 1;
    const capNow = bwCap(l, down), names = Object.keys(down).map(k => CARRIERS[k].name).join(', ');
    const big = 3 + Math.min(8, Math.round(use * 4));
    if (Math.random() < FAC[l.fac].risk + c.risk) { hitRep(big, `${c.name}: facility outage!`); slaBreach(l); }
    else if (capNow === 0) { hitRep(big, `${c.name}: all transit down (${names})!`); slaBreach(l); }
    else if (use > capNow) { hitRep(2, `${c.name}: network congested${names ? ` (${names} down)` : ''}.`); slaBreach(l); }
    else if (names) log(`${c.name}: ${names} went down, traffic rerouted.`);
  }
  for (const s of S.servers.filter(s => s.kind === 'own')) {
    if (Math.random() > FAIL * (CPUS[s.cpu].ecc ? .5 : 1)) continue;
    S.money -= REPAIR;
    hitRep(s.used ? 3 : 0, `${s.name} hardware failure (${money(REPAIR)} repair).`);
  }
  if (S.customers.length > 5 && Math.random() < Math.min(.15, .02 + S.customers.length / 2000)) {
    if (Math.random() < DDOS[S.ddos].block) log('DDoS attack blocked by your protection.');
    else hitRep(6, 'DDoS attack! Servers lagged out.');
  }
  fadeMarket();
  announce();
  dailyMail();
  if (dayOfMonth() === MONTH) monthEnd();
  save();
}

// the month's revenue and costs hit the bank account at once
function monthEnd() {
  const { rev, cost } = S.ledger, profit = rev - cost;
  S.money += profit;
  pop(profit);
  S.history.unshift({ month: month(), rev, cost, customers: S.customers.length });
  S.history.length = Math.min(S.history.length, 24);
  S.ledger = { rev: 0, cost: 0 };
  driftMarket();
  mail('Bank', `Statement for month ${month()}: ${profit >= 0 ? '+' : ''}${money(profit)}`,
    `Revenue: ${money(rev)}
Costs: ${money(cost)}
Profit: ${money(profit)}

New balance: ${money(S.money)}` +
    (S.money < 0 ? `

Your account is overdrawn. Below ${money(-2500)} we will close it.` : ''));
  if (S.money < -2500) { S.over = true; speed = 0; log('<span class="bad">Bankrupt.</span> The bank closed your account.'); }
}

function repTarget() {
  const load = S.customers.length / (S.staff.support * 500 + 150);
  const q = S.locs.length ? sum(S.locs, quality) / S.locs.length : 0;
  return clamp(40 + Math.min(25, S.staff.support * 5) - clamp((load - 1) * 10, 0, 25) + DDOS[S.ddos].rep
    + BACKUPS[S.backups].rep + S.web * 3 + PANELS[S.panel].rep + q, 0, 100);
}

function tick() {
  S.hour++;
  if (Math.random() < demand()) newCustomer();
  S.rep += (repTarget() - S.rep) * 0.005;
  if (S.hour % 24 === 0) { daily(); render(); } else renderStats();
}
