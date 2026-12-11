// Selling IP space as a service. Data: js/data/ipsales.js.
// Leasing desk (Colocation+): own blocks you offer (b.rent) are leased to named tenants, b.out = { name, kind, per ($/IP/mo), mo, months, until }.
// IP space with transit (Tier 2 Carrier): buyers get IPv4 from your own space at their PoP (s.v4 addresses at s.v4p $/IP/mo)
// and IPv6 from your registry /32s (s.v6 /48s for s.v6p $/mo). Both are fixed for the term and follow your policy at renewal.
const ipdPolicy = () => S.ipdesk ?? IPD_POLICY;
const ipdMarket = b => IP_LEASE * S.market.ip * (b.size >= 1024 ? .9 : b.size >= 512 ? .95 : 1) * (b.dirty ? IP_DIRTY.lease : 1);
const ipdList = b => ipdMarket(b) * ipdPolicy().pct / 100;
const ipdFree = b => b.src === 'own' && b.rent && !b.out && ipLive(b) && b.loc == null;
const ipdOpen = b => S.mail.some(m => m.deal?.ipl && m.deal.status === 'open' && m.deal.bid === b.id);
const ipdName = K => `${pick(N1)}${pick(N2)} ${pick(K.suffix)}`;
const ipdLet = (b, kind, name, per, months) => { b.out = { name, kind, per, mo: +(b.size * per).toFixed(2), months, until: day() + months * 30 }; };

function ipdDaily() {
  if (!ipOn()) return;
  for (const b of S.ipb.filter(b => b.out)) {
    const t = b.out;
    if (!b.dirty && Math.random() < IPD_KINDS[t.kind].abuse && !abuseCaught(b)) { // abuse desk staff: js/core/staff.js
      b.dirty = true; t.spam = true;
      log(`<span class="bad">${b.pfx} blocklisted:</span> ${t.name}, your tenant, sent spam from it.`);
      mail('Abuse desk', `Abuse reports for ${b.pfx}`, `Spam from ${b.pfx}, leased to ${t.name}, has put the block on several blocklists.\n\nThe abuse clause lets you end their lease now. Request delisting on the IP page afterwards.`, null, 'ips');
    }
    if (b.out && day() >= t.until) ipdRenew(b);
  }
  const P = ipdPolicy(), kinds = Object.entries(IPD_KINDS).map(([k, x]) => [k, x.w]);
  const free = S.ipb.filter(ipdFree), crowd = 1 / Math.sqrt(Math.max(1, free.length)); // tenants are shared among all the blocks you offer
  for (const b of free) {
    if (ipdOpen(b)) continue;
    const kind = pickWeighted(kinds);
    if (abuseBan(kind)) continue; // the abuse desk turns this kind away
    const K = IPD_KINDS[kind], pull = clamp((P.pct / 100) ** -K.price, .02, IPD_PULL);
    if (Math.random() >= IPD_RATE * crowd * Math.sqrt(b.size / 256) * pull * (b.dirty ? IPD_DIRTY : 1)) continue;
    if (b.size >= IPD_BIG || !P.on) { ipdDealMail(b, kind); continue; }
    const name = ipdName(K);
    ipdLet(b, kind, name, +ipdList(b).toFixed(3), pick(IPD_MONTHS));
    log(`<span class="good">IPv4 leased:</span> ${name} leases ${b.pfx} for ${money(b.out.mo)}/mo.`);
    mail(name, `New IPv4 lease: ${b.pfx}`, `We leased ${b.pfx} (${b.size} addresses) at $${b.out.per.toFixed(3)} per IP (${money(b.out.mo)}/mo) for ${b.out.months} month(s).\n\nWe'll announce it from our network with your letter of authorization.`, null, 'ips');
  }
}

