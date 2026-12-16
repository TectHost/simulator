// Managers who run part of the company by your rules (STAFF in js/data/business.js): capacity planner, facility manager, CFO.
// Their Rules buttons are listed in STAFF_RULES (js/core/staff.js); defaults are PLANNER_DEFAULT, FM_DEFAULT and CFO_DEFAULT.

// ---- capacity planner ----
const PLANNER_SRC = { cheap: 'Cheapest per GB, rented or reseller', rent: 'Rented dedicated servers only', resell: 'Reseller slices only' };
const planRoom = k => { const srv = S.servers.filter(s => intake(s) && fits(s, k)); return { ram: sum(srv, s => s.ram * ovs(loc(s.loc))), free: sum(srv, freeRam) }; };

// the cheapest offer per GB that can host plan k, at the location with the most of its customers first (anywhere else if none fits there)
function plannerOffer(k) {
  const src = S.planner.src, offers = l => [...src !== 'resell' && S.stage >= 1 ? rentedAt(l).map(o => [l, o, takeRent]) : [],
    ...src !== 'rent' ? resellAt(l).map(o => [l, o, takeResell]) : []].filter(([, o]) => fits(o, k) && S.money >= (o.up || 0));
  const locs = cheapest(S.locs, l => -custAt(l).filter(c => c.cat === k).length);
  for (const l of locs) { const o = cheapest(offers(l), ([, o]) => o.mo / o.ram)[0]; if (o) return o; }
}

function plannerDaily() {
  const P = S.planner;
  if (P.m !== month()) Object.assign(P, { m: month(), used: 0 }); // the budget starts over every month
  for (const k of Object.keys(CATS).filter(k => S.plans[k].on)) {
    for (let i = 0; i < 5; i++) { // shortcut: at most 5 servers per plan a day
      const { ram, free } = planRoom(k);
      if (ram && free >= P.free / 100 * ram) break;
      const o = plannerOffer(k);
      if (!o) { staffLog('planner', `Capacity planner: ${CATS[k].name} is low on room and no server you can afford fits it.`, true); break; }
      if (P.used + o[1].mo > P.budget) { staffLog('planner', `Capacity planner: ${CATS[k].name} is low on room but this month's budget is used.`, true); break; }
      o[2](o[0], o[1]);
      P.used += o[1].mo;
      staffLog('planner', `Capacity planner: ${CATS[k].name} was down to ${ram ? pct(free / ram) : '0%'} free room, added ${o[1].ram} GB in ${city(o[0].city).name} for ${money(o[1].mo)}/mo.`);
    }
  }
}

// ---- facility manager ----
function fmDaily() {
  for (const l of S.locs) {
    if ((l.red ?? 0) < S.fm.red && !setRed(l, S.fm.red)) staffLog('facility', `Facility manager: waiting for money to raise power redundancy in ${city(l.city).name}.`, true); // js/ui/redundancy.js
    if ((l.core ?? 0) < S.fm.core) { l.core = S.fm.core; staffLog('facility', `Facility manager: ${city(l.city).name} core network set to ${NETCORE[l.core].name}.`); }
    if ((l.smoke ?? 0) < S.fm.smoke) { l.smoke = S.fm.smoke; staffLog('facility', `Facility manager: ${city(l.city).name} fire detection set to ${FIREDET[l.smoke].name}.`); }
  }
}

// ---- CFO: works on the cash you will have once this month's bill is settled ----
function cfoDaily() {
  const C = S.cfo, cash = () => S.money + S.ledger.rev - S.ledger.cost;
  if (C.borrow && dayOfMonth() === MONTH && cash() < 0) { // monthEnd runs right after: don't let it close the account
    const n = Math.min(C.buffer - cash(), LOAN_LIMIT[S.stage] - S.debt);
    if (n > 0) { A.borrow(Math.ceil(n)); mail('CFO', 'Borrowed to cover the month', `This month would have ended at ${money(cash() - Math.ceil(n))}, so I borrowed ${money(Math.ceil(n))}. Debt is now ${money(S.debt)}.`, null, 'bank'); }
  }
  if (C.repay && S.debt > 0 && cash() - C.buffer >= 100) { const n = Math.floor(Math.min(cash() - C.buffer, S.money)); if (n > 0) { A.repay(n); staffLog('cfo', `CFO: repaid ${money(n)} of the loan.`); } }
}

