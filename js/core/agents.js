// Two more managers, in the style of js/core/managers.js: the marketing manager (S.mm) and the procurement agent (S.buy).
// The agent buys through the normal A.build action, so any rule it has (money, rack room, IPv4) applies to it as to you.
const MM_DEFAULT = { cpa: 60, budget: 2000 }, BUY_DEFAULT = { idx: 95, free: 20, budget: 10000, m: 0, used: 0 };
const mmS = () => S.mm ??= { ...MM_DEFAULT }, buyS = () => S.buy ??= { ...BUY_DEFAULT };

// ---- marketing manager: what one more sign-up costs through channel k, estimated from your demand with all marketing taken out ----
function chanCpa(k) {
  const others = 1 + sum(Object.keys(MKT).filter(x => x !== k && S.mkt[x]), x => MKT[x].add);
  const n = demand() / mktMult() * ((others + MKT[k].add) ** MKT_OVERLAP - others ** MKT_OVERLAP) * AGENT.signups;
  return n > 0 ? MKT[k].mo / n : Infinity;
}
function mmDaily() {
  if (dayOfMonth() !== 1) return;
  const M = mmS(), now = k => S.mkt[k];
  for (const k of Object.keys(MKT).filter(now)) {
    const c = chanCpa(k);
    if (c > M.cpa) { A.mkt(k); staffLog('mktmgr', `Marketing manager: stopped ${MKT[k].name}, about ${money(c)} per sign-up.`); }
  }
  let spend = sum(Object.keys(MKT).filter(now), k => MKT[k].mo);
  for (const k of cheapest(Object.keys(MKT).filter(k => !now(k)), chanCpa)) {
    const c = chanCpa(k);
    if (c > M.cpa || spend + MKT[k].mo > M.budget || S.money < MKT[k].mo * 2) continue;
    A.mkt(k); spend += MKT[k].mo;
    staffLog('mktmgr', `Marketing manager: started ${MKT[k].name}, about ${money(c)} per sign-up.`);
  }
}

// ---- procurement agent: while the hardware index is at or under idx % and a plan has less than free % of its room left, builds one more server ----
function buyDaily() {
  const P = buyS();
  if (P.m !== month()) Object.assign(P, { m: month(), used: 0 });
  if (S.stage < 2 || S.market.hw * 100 > P.idx) return;
  const b = buildSpec(), spec = { cpu: S.build.cpu, ram: b.ram, st: b.cpu.st, sto: S.build.sto };
  for (let i = 0; i < AGENT.builds; i++) {
    const k = Object.keys(CATS).find(k => S.plans[k].on && CATS[k].req(spec) && (r => !r.ram || r.free < P.free / 100 * r.ram)(planRoom(k)));
    if (!k) return;
    if (P.used + b.cost > P.budget) return staffLog('buyer', `Procurement agent: ${CATS[k].name} is low on room but this month's budget is used.`, true);
    const at = S.at, cash = S.money, n = S.servers.length;
    let where;
    for (const l of cheapest(S.locs, l => -custAt(l).filter(c => c.cat === k).length)) {
      S.at = l.id; A.build();
      if (S.servers.length > n || S.money < cash) { where = l; break; }
    }
    S.at = at;
    if (!where) return staffLog('buyer', `Procurement agent: ${CATS[k].name} is low on room but no location has the rack space, money or IPv4 for a ${b.cpu.name}.`, true);
    P.used += b.cost;
    staffLog('buyer', `Procurement agent: hardware index at ${S.market.hw.toFixed(2)}, bought a ${b.cpu.name} ${b.ram} GB for ${money(b.cost)} in ${city(where.city).name}.`);
  }
}

const mmSummary = () => [`Up to ${money(mmS().cpa)} per sign-up`, `Budget ${money(mmS().budget)}/mo`].map(p => `<span>${p}</span>`).join(' · ');
const buySummary = () => [`Index at or under ${buyS().idx}%`, `Keeps ${buyS().free}% free`, `Budget ${money(buyS().budget)}/mo, ${money(buyS().m === month() ? buyS().used : 0)} used`].map(p => `<span>${p}</span>`).join(' · ');
Object.assign(STAFF_RULES, { mktmgr: ['mmCfg', mmSummary], buyer: ['buyCfg', buySummary] });

Object.assign(A, {
  mmCfg() {
    modal({ title: 'Marketing manager rules', ok: 'Save', body: 'On the first day of each month, channels dearer than this per sign-up are stopped, and the cheapest stopped ones that are not are started while the budget lasts.',
      fields: [{ name: 'cpa', label: 'Most to pay per sign-up, $', value: String(mmS().cpa), max: 5 }, { name: 'budget', label: 'Most total ad spend a month, $', value: String(mmS().budget), max: 7 }],
      onOk({ cpa, budget }) {
        if (!(+cpa > 0) || !(+budget >= 0)) return 'Enter a price above $0 and a budget of $0 or more.';
        S.mm = { cpa: +cpa, budget: Math.round(+budget) };
      } });
  },
  buyCfg() {
    const P = buyS();
    modal({ title: 'Procurement agent rules', ok: 'Save', body: 'Builds servers with the Servers builder settings, in the location that has the most of that plan\'s customers and room for one.',
      fields: [{ name: 'idx', label: 'Buy only while the hardware index is at or under this % (50-150)', value: String(P.idx), max: 3 },
        { name: 'free', label: 'When a plan has less than this % of its room free (5-60)', value: String(P.free), max: 2 },
        { name: 'budget', label: 'Most to spend a month, $', value: String(P.budget), max: 7 }],
      onOk({ idx, free, budget }) {
        if (!(+idx >= 50 && +idx <= 150) || !(+free >= 5 && +free <= 60) || !(+budget >= 0)) return 'Check the three numbers: index 50-150, free room 5-60, budget $0 or more.';
        Object.assign(S.buy = P, { idx: Math.round(+idx), free: Math.round(+free), budget: Math.round(+budget) });
      } });
  },
});