// term end: they renew at your current list price if it is fair (and you still offer the block); blocklisted blocks keep fewer tenants
function ipdRenew(b) {
  const t = b.out, K = IPD_KINDS[t.kind], per = ipdList(b);
  const stay = Math.min(.97, K.stay * clamp((per / ipdMarket(b)) ** -K.price, 0, 1.15) * (b.dirty ? .7 : 1));
  if (!b.rent || Math.random() >= stay) {
    delete b.out;
    log(`${b.pfx}: ${t.name} ended their lease.`);
    return mail(t.name, `Lease ended: ${b.pfx}`, `Our lease of ${b.pfx} has ended and we ${b.rent ? 'found cheaper addresses elsewhere' : 'were told it would not be renewed'}. Thanks.`, null, 'ips');
  }
  Object.assign(t, { per: +per.toFixed(3), mo: +(b.size * per).toFixed(2), until: day() + t.months * 30 });
  mail(t.name, `Lease renewed: ${b.pfx}`, `We renewed our lease of ${b.pfx} for ${t.months} month(s) at $${t.per.toFixed(3)} per IP (${money(t.mo)}/mo).`, null, 'ips');
}

// Inbox requests: every /22 or bigger, and small ones while the desk doesn't sign by itself
function ipdDealMail(b, kind) {
  const K = IPD_KINDS[kind], person = pick(PEOPLE), client = ipdName(K), big = b.size >= IPD_BIG;
  const per = +(big ? ipdMarket(b) * K.pay * (.85 + Math.random() * .15) : ipdList(b)).toFixed(3);
  const d = { ipl: true, kind, client, bid: b.id, size: b.size, per, months: pick(big ? [6, 12] : IPD_MONTHS), deadline: day() + DEAL_DAYS, status: 'open', haggled: false };
  mail(`${person} · ${client}`, `IPv4 lease request: a /${PL(b.size)}`, `Hi ${esc(S.name)} team,\n\nWe're ${client} (${K.name}). We'd like to lease a /${PL(b.size)} (${b.size} addresses) of IPv4 from you and announce it from our own network with your letter of authorization.\n\n` +
    `We can pay $${per.toFixed(3)} per IP a month (${money(b.size * per)}/mo) for ${d.months} months. Please answer by day ${d.deadline}.\n\nThanks,\n${person}`, d, 'ips');
}
function ipdDealCheck(d) {
  const b = S.ipb.find(x => x.id === d.bid && ipdFree(x)) ?? S.ipb.find(x => ipdFree(x) && x.size === d.size && !ipdOpen(x));
  return { ok: !!b, b, rows: [[`A free /${PL(d.size)} offered for lease`, !!b]] };
}
function ipdSign(d, quiet) {
  const b = ipdDealCheck(d).b;
  ipdLet(b, d.kind, d.client, d.per, d.months);
  d.status = 'won';
  log(`<span class="good">IPv4 lease signed:</span> ${d.client} leases ${b.pfx} for ${d.months} months.`);
  if (!quiet) toast(`IPv4 lease with <b>${d.client}</b> · ${money(b.out.mo)}/mo`, 'coin');
}
function ipdHaggle(m) {
  const d = m.deal, who = m.from.split(' · ')[0], pr = IPD_KINDS[d.kind].price;
  d.haggled = true;
  if (Math.random() < .5 + S.rep / 400 - pr / 15) {
    d.per = +(d.per * 1.08).toFixed(3);
    mail(m.from, `Re: ${m.subject}`, `Fine, we can do $${d.per.toFixed(3)} per IP (${money(d.size * d.per)}/mo). The offer in the first email is updated.\n\n${who}`, null, 'ips');
  } else if (Math.random() < pr / 10) {
    d.status = 'lost';
    mail(m.from, `Re: ${m.subject}`, `Addresses are addresses. Another lessor quoted less, so we're going with them.\n\n${who}`, null, 'ips');
  } else mail(m.from, `Re: ${m.subject}`, `That's above the going rate. Our original offer stands.\n\n${who}`, null, 'ips');
}

