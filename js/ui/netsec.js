// Infrastructure > Network: routing security, abuse and IPv6 / CDN notes, maintenance windows. Logic: js/core/netsec.js.
function rpkiCard() {
  const st = S.rpki == null ? (asnReady() ? btn('rpki', '', 'Start RPKI signing', true, 'primary') : '<span class="muted">Needs your own ASN (IP page)</span>')
    : rpkiOn() ? tag('Signed', 'ok') : `<span class="muted">Signing: ${S.rpki - day()} day(s) left</span>`;
  const rows = S.locs.map(l => `<tr><td>${esc(city(l.city).name)}<br><span class="muted">${bgp(l) ? (rtShort(l) ? '<span class="bad">Cannot hold the full BGP table</span>' : 'Holds the full BGP table') : 'No BGP here'}</span></td>
    <td>${ROUTERS.map((r, i) => btn('router', `${l.id},${i}`, `${r.name}${r.mo ? ' ' + money(r.mo) + '/mo' : ''}`, i !== (l.rt ?? 0), i === (l.rt ?? 0) ? 'on' : '')).join(' ')}</td></tr>`).join('');
  return `<div class="card" style="grid-column: span 2"><h3>Routing security</h3>A neighbour's route leak takes a location offline for up to 2 hours. Signing your prefixes with RPKI costs $0/mo and stops ${pct(RPKI.cut)} of leaks once the setup is done (${RPKI.days} days).<br>${st}<br><br>
    The full BGP table is <b>${(tableSize() / 1e6).toFixed(2)}M</b> routes and grows ${pct(BGP_TABLE.yr)} a year. A small edge router runs out of memory at a location that announces your prefixes, and crashes it now and then.
    ${rows ? `<table class="kv">${rows}</table>` : '<p class="muted">No locations yet.</p>'}${ROUTERS.map(r => `<div class="muted">${r.name}: ${r.note}</div>`).join('')}</div>`;
}
function abuseNetCard() {
  const n = S.abN ?? 0, hit = abuseHit();
  return `<div class="card"><h3>Abuse and IPv6</h3>Hosted customers now and then send spam or run proxies. Each report hurts your IP reputation; an abuse desk analyst suspends them before it piles up (${S.staff.abuse ? 'hired' : 'not hired'}).<br>
    ${n} customer(s) suspended so far · reputation cost now <b class="${hit ? 'bad' : 'good'}">-${hit.toFixed(1)}</b><br><br>
    IPv6 users: <b>${pct(v6Users())}</b> of players today, rising ${pct(V6_ADOPT.yr)} a year (up to ${pct(V6_ADOPT.max)}). The IPv6 bonus is now ${v6Adopt().toFixed(2)}x what it was at the start.<br><br>
    Website CDN: ${S.site?.feat?.cdn ? `on, saving <b>${pct(1 - cdnK())}</b> of your customers' transit (${pct(CDN.web)} of web and panel traffic, ${pct(CDN.dl)} of map and mod downloads)` : `not on. It would cut ${pct(CDN.web)} of web and panel traffic and ${pct(CDN.dl)} of map and mod downloads from your transit.`}</div>`;
}
function mwCard() {
  const rows = S.locs.map(l => `<tr><td>${esc(city(l.city).name)}<br><span class="muted">${l.mw?.until ? (mwOn(l) ? `protected for ${l.mw.until - day()} more day(s)` : 'last window has worn off') : l.mw ? `booked for day ${l.mw.at}` : 'no window yet'}</span></td>
    <td>${btn('mwPlan', l.id, 'Schedule a window', !mwBusy(l))}</td></tr>`).join('');
  return `<div class="card"><h3>Maintenance windows</h3>A planned ${MAINT.len}-hour window (reboots, firmware) costs one SLA credit for contract clients and counts against your uptime, but nobody cancels. For ${MAINT.lasts} days after it, ${pct(MAINT.cut)} of the outages caused by changes, firmware, route leaks and core switches never happen.
    ${rows ? `<table class="kv">${rows}</table>` : '<p class="muted">No locations yet.</p>'}</div>`;
}
const netCards = () => S.stage < 1 ? '' : rpkiCard() + abuseNetCard() + mwCard();
