// Staff who do routine work for you each day (STAFF in js/data/business.js). The account manager lives in mail.js (autoSign).
const staffOpen = k => (STAFF[k].stage ?? 0) <= S.stage;

// logs what staff member k did and keeps the last 3 for their card. stuck: it could not act; says so once (log + toast) until the message changes
function staffLog(k, msg, stuck) {
  const a = (S.sact ??= {})[k] ||= [];
  if (stuck && a[0]?.endsWith(`] ${msg}`)) return;
  log(msg); a.unshift(S.log[0]); a.length = Math.min(a.length, 3); teamLog(k, msg); // js/core/owner.js
  if (stuck) toast(msg, true);
}

// ---- NOC operator: keeps every location's network S.noc.free % free, buying and selling transit by the player's rules (NOC_DEFAULT) ----
const NOC_PICKS = { cheap: 'Cheapest per Gbps', quality: 'Best route quality', spread: 'Spread over carriers (least used first)' };
const nocFull = l => bwUsed(l) > (1 - S.noc.free / 100) * (bwCap(l) + cableSpare(l));
const paidGbps = (l, k) => sum(Object.entries(l.tr).filter(([x]) => !k || x === k), ([x, n]) => CARRIERS[x].gbps * n);

// next carrier to buy at l, or undefined when the facility sells none that match. Subsea is for reach, never bought automatically
function nocPick(l) {
  const n = S.noc, list = FAC[l.fac].carriers.filter(k => k !== 'subsea' && (CARRIERS[k].stage ?? 0) <= S.stage && (!n.size || CARRIERS[k].gbps === n.size));
  const by = { cheap: k => trMo(l, k) / CARRIERS[k].gbps, quality: k => -CARRIERS[k].q, spread: k => paidGbps(l, k) }[n.pick] ?? (k => k === n.pick ? -1 : trMo(l, k) / CARRIERS[k].gbps);
  // max share: a carrier may hold at most share % of the paid transit after the buy; if none can (the first units), the least used one goes
  const ok = list.filter(k => paidGbps(l, k) + CARRIERS[k].gbps <= n.share / 100 * (paidGbps(l) + CARRIERS[k].gbps));
  return ok.length ? cheapest(ok, by)[0] : cheapest(list, k => paidGbps(l, k))[0];
}

// port to cancel at l, or undefined: the room left must stay NOC_SLACK points over the target (no selling today and rebuying tomorrow).
// Never a carrier's last port or a DDoS-filtered one, nothing during a term (early-exit fee), and no carrier may end up further over the max share
function nocSpare(l) {
  if (termOn(l)) return;
  const n = S.noc, max = x => Math.max(...Object.keys(l.tr).map(k => paidGbps(l, k))) / x, cap = Math.max(n.share / 100, max(paidGbps(l)));
  const ok = Object.keys(l.tr).filter(k => {
    const C = CARRIERS[k];
    if (l.tr[k] < 2 || k === 'subsea' || C.scrub || bwUsed(l) > (1 - (n.free + NOC_SLACK) / 100) * (bwCap(l) - C.gbps)) return false;
    l.tr[k]--; const fits = max(paidGbps(l)) <= cap; l.tr[k]++;
    return fits;
  });
  return cheapest(ok, n.pick === 'spread' ? k => -paidGbps(l, k) : k => -trMo(l, k) / CARRIERS[k].gbps)[0];
}

function nocDaily() {
  for (const l of S.locs) {
    const f = bwUsed(l) / (bwCap(l) + cableSpare(l)), got = [];
    for (let i = 0; i < 20 && nocFull(l); i++) { // shortcut: at most 20 ports a day per location, enough for any one day's growth
      const k = nocPick(l);
      if (!k) break;
      l.tr[k] = (l.tr[k] || 0) + 1; got.push(CARRIERS[k].name);
    }
    if (!got.length) {
      const sold = [];
      for (let k; sold.length < 20 && (k = nocSpare(l));) { l.tr[k]--; sold.push(CARRIERS[k].name); }
      if (sold.length) staffLog('noc', `NOC: ${city(l.city).name} network was at ${pct(f)}, cancelled ${sold.length} port(s): ${[...new Set(sold)].join(', ')}.`);
      continue;
    }
    staffLog('noc', `NOC: ${city(l.city).name} network was at ${pct(f)}, added ${got.length} port(s): ${[...new Set(got)].join(', ')}.`);
    netAlert(l);
  }
}

function staffDaily() {
  if (S.staff.noc) nocDaily();
  if (S.staff.abuse) abuseDaily();
  if (S.staff.planner) plannerDaily(); // js/core/managers.js
  if (S.staff.facility) fmDaily();
  if (S.staff.cfo) cfoDaily(); // last: after everything that spends
  // field technician: repairs servers bought broken when the odds are 60%+ and the money is there
  if (S.staff.tech) for (const s of S.servers.filter(s => s.broken && s.fix >= .6)) {
    if (S.money < faultCost(s, s.broken)) { staffLog('tech', `Field technician: can't afford to repair ${s.name} (${money(faultCost(s, s.broken))}).`, true); break; }
    repairNow(s); staffLog('tech', `Field technician: repaired ${s.name}.`);
  }
  // pricing analyst: on the last day of the month, before the bill, every plan matches the market
  if (S.staff.pricing && dayOfMonth() === MONTH) {
    const on = Object.keys(CATS).filter(k => S.plans[k].on);
    on.forEach(k => A.match(k));
    if (on.length) staffLog('pricing', `Pricing analyst: set ${on.length} plan(s) to the market price.`);
  }
}

