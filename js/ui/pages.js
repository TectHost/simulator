// Pages that group the cards of one topic: Sales > Market, Marketing, Products, Billing; Infrastructure > Network, Operations.
const tierList = (list, act, cur, extra) => list.map((t, i) => {
  const lock = (t.stage ?? 0) > S.stage;
  return `<div class="tier ${i === cur ? 'cur' : ''}"><b>${t.name}</b> <span class="muted">${extra(t)}</span><br>
    ${i === cur ? tag('Active', 'ok') : btn(act, i, lock ? `Needs ${STAGES[t.stage].name}` : 'Switch', !lock)}</div>`;
}).join('');
const grid = html => `<div class="grid">${html}</div>`;

function oversellCard() {
  const rows = S.locs.map(l => {
    const srv = srvAt(l), at = `:${l.id}`;
    return `<tr><td>${city(l.city).name}</td><td>${sum(srv, s => s.used)} / ${sum(srv, s => s.ram)} GB</td>
      <td class="nowrap">${btn('oversell', '-0.05' + at, '-', ovs(l) > 1)} <b>${pct(ovs(l))}</b> ${btn('oversell', '0.05' + at, '+', ovs(l) < OVERSELL.max)}</td></tr>`;
  }).join('');
  return `<div class="card" style="grid-column: span 2"><h3>RAM oversell</h3>Customers rarely use all the RAM they pay for, so selling more than a server has earns more, but a server filled past 100% lags:
    at ${pct(OVERSELL.max)} full its customers cancel ${(1 + OVERSELL.churn * (OVERSELL.max - 1)).toFixed(1)}× as often, and RAM sold beyond what you own costs reputation.
    ${overload() ? `<br><span class="bad">${pct(overload())} beyond your RAM now</span>` : ''}
    ${rows ? `<table class="tight"><tr><th>Location</th><th>Sold</th><th>Sell up to</th></tr>${rows}</table>` : '<p class="muted">No locations yet.</p>'}
    Every location, and new ones: ${btn('oversell', '-0.05', '-', ovs() > 1)} <b>${pct(ovs())}</b> ${btn('oversell', '0.05', '+', ovs() < OVERSELL.max)}</div>`;
}

Object.assign(VIEWS, {
  market: () => (rivalsCard() || '<p class="muted">Switch on a plan in Plans to compare prices with other hosts.</p>') + regionCard(),
  marketing: () => `<h2>Ad channels</h2>${grid(cheapest(Object.entries(MKT), ([, m]) => m.mo).map(([k, m]) => `<div class="card"><h3>${m.name}</h3>
    ${money(m.mo)}/mo · +${m.add * 100}% sign-ups${S.mkt[k] && mktRamp(k) < 1 ? `<br><span class="muted">Building up: ${pct(mktRamp(k))}</span>` : ''}<br><br>${btn('mkt', k, S.mkt[k] ? 'Running · stop' : 'Start', true, S.mkt[k] ? 'on' : '')}</div>`).join(''))}
    <h2>Sign-up tools and support</h2>${grid(acqCard())}`,
  products: () => `<h2>For your hosting customers</h2>${grid(`<div class="card"><h3>Game panel</h3>${tierList(PANELS, 'panel', S.panel, t => `${t.up ? money(t.up) + ' setup' : 'free'}${t.perSrv ? ` · ${money(t.perSrv)}/server/mo` : ''} · ×${t.sign} sign-ups`)}</div>${bkCard()}${extrasCard()}`)}
    <h2>Other things to sell</h2>${grid(dedCard() + gpuCard())}`,
  terms: () => `<h2>Billing and terms</h2>${grid(billingCard() + fairCard())}<h2>Uptime promises</h2>${grid(slaCard())}`,
  network: () => `<h2>Network</h2>${grid(netCards())}
    <h2>DDoS protection</h2>${grid(`<div class="card"><h3>By location</h3>Set per datacenter in the <b>Map</b> drawer, under Protect.<br><br>${S.locs.map(l => `${city(l.city).name}: <b>${DDOS[l.ddos].name}</b>`).join('<br>') || '<span class="muted">No locations yet.</span>'}</div>`)}`,
  ops: () => `<h2>Day to day</h2>${grid(oversellCard() + monCard() + (S.stage < 1 ? '' : leadCard()))}
    <h2>When things go wrong</h2>${grid(incidentCard() + hazardCard())}`,
});
