// Hardware faults with repair downtime, and BidBay, the used-hardware marketplace (data: FAULTS and USED in js/data/hardware.js).
// A server is offline (see online() in state.js) while s.down = { fault, days } (being repaired) or s.broken = fault (not repaired yet).
const faultCost = (s, k) => FAULTS[k].cost(s) * S.market.hw;
const pickFault = (skip = []) => pickWeighted(Object.entries(FAULTS).filter(([k]) => !skip.includes(k)).map(([k, f]) => [k, f.w]));
const contractOn = s => S.customers.some(c => c.sid === s.id && c.contract);

// daily: servers under repair count down (their customers may give up), owned and rented servers can break
function hwDaily() {
  hw2Daily();
  for (const s of S.servers) {
    rebuildTick(s);
    if (s.down) {
      if (--s.down.days > 0) { if (s.used) lostAt(loc(s.loc), OUTAGE_LOSS, `${s.name} stayed offline`, s.id); continue; }
      delete s.down;
      log(`<span class="good">${s.name} is repaired and back online.</span>`);
      continue;
    }
    if (s.broken || s.ship || s.kind === 'resell') continue;
    const p = FAIL * hwMult(s); // js/core/hw2.js
    if (Math.random() < p) hwFault(s);
  }
}

function hwFault(s, k = pickFault()) {
  const f = FAULTS[k], l = loc(s.loc), own = s.kind === 'own', warranty = own && !s.worn && S.hour - (s.since ?? S.hour) < WARRANTY_DAYS * 24;
  const hands = own && !isOwn(l) && !S.staff.sysadmin ? REMOTE_HANDS * rentMult(l) : 0; // the colo's technician swaps the part
  const bill = own && !warranty ? faultCost(s, k) : hands; // FAULTS costs already include a visit
  const back = S.insured && own && !warranty ? Math.max(0, bill - INSURANCE.deductible) * INSURANCE.cover : 0, cost = bill - back;
  const head = `${city(l.city).name}: ${s.name}: ${f.name}${cost ? ` (${money(cost)} repair${back ? `, insurance paid ${money(back)}` : ''})` : warranty ? ' (under warranty)' : ' (the provider pays)'}`;
  if (cost) { S.money -= cost; pop(-cost); }
  if (k === 'drive') rebuildStart(s);
  if (!f.days || f.spare?.(s)) return log(`${head}${f.spare?.(s) ? ', the spare part took over' : ''}. No downtime.`);
  const kit = own && (l.spares || 0) > 0; if (kit) l.spares--; // a spare kit on the shelf (js/core/power.js)
  s.down = { fault: k, days: s.kind === 'own' ? (kit ? Math.max(.25, f.days * SPARES.cut) : f.days) : 1 };
  const msg = `${head}, offline for ${s.down.days} day(s).`;
  if (!s.used) return log(`<span class="bad">${msg}</span>`);
  // backups restore the customers onto other servers with room; without them they wait, or lose their data
  const plan = bkOf(l) ? migrationPlan(s) : null;
  if (plan) { for (const [c, x, ram] of plan) moveCustomer(c, x, ram); return hitRep(1 + coldRep(l), `${msg} Backups restored ${plan.length} customers on other servers.`, l); }
  if (contractOn(s)) slaBreach(l);
  if (f.data && !bkOf(l)) { hitRep(8 * dataLossCut(), `${msg} Data lost: no backups!`, l); return lostAt(l, .6 * dataLossCut(), `data loss on ${s.name}`, s.id); }
  hitRep(3, `${msg} Its customers wait offline.`, l);
}

// ---- BidBay ----
const usedPrice = it => partsCost(it.cpu, it.ram, it.sto) * it.cut;
const oddsTier = p => p >= .8 ? ['t1', 'Likely fixable'] : p >= .6 ? ['t2', 'Maybe fixable'] : ['t3', 'Long shot'];
const rackFits = (l, cpu, ram) => { const u = rackUse(l), c = rackCap(l); return u.u + CHASSIS[CPUS[cpu].ch].u <= c.u && u.w + srvW({ kind: 'own', cpu, ram }) <= c.w; };