// ---- IP space with transit ----
const tsipPolicy = () => S.tsip ?? TSIP_POLICY;
const tsipMarket = () => TSIP_V4 * S.market.ip;
const tsIpBill = s => (s.v4 || 0) * (s.v4p || 0) + (s.v6 ? s.v6p || 0 : 0);
const tsIp4At = l => sum(tsBuyers(l), s => s.v4 || 0);
// your own (or leased) IPv4 routed at the PoP and not given out yet: provider space can't be passed on to another network
const ownFree4 = l => Math.min(ipFree(l), sum(blocksAt(l).filter(b => b.src !== 'pa' && ipRouted(b, l)), b => IP_USABLE(b.size)) - tsIp4At(l));
const v6Pool = () => sum(Object.values(S.rir), r => V6_32 * (r.v6n || 1));
const v6Used = () => S.locs.filter(l => l.v6?.src === 'own').length + sum(S.tsales, s => s.v6 || 0);
const v6Free = () => v6Pool() - v6Used();
const v6Len = n => 48 - Math.round(Math.log2(n)); // /48s -> prefix length (16 -> /44)
const v6Of = r => r.v6.replace(/\/32$/, `/${32 - Math.round(Math.log2(r.v6n || 1))}`);

// what a new buyer asks for, or null
function tsipWant(kind, big) {
  const T = TS_IPS[kind];
  if (!T || Math.random() >= Math.min(1, T.chance * (big ? 1.5 : 1))) return null;
  return { v4: pick(big ? T.big4 : T.v4), v6: pick(T.v6) };
}
// a buyer who signs by themselves takes what you can give, at your price
function tsipGive(s, w) {
  if (!w) return '';
  const l = loc(s.loc), P = tsipPolicy(), out = [];
  if (bgp(l) && ownFree4(l) >= w.v4 && Math.random() < clamp((tsipMarket() / P.v4) ** 2, 0, 1)) { s.v4 = w.v4; s.v4p = P.v4; out.push(`a /${PL(w.v4)} of IPv4`); }
  if (v6Free() >= w.v6 && Math.random() < 1 / (1 + P.v6 / V6_SENS)) { s.v6 = w.v6; s.v6p = P.v6; out.push(`an IPv6 /${v6Len(w.v6)}`); }
  return out.length ? ` with ${out.join(' and ')}` : '';
}
const tsipRenew = s => { if (s.v4) s.v4p = tsipPolicy().v4; if (s.v6) s.v6p = tsipPolicy().v6; };

Object.assign(A, {
  ipRent(id) { // offer an own block on the leasing desk, or stop (a tenant then leaves at the end of the term)
    const b = findBlock(id);
    if (!b || b.src !== 'own' || !ipLive(b) || b.loc != null) return;
    b.rent = !b.rent;
  },
  ipdEvict(id) { // the abuse clause: only once the tenant got the block blocklisted
    const b = findBlock(id);
    if (!b?.out || !b.dirty) return;
    log(`${b.pfx}: evicted ${b.out.name} under the abuse clause.`);
    delete b.out;
  },
  ipdSet(arg) {
    const c = { ...ipdPolicy() };
    if (arg === 'on') c.on = !c.on; else c.pct = arg === 'market' ? 100 : clamp(c.pct + +arg, 50, 200);
    S.ipdesk = c;
  },
  tsipSet(arg) { // "v4:delta", "v4:market", "v6:delta", "v6:free"
    const [k, v] = arg.split(':'), c = { ...tsipPolicy() };
    if (k === 'v4') c.v4 = v === 'market' ? +tsipMarket().toFixed(2) : clamp(+(c.v4 + +v).toFixed(2), .1, 5);
    else c.v6 = v === 'free' ? 0 : clamp(c.v6 + +v, 0, 500);
    S.tsip = c;
  },
  v6More(k) { // ask the registry to extend your IPv6 allocation by one bit, once 75% of all your IPv6 is assigned
    const r = S.rir[k];
    if (!r || (r.v6n || 1) >= V6_MAX || v6Used() < v6Pool() * V6_EXTEND) return;
    r.v6n = (r.v6n || 1) * 2;
    log(`${RIRS[k].name} extended your IPv6 allocation to ${v6Of(r)}.`);
  },
});
