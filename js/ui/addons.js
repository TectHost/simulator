// Sales > Products: the backup add-on card.
const cents = x => `$${x.toFixed(2)}`; // money() rounds to whole dollars, add-on prices need the cents
function bkCard() {
  const a = S.bkAddon ?? { on: false, price: BK.market }, n = S.customers.filter(bkBill).length, rev = bkRev();
  if (!anyBk()) return `<div class="card"><h3>Backup add-on</h3><span class="muted">Customers can add backups for a monthly fee once a location runs a backup service. Turn one on in Infrastructure, Backups.</span></div>`;
  return `<div class="card"><h3>Backup add-on</h3>Sell backups to your customers for a flat fee. The market price is ${cents(BK.market)}/mo; it costs you ${cents(BK.cost)} per GB of their RAM. Only customers at locations with backups buy it.<br>
    ${n ? `${n} customers pay ${money(rev)}/mo<br>` : ''}<br>
    ${btn('bkAddon', 'on', a.on ? 'Selling · stop' : 'Start selling', true, a.on ? 'on' : '')}
    ${btn('bkAddon', '-' + BK.step, '-', a.price > BK.min)} <b>${cents(a.price)}/mo</b> ${btn('bkAddon', String(BK.step), '+', a.price < BK.max)}</div>`;
}

// Sales > Products: the other plan add-ons, one row each
function extrasCard() {
  const rows = Object.entries(EXTRAS).map(([k, e]) => {
    const x = S.extras?.[k] ?? { on: false, price: e.market }, n = S.customers.filter(c => c.ex?.[k]).length;
    return `<tr><td><b>${e.name}</b><br><span class="muted">${e.note}${n ? ` · ${n} customers` : ''}</span></td>
      <td>${btn('extra', `${k}:on`, x.on ? 'Selling · stop' : 'Start', true, x.on ? 'on' : '')}</td>
      <td>${btn('extra', `${k}:-${EXTRA_STEP}`, '-', x.price > EXTRA_MIN)} ${cents(x.price)} ${btn('extra', `${k}:${EXTRA_STEP}`, '+', x.price < EXTRA_MAX)}</td></tr>`;
  }).join('');
  return `<div class="card" style="grid-column: span 2"><h3>Plan add-ons</h3><table class="kv">${rows}</table><p class="muted">Market prices: ${Object.values(EXTRAS).map(e => cents(e.market)).join(' · ')}. Customers keep the fee they signed up at. Revenue now ${money(exRev())}/mo.</p></div>`;
}
