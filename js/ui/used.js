// BidBay (used hardware) on the Servers tab, and the status line of a broken or repairing server in the fleet. Logic: js/core/repair.js.
function srvStatus(s) {
  if (s.down) return `<div class="bad">Under repair: ${FAULTS[s.down.fault].name} · ${s.down.days} day(s) left</div>`;
  if (s.ship) return `<div class="bad">In transit: arrives in ${s.ship - day()} day(s)</div>`;
  if (!s.broken) return '';
  const [t, odds] = oddsTier(s.fix), cost = faultCost(s, s.broken);
  return `<div class="bad">Broken: ${FAULTS[s.broken].name}</div><span class="tag ${t}">${odds}</span> ${btn('fix', s.id, `Repair ${money(cost)}`, S.money >= cost)}`;
}

function bidbay(l, imp) {
  if (S.stage < 2) return `<div class="grid">${locked('BidBay used hardware', 2)}</div>`;
  const cards = cheapest((S.bidbay?.items ?? []).filter(it => catOk({ st: CPUS[it.cpu].st, sto: it.sto, ram: it.ram })), usedPrice).map(it => {
    const c = CPUS[it.cpu], sto = STORAGE[it.sto], up = usedPrice(it) * imp, room = rackFits(l, it.cpu, it.ram), [t, odds] = oddsTier(it.fix);
    return `<div class="card"><h3>${c.name} · ${it.ram} GB</h3><span class="muted"><b translate="no">${it.seller}</b> · ${it.rating}% positive</span><br>
      ${c.cores} · ${c.ch}<br>${it.ram} GB ${c.ramType} · ${DRIVES}x ${sto.name} ${sto.kind}<br><span class="muted">CPU score ${c.st}</span>
      ${it.broken ? `<div class="bad">Sold as broken: ${FAULTS[it.broken].name}</div><span class="tag ${t}">${odds}</span>`
        : '<div class="good">Tested working</div><div class="bad">Used: fails twice as often, may arrive dead</div>'}
      <div class="tags">${catTags({ st: c.st, sto: it.sto, ram: it.ram })}</div>
      <b>${money(up)}</b> <span class="muted">new ${money(partsCost(it.cpu, it.ram, it.sto) * imp)}</span><br>
      ${btn('bid', it.id, room ? 'Buy' : 'No rack space/power', room && S.money >= up)}</div>`;
  }).join('');
  return `<p class="muted">Used servers from other hosts, shipped to ${city(l.city).name}. They need rack space like your own builds.
    Broken ones are cheap: pay for the repair and hope it works, or it gets scrapped for ${pct(USED.scrap)} of what you paid.</p>
    <div class="grid">${cards || '<p class="muted">No listings this week.</p>'}</div>`;
}