// new listings every USED.every days from Colocation on; unsold ones go away
function usedRefresh() {
  if (S.stage < 2 || S.bidbay && day() < S.bidbay.next) return;
  const cpus = Object.keys(CPUS).filter(k => !CPUS[k].stage);
  S.bidbay = { next: day() + USED.every, items: Array.from({ length: USED.n }, () => {
    const cpu = pick(cpus), broken = Math.random() < .4 ? pickFault(['fan', 'drive']) : null, [lo, hi] = USED[broken ? 'broken' : 'used'];
    return { id: S.nid++, cpu, ram: pick(RAM_STEPS.filter(r => r <= Math.min(CPUS[cpu].maxRam, USED.maxRam))), sto: pick(Object.keys(STORAGE)),
      broken, fix: broken ? clamp(FAULTS[broken].fix + (Math.random() - .5) * .3, .1, .97) : 1, // the real odds vary around the fault's
      cut: lo + Math.random() * (hi - lo), seller: pick(USED.sellers), rating: 90 + Math.floor(Math.random() * 11) };
  }) };
}

Object.assign(A, {
  bid(id) {
    const l = loc(S.at), it = S.bidbay?.items.find(x => x.id === +id);
    if (!l || !it || S.stage < 2 || !rackFits(l, it.cpu, it.ram)) return;
    const up = usedPrice(it) * (city(l.city).imp ?? 1), c = CPUS[it.cpu], sto = STORAGE[it.sto];
    if (S.money < up) return;
    S.bidbay.items = S.bidbay.items.filter(x => x !== it);
    addServer(l, { kind: 'own', worn: true, name: `Used ${c.name} ${it.ram} GB`, cpu: it.cpu, ram: it.ram, st: c.st, sto: it.sto,
      cpuName: c.name, cores: c.cores, ramType: c.ramType, disks: `${DRIVES}x ${sto.name} ${sto.kind}` }, up, 'bid:' + id);
    const s = S.servers[S.servers.length - 1];
    if (it.broken) Object.assign(s, { broken: it.broken, fix: it.fix });
    else if (Math.random() < USED.doa + (100 - it.rating) / 100) { // the seller said it worked
      const k = pickFault(['fan']);
      Object.assign(s, { broken: k, fix: FAULTS[k].fix });
      log(`<span class="bad">${s.name} from ${it.seller} arrived dead:</span> ${FAULTS[k].name}.`);
      toast(`<b>${s.name}</b> arrived dead: ${FAULTS[k].name}`, true);
    }
  },
  fix(id) {
    const s = S.servers.find(x => x.id === +id);
    if (!s?.broken) return;
    const f = FAULTS[s.broken], cost = faultCost(s, s.broken), scrap = s.up * USED.scrap;
    ask(`Repair ${s.name}?`, `${f.name}. Parts and remote hands: <b>${money(cost)}</b> · ${oddsTier(s.fix)[1]}.
      If it can't be fixed, that money is lost and the server is scrapped for ${money(scrap)}.`, 'Repair', () => repairNow(s));
  },
});

// pays the repair of a server bought broken; it comes back online or is scrapped. Returns an error string (shown in the dialog) or nothing
function repairNow(s) {
  const f = FAULTS[s.broken], cost = faultCost(s, s.broken), scrap = s.up * USED.scrap;
  if (S.money < cost) return `Not enough money: the repair costs ${money(cost)}.`;
  S.money -= cost; pop(-cost);
  if (Math.random() < s.fix) {
    s.down = { fault: s.broken, days: f.days || 1 }; delete s.broken; delete s.fix;
    log(`<span class="good">Repairing ${s.name}:</span> online in ${s.down.days} day(s).`);
    toast(`Fixable! <b>${s.name}</b> is online in ${s.down.days} day(s)`, 'build');
    return;
  }
  S.money += scrap; S.servers = S.servers.filter(x => x !== s);
  log(`<span class="bad">${s.name} is beyond repair.</span> Scrapped for ${money(scrap)}.`);
  toast(`<b>${s.name}</b> is beyond repair, scrapped for ${money(scrap)}`, true);
}
