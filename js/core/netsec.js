// Routing security (RPKI, BGP routers), abuse reports about hosted customers, IPv6 adoption, CDN offload and maintenance windows.
// Data: js/data/netsec.js. State: S.rpki (day the signing is done), l.rt (router tier), S.ab (abuse score), l.mw { at, until } (window). Called daily from ev2Daily().
// ---- RPKI: signed prefixes stop most route leaks (guardOf in state.js adds it to the leak's own guard) ----
const rpkiOn = () => S.rpki != null && day() >= S.rpki;
const rpkiCut = x => x === INCIDENTS.leak && rpkiOn() ? RPKI.cut : 0;
// ---- BGP routers: a small one cannot hold the full table of a location that announces your prefixes ----
const rtOf = l => ROUTERS[l.rt ?? 0];
const tableSize = () => Math.min(ROUTERS.at(-1).routes, BGP_TABLE.start * (1 + BGP_TABLE.yr) ** ((day() - 1) / 360));
const rtShort = l => bgp(l) && rtOf(l).routes < tableSize();
const routerMo = () => sum(S.locs, l => rtOf(l).mo);
function routerDaily() {
  for (const l of S.locs) {
    if (!rtShort(l) || Math.random() >= BGP_TABLE.crash) continue;
    const h = hoursOf(BGP_TABLE.hours), c = city(l.city).name;
    offline(l, h, `${c}: the ${rtOf(l).name.toLowerCase()} ran out of memory for the full BGP table, offline for ${hrs(h)}!`, `the router crash in ${c}`, 3);
  }
}
// ---- abuse reports about hosted customers ----
const abuseHit = () => Math.min(ABUSE.max, (S.ab ?? 0) * ABUSE.rep);
function abuseNetDaily() {
  S.ab = (S.ab ?? 0) * (1 - ABUSE.fade);
  const bad = S.customers.filter(c => !c.contract && Math.random() < (ABUSE.by[c.cat] ?? ABUSE.chance));
  if (!bad.length) return;
  for (const c of bad) removeCustomer(c);
  S.customers = S.customers.filter(c => !bad.includes(c));
  S.abN = (S.abN ?? 0) + bad.length;
  const names = bad.slice(0, 3).map(c => c.name).join(', ');
  if (S.staff.abuse) { S.ab += ABUSE.desk * bad.length; staffLog('abuse', `Abuse desk: suspended ${bad.length} hosted customer(s) for spam or proxy abuse (${names}) before the reports piled up.`); }
  else { S.ab += ABUSE.human * bad.length; log(`<span class="bad">Abuse reports:</span> ${bad.length} hosted customer(s) sent spam or ran proxies (${names}). Support suspended them after days of complaints; your IP reputation took the hit.`); }
}
// ---- IPv6 adoption among players: the IPv6 reputation bonus (ipRep in ips.js) follows it, 1 when the game starts ----
const v6Users = () => Math.min(V6_ADOPT.max, V6_ADOPT.start + V6_ADOPT.yr * (day() - 1) / 360);
const v6Adopt = () => v6Users() / V6_ADOPT.start;
// ---- website CDN: part of every customer's traffic never reaches your transit (bwOf in segments.js) ----
function cdnK(l) {
  if (!S.site?.feat?.cdn) return 1;
  const mix = Object.fromEntries(TRAFFIC_MIX), tot = sum(TRAFFIC_MIX.filter(([n]) => n !== 'Backups' || (l ? bkOf(l) > 0 : anyBk())), r => r[1]);
  return 1 - (mix['Web & panel'] * CDN.web + mix['Map & mod downloads'] * CDN.dl) / tot;
}
// ---- maintenance windows: planned downtime now instead of surprise outages later ----
const mwOn = l => (l.mw?.until ?? 0) > day();
const mwBusy = l => !!l.mw && (l.mw.until ? mwOn(l) : true); // booked, or still protecting
const mwShare = () => sum(MAINT.kinds, k => INCIDENTS[k].w) / INC_W;
const mwMult = l => mwOn(l) ? 1 - MAINT.cut * mwShare() : 1;
function mwDaily() {
  for (const l of S.locs) {
    if (!l.mw || l.mw.until || day() < l.mw.at) continue;
    l.mw.until = day() + MAINT.lasts;
    l.dh = (l.dh || 0) + MAINT.len; // counts against uptime, so it is a scheduled SLA hit
    slaBreach(l);
    log(`${city(l.city).name}: ${MAINT.len}-hour maintenance window done (reboots, firmware). Fewer surprise outages for ${MAINT.lasts} days.`);
  }
}
function netsecDaily() {
  if (S.rpki != null && day() === S.rpki) log(`<span class="good">RPKI signing is live:</span> most BGP route leaks no longer reach you.`);
  mwDaily(); routerDaily(); abuseNetDaily();
}
Object.assign(A, {
  rpki() {
    if (!asnReady() || S.rpki != null) return;
    S.rpki = day() + RPKI.days;
    log(`Started RPKI signing of your prefixes: ready in ${RPKI.days} days.`);
  },
  router(arg) { // "locationId,tier"
    const [id, t] = arg.split(','), l = loc(+id);
    if (l && ROUTERS[+t]) { l.rt = +t; log(`${city(l.city).name}: ${ROUTERS[+t].name}.`); }
  },
  mwPlan(id) {
    const l = loc(+id);
    if (!l || mwBusy(l)) return;
    l.mw = { at: day() + MAINT.wait };
    log(`${city(l.city).name}: maintenance window booked in ${MAINT.wait} days.`);
  },
});
