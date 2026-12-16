// Planning tools (display only, no balance change): cost per GB per location, a scenario for a new location, the hardware refresh
// planner, an undo for "match all prices", bulk fleet actions and saved server builds. UI in js/ui/planner.js.
const AMORT_MONTHS = 36; // owned hardware is spread over 3 years in the cost per GB
const REFRESH_YEARS = 4, REFRESH_PAYBACK = 36; // flag a server this old when a new one would pay for itself within 3 years in power
const PRICE_UNDO_MS = 10000, MAX_PRESETS = 6;
let priceUndo = null; // { at, prices } of the last "match all"; a view setting, not saved
let bulk = { loc: '', grade: '', age: '', pick: [] }; // fleet filter and the ticked servers; a view setting, not saved

// what one GB of RAM costs you a month at each location you run, with owned hardware spread over 3 years
function gbCosts() {
  return cheapest(S.locs.map(l => {
    const srv = srvAt(l), gb = sum(srv, s => s.ram), c = locCosts(l), hw = sum(srv.filter(s => s.kind === 'own'), s => s.up) / AMORT_MONTHS;
    return { l, gb, power: c.Power, space: c['Space & racks'], tr: c['IP transit'], hw, total: sum(Object.values(c), x => x) + hw };
  }).filter(r => r.gb > 0).map(r => ({ ...r, perGb: r.total / r.gb })), r => r.perGb);
}
const avgSale = () => S.customers.length ? sum(S.customers, c => c.ram * c.price) / S.customers.length : marketPrice('bud') * 4; // a customer's monthly bill

// n servers of the current build in facility F of city c: space, power and hardware a month (transit and staff not included)
function scenario(F, c, n) {
  const b = buildSpec(), rate = infl() * fxOf(c.reg), imp = c.imp ?? 1;
  const racks = Math.max(1, Math.ceil(n * b.u / 42), Math.ceil(n * b.w / 1000 / F.kw));
  const space = (F.fee + racks * F.rack) * c.rent * rate, power = n * b.w / 1000 * 720 * c.kwh * F.pue * rate * (S.market.power?.[c.reg] ?? 1);
  const hw = n * b.cost * imp / AMORT_MONTHS, total = space + power + hw, gb = n * b.ram;
  return { racks, space, power, hw, total, gb, need: Math.ceil(total / avgSale()), fit: Math.floor(gb / Math.max(1, avgSale() / marketPrice('bud'))) };
}

// owned servers past REFRESH_YEARS: the power they waste against a same-size new one, and how long a replacement takes to pay back
function refreshList() {
  return S.servers.filter(s => s.kind === 'own' && ageY(s) >= REFRESH_YEARS && CPUS[s.cpu]).map(s => {
    const extra = srvMo(s) * (1 - 1 / genWatts(s)), imp = city(loc(s.loc).city).imp ?? 1;
    const net = Math.max(0, partsCost(s.cpu, s.ram, STORAGE[s.sto] ? s.sto : 'nvme') * imp - resale(s));
    const payback = extra > 0 ? net / extra : Infinity;
    return { s, extra, net, payback, flag: payback <= REFRESH_PAYBACK };
  }).sort((a, b) => a.payback - b.payback);
}

const ageBand = s => { const y = ageY(s); return y < 1 ? 'new' : y < REFRESH_YEARS ? 'mid' : 'old'; };
const bulkList = () => S.servers.filter(s => (!bulk.loc || s.loc === +bulk.loc) && (!bulk.grade || (STORAGE[s.sto] ? grade(s) : 'bud') === bulk.grade) && (!bulk.age || ageBand(s) === bulk.age));

Object.assign(A, {
  matchAll() {
    priceUndo = { at: Date.now(), prices: Object.fromEntries(Object.keys(CATS).map(k => [k, S.plans[k].price])) };
    for (const k of Object.keys(CATS)) A.match(k);
    toast('All plans set to the market price. Undo for 10 seconds on the Plans tab.', 'good');
    setTimeout(render, PRICE_UNDO_MS + 100);
  },
  undoPrices() {
    if (!priceUndo || Date.now() - priceUndo.at > PRICE_UNDO_MS) return;
    for (const [k, p] of Object.entries(priceUndo.prices)) S.plans[k].price = p;
    priceUndo = null;
  },
  bulkF(arg) { const [k, v] = arg.split(':'); bulk[k] = bulk[k] === v ? '' : v; bulk.pick = []; },
  bulkPick(id) { bulk.pick = bulk.pick.includes(+id) ? bulk.pick.filter(x => x !== +id) : [...bulk.pick, +id]; },
  bulkAll() { const ids = bulkList().map(s => s.id); bulk.pick = bulk.pick.length === ids.length ? [] : ids; },
  // empty servers go to the inventory or are cancelled; busy ones first move their clients if the rest has room
  bulkCancel() {
    let n = 0, stay = 0;
    for (const id of bulk.pick) {
      const s = S.servers.find(x => x.id === id); if (!s) continue;
      const plan = s.used ? migrationPlan(s) : [];
      if (plan) { if (s.used) migrateOff(s, plan); else retire(s); n++; } else stay++;
    }
    bulk.pick = [];
    notice('Bulk cancel', `${n} server(s) removed.${stay ? ` ${stay} stay: no room left for their clients.` : ''}`);
  },
  presetSave() {
    const b = S.build, p = (S.presets ??= []);
    if (p.length >= MAX_PRESETS || p.some(x => x.cpu === b.cpu && x.ram === b.ram && x.sto === b.sto)) return;
    p.push({ cpu: b.cpu, ram: b.ram, sto: b.sto });
  },
  presetBuy(i) { const p = S.presets?.[+i]; if (!p) return; Object.assign(S.build, p); A.build(); },
  presetDel(i) { S.presets?.splice(+i, 1); },
});
