// Location drawer: cooling, power contract, load and spare parts.
function powerCard(l) {
  const own = srvAt(l).some(s => s.kind === 'own'), load = powerLoad(l), hot = load >= OVER.warn;
  return `<div class="card"><h3>Power and spares</h3><table class="kv">
    <tr><td>${term('PUE', 'Cooling now')}</td><td>PUE ${pueNow(l).toFixed(2)} <span class="muted">(${FAC[l.fac].pue} typical, ${coolAdj(l) > 0 ? 'warm' : 'cool'} season)</span></td></tr>
    <tr><td>Power price</td><td>$${kwhPrice(l).toFixed(3)}/kWh${ppaOn(l) ? ` <span class="muted">fixed until day ${l.ppa.until}</span>` : ''}</td></tr>
    ${own ? `<tr><td>Load</td><td class="${load > 1 ? 't3' : hot ? 't2' : ''}">${pct(load)} of committed kW${load > 1 ? ` · overage billed ×${OVER.mult}` : hot ? ' · close to the limit' : ''}</td></tr>
    <tr><td>Billing</td><td>${btn('flat', l.id, l.flat ? `Flat: ${pct(FLAT.rate)} of committed` : 'Metered: what you use', true, l.flat ? 'on' : '')}</td></tr>
    <tr><td>Fixed price</td><td>${ppaOn(l) ? 'Running' : btn('ppa', l.id, `Fix $${ppaPrice(l).toFixed(3)}/kWh for ${PPA.years} years`, true)}</td></tr>` : ''}
    ${FAC[l.fac].type === 'green' ? `<tr><td>Green premium</td><td>business customers here pay ${pct(GREEN.prem)} more</td></tr>` : ''}
    <tr><td>Spare kits</td><td>${l.spares || 0} / ${SPARES.max} ${btn('spare', l.id, `Buy a kit ${money(SPARES.cost)}`, (l.spares || 0) < SPARES.max && S.money >= SPARES.cost)}</td></tr></table>
    <p class="muted">Flat power beats metering above ${pct(FLAT.rate)} load. A fixed price protects you from power spikes but costs ${pct(PPA.prem)} more than today's. A spare kit cuts one repair's downtime to a quarter.</p></div>`;
}