// one tag per part, so each translates on its own (js/core/i18n.js)
const nocSummary = () => [`Keeps ${S.noc.free}% free`, S.noc.size ? `${S.noc.size} Gbps ports` : 'any port size', NOC_PICKS[S.noc.pick] ?? CARRIERS[S.noc.pick].name,
  ...S.noc.share < 100 ? [`max ${S.noc.share}% per carrier`] : []].map(p => `<span>${p}</span>`).join(' · ');

// ---- abuse desk analyst: watches leased IPv4 (js/core/ipdesk.js) by the rules in S.abuse ----
const ABUSE_BANS = { '': 'Anyone', vpn: 'Everyone but VPN / proxy providers', 'vpn,saas': 'Everyone but VPN / proxy and SaaS / email platforms' };
const abuseBan = kind => !!S.staff.abuse && S.abuse.ban.split(',').includes(kind);
const ABUSE_DELIST = { off: 'No delisting', leased: 'Delist blocks on the leasing desk', all: 'Delist every blocklisted block' };

// spam about to get b blocklisted: caught in time (true) half the time; the tenant is warned, or evicted if the rules say so
function abuseCaught(b) {
  if (!S.staff.abuse || Math.random() >= ABUSE_CATCH) return false;
  staffLog('abuse', `Abuse desk: caught ${b.out.name} sending spam from ${b.pfx} before any blocklist listed it, ${S.abuse.evict ? 'evicted them' : 'warned them'}.`);
  if (S.abuse.evict) delete b.out;
  return true;
}
function abuseDaily() {
  for (const b of S.ipb.filter(b => b.dirty)) {
    if (S.abuse.evict && b.out?.spam) A.ipdEvict(b.id); // only the tenant who spammed, not one who leased a block bought dirty
    if (S.abuse.delist === 'all' || S.abuse.delist === 'leased' && b.rent) A.ipDelist(b.id); // checks money and a pending request itself
  }
}
const abuseSummary = () => [S.abuse.evict ? 'Evicts spammers' : 'Warns spammers', ABUSE_DELIST[S.abuse.delist], `Leases to: ${ABUSE_BANS[S.abuse.ban]}`].map(p => `<span>${p}</span>`).join(' · ');
const STAFF_RULES = { noc: ['nocCfg', nocSummary], abuse: ['abuseCfg', abuseSummary] }; // staff with a Rules button on their card

Object.assign(A, {
  abuseCfg() {
    const r = S.abuse;
    modal({ title: 'Abuse desk rules', ok: 'Save',
      body: `Delisting costs ${money(IP_DIRTY.delist)} per request and works ${pct(IP_DIRTY.ok)} of the time; refused requests are sent again.`,
      fields: [
        { name: 'evict', label: 'Tenants who spam', value: r.evict ? '1' : '', options: [['1', 'Evict them (the abuse clause)'], ['', 'Warn them and keep the lease']] },
        { name: 'delist', label: 'Blocklisted blocks', value: r.delist, options: Object.entries(ABUSE_DELIST) },
        { name: 'ban', label: 'Lease to', value: r.ban, options: Object.entries(ABUSE_BANS) },
      ],
      onOk({ evict, delist, ban }) {
        if (!ABUSE_DELIST[delist] || !(ban in ABUSE_BANS)) return 'Pick an option from each list.';
        S.abuse = { evict: !!evict, delist, ban };
      } });
  },
  nocCfg() {
    const n = S.noc, carriers = ALL_CARRIERS.filter(k => k !== 'subsea' && (CARRIERS[k].stage ?? 0) <= S.stage);
    modal({ title: 'NOC operator rules', ok: 'Save',
      body: 'Every day, each location whose network has less free room than you set here gets more IP transit until it has enough again. Ports you no longer need are cancelled, except the last one of each carrier.',
      fields: [
        { name: 'free', label: 'Keep this % of every network free (5-80)', value: String(n.free), max: 2 },
        { name: 'size', label: 'Port size', value: String(n.size), options: [['0', 'Any'], ['1', '1 Gbps only'], ['10', '10 Gbps only']] },
        { name: 'pick', label: 'Buy from', value: n.pick, options: [...Object.entries(NOC_PICKS), ...cheapest(carriers, k => CARRIERS[k].mo / CARRIERS[k].gbps).map(k => [k, `${CARRIERS[k].name} first, else cheapest`])] },
        { name: 'share', label: 'Max share of one carrier at a location, % (10-100)', value: String(n.share), max: 3 },
      ],
      onOk({ free, size, pick, share }) {
        if (!(+free >= 5 && +free <= 80)) return 'Free room must be between 5 and 80%.';
        if (!(+share >= 10 && +share <= 100)) return 'Max share must be between 10 and 100%.';
        if (!NOC_PICKS[pick] && !carriers.includes(pick)) return 'Pick a carrier from the list.';
        S.noc = { free: Math.round(+free), size: +size, pick, share: Math.round(+share) };
      } });
  },
});