const plannerSummary = () => [`Keeps ${S.planner.free}% free`, PLANNER_SRC[S.planner.src], `Budget ${money(S.planner.budget)}/mo, ${money(S.planner.m === month() ? S.planner.used || 0 : 0)} used`].map(p => `<span>${p}</span>`).join(' · ');
const fmSummary = () => [REDUNDANCY[S.fm.red].name, NETCORE[S.fm.core].name, FIREDET[S.fm.smoke].name].map(p => `<span>${p}</span>`).join(' · ');
const cfoSummary = () => [`Buffer ${money(S.cfo.buffer)}`, S.cfo.repay ? 'Repays loans' : 'No repaying', S.cfo.borrow ? 'Borrows to avoid overdraft' : 'No borrowing'].map(p => `<span>${p}</span>`).join(' · ');
Object.assign(STAFF_RULES, { planner: ['plannerCfg', plannerSummary], facility: ['fmCfg', fmSummary], cfo: ['cfoCfg', cfoSummary] });

const onOff = (name, label, on, yes, no) => ({ name, label, value: on ? '1' : '', options: [['1', yes], ['', no]] });
const tiers = list => list.map((t, i) => [String(i), t.name]);
Object.assign(A, {
  plannerCfg() {
    const P = S.planner;
    modal({ title: 'Capacity planner rules', ok: 'Save', body: 'Every day, each plan you sell that has less free room than you set here gets more servers, until the monthly budget is used.',
      fields: [
        { name: 'free', label: 'Keep this % of each plan\'s room free (5-60)', value: String(P.free), max: 2 },
        { name: 'src', label: 'Add', value: P.src, options: Object.entries(PLANNER_SRC) },
        { name: 'budget', label: 'Most new monthly cost it may add each month, $', value: String(P.budget), max: 7 },
      ],
      onOk({ free, src, budget }) {
        if (!(+free >= 5 && +free <= 60)) return 'Free room must be between 5 and 60%.';
        if (!(+budget >= 0)) return 'Enter a budget of $0 or more.';
        if (!PLANNER_SRC[src]) return 'Pick an option from each list.';
        Object.assign(S.planner, { free: Math.round(+free), src, budget: Math.round(+budget) });
      } });
  },
  fmCfg() {
    modal({ title: 'Facility manager rules', ok: 'Save', body: 'Locations below these tiers are raised to them every day. It never lowers a tier you set yourself.',
      fields: [
        { name: 'red', label: 'Power redundancy at least', value: String(S.fm.red), options: tiers(REDUNDANCY) },
        { name: 'core', label: 'Core network at least', value: String(S.fm.core), options: tiers(NETCORE) },
        { name: 'smoke', label: 'Fire detection at least', value: String(S.fm.smoke), options: tiers(FIREDET) },
      ],
      onOk({ red, core, smoke }) { S.fm = { red: +red, core: +core, smoke: +smoke }; } });
  },
  cfoCfg() {
    modal({ title: 'CFO rules', ok: 'Save', body: 'The CFO counts the cash you will have once this month\'s revenue and costs are paid in.',
      fields: [
        { name: 'buffer', label: 'Cash to keep before repaying, $', value: String(S.cfo.buffer), max: 9 },
        onOff('repay', 'Loans', S.cfo.repay, 'Repay anything above the buffer', 'Leave them to me'),
        onOff('borrow', 'A month about to end overdrawn', S.cfo.borrow, 'Borrow up to the buffer', 'Let it happen'),
      ],
      onOk({ buffer, repay, borrow }) {
        if (!(+buffer >= 0)) return 'Enter a buffer of $0 or more.';
        S.cfo = { buffer: Math.round(+buffer), repay: !!repay, borrow: !!borrow };
      } });
  },
});
