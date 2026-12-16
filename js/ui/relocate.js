// Moving a location to another datacenter in the same city. Servers, customers, contracts and cables move with it.
// Two ways: with downtime (customers see an outage) or with no downtime (pay one more month of the old building while both run).

function moveQuote(l, f) {
  const F = FAC[f], O = FAC[l.fac], c = city(l.city), u = rackUse(l);
  const racks = Math.max(l.racks, Math.ceil(u.u / 42), Math.ceil(u.w / (F.kw * 1000))); // new racks may hold less power
  const open = F.open * c.rent, overlap = (O.fee + l.racks * O.rack) * c.rent;
  const drop = Object.keys(l.tr).filter(k => l.tr[k] > 0 && !F.carriers.includes(k)); // transit only on site at the old building
  return { open, live: open + overlap, overlap, racks, drop };
}

// "N carriers on site + IX: ..." under a datacenter card; hover for the full list (also used by the map drawer)
const carrierLine = F => `<small class="muted" title="${cheapest(F.carriers, k => CARRIERS[k].mo).map(x => CARRIERS[x].name).join(', ')}">${F.carriers.length} carriers on site${F.carriers.includes('ix') ? ' + IX' : ''}: ${cheapest(F.carriers, k => CARRIERS[k].mo).filter(k => k !== 'ix').slice(0, 4).map(x => CARRIERS[x].name).join(', ')}${F.carriers.length > 5 ? ', ...' : ''}</small>`;

function relocatePanel(l) {
  const c = city(l.city), others = facilitiesIn(c.id).filter(([k, F]) => k !== l.fac && (F.stage ?? 0) <= S.stage);
  if (!others.length) return '';
  const hit = custAt(l).length ? `customers see an outage: reputation drops, ~${pct(OUTAGE_LOSS)} cancel, contracts get SLA credits` : 'no customers here, so nobody notices';
  return `<h2>Move to another datacenter</h2><p class="muted">Servers, customers and contracts move with you. With downtime: ${hit}.
    No downtime: you also pay one more month of ${FAC[l.fac].name} (presence + racks) while both run.</p>
    ${others.map(([k, F]) => {
      const q = moveQuote(l, k);
      return `<div class="card"><h3>${F.name}</h3><span class="muted">${FAC_TYPES[F.type].label}</span>${procon(F.pro, F.con)}<br>
        <table class="kv"><tr><td>Presence fee</td><td>${money(F.fee * c.rent)}/mo</td></tr><tr><td>Racks</td><td>${q.racks} × ${money(F.rack * c.rent)}/mo · ${F.kw} kW</td></tr>
        <tr><td>Power</td><td>$${(c.kwh * F.pue).toFixed(3)}/kWh (PUE ${F.pue})</td></tr><tr><td>Outage risk</td><td>${pct(F.risk)}/day</td></tr>
        ${q.drop.length ? `<tr><td class="bad">Transit lost</td><td class="bad">${q.drop.map(x => `${l.tr[x]}× ${CARRIERS[x].name}`).join(', ')}</td></tr>` : ''}</table>
        ${carrierLine(F)}<br><br>
        ${btn('moveDc', k + ',down', `With downtime · ${money(q.open)}`, S.money >= q.open)} ${btn('moveDc', k + ',live', `No downtime · ${money(q.live)}`, S.money >= q.live, 'primary')}</div>`;
    }).join('')}`;
}

Object.assign(A, {
  moveDc(arg) {
    const [f, how] = arg.split(','), l = locIn(S.sel), F = FAC[f];
    if (!l || !F || F.city !== l.city || f === l.fac || (F.stage ?? 0) > S.stage) return;
    const q = moveQuote(l, f), cost = how === 'live' ? q.live : q.open, c = city(l.city);
    if (S.money < cost) return;
    ask(`Move to ${F.name}?`, `${money(cost)} now${how === 'live' ? ` (move-in ${money(q.open)} + ${money(q.overlap)} for running both)` : ', with downtime'}.
      ${q.drop.length ? `<br><span class="bad">Transit not on site there is cancelled: ${q.drop.map(x => CARRIERS[x].name).join(', ')}.</span>` : ''}`, 'Move', () => {
      const from = FAC[l.fac].name;
      S.money -= cost; pop(-cost);
      l.fac = f; l.racks = q.racks; l.amp = 0; // the new building wires its standard feed
      if (F.type === 'own') l.red = 0; // redundancy in your own building has to be built
      for (const k of q.drop) delete l.tr[k];
      log(`<span class="good">Moved ${c.name}</span> from ${from} to ${F.name}${how === 'live' ? ' with no downtime' : ''}.`);
      toast(`Moved <b>${c.name}</b> to ${F.name}`, 'build');
      if (how !== 'live' && custAt(l).length) {
        hitRep(3 + Math.min(8, Math.round(bwUsed(l) * 4)), `${c.name}: planned downtime for the move.`, l); // same size as an outage
        slaBreach(l); lostAt(l, OUTAGE_LOSS, `the move in ${c.name}`);
      }
    });
  },
});
