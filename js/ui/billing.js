// Business > Services: promotion and annual billing; Finance: unpaid invoices.
function billingCard() {
  const left = Math.max(0, (S.promo?.cool ?? 0) - day()), a = S.annual || 0;
  return `<div class="card"><h3>Promotions and billing</h3>Launch discount: ${pct(PROMO.off)} off a new customer's first month for ${PROMO.days} days, sign-ups +${Math.round((PROMO.boost - 1) * 100)}%, but they leave ${PROMO.churn}x as fast.<br>
    ${promoOn() ? `<b class="good">Running</b> · ${S.promo.until - day()} days left` : btn('promo', '', 'Start discount', left === 0)}${left ? ` <span class="muted">next one in ${left} days</span>` : ''}<br><br>
    Annual billing: a share of new customers pay yearly at a discount and cancel ${pct(1 - ANNUAL.churn)} less.<br>
    ${btn('annual', '-0.05', '-', a > 0)} <b>${a ? pct(a) + ' off' : 'Off'}</b> ${btn('annual', '0.05', '+', a < ANNUAL.max)}<br>
    They pay: ${['monthly', 'a quarter ahead', 'a year ahead'].map((n, i) => btn('term', i, n, true, (S.term || 0) === i ? 'on' : '')).join(' ')}<br>
    <span class="muted">Paying ahead brings the cash in early; a customer who leaves gets the unused months back. Quarterly customers leave ${pct(1 - PREPAY.q)} less, yearly ${pct(1 - ANNUAL.churn)} less.</span></div>`;
}
function unpaidCard() {
  const u = S.unpaid || [];
  if (!u.length) return '';
  return `<div class="card"><h3>Unpaid invoices</h3><table class="kv">${u.map(x => `<tr><td>${esc(x.client)}</td><td>${money(x.amt)}</td><td>${btn('collect', x.id, 'Collections', true)}</td></tr>`).join('')}</table>
    <p class="muted">Collections recovers ${pct(PAY.recover)} and keeps ${pct(PAY.fee)} as its fee.</p></div>`;
}

// Business > Marketing: tools that bring sign-ups, and the support tier
function acqCard() {
  const rows = Object.entries(ACQ).map(([k, a]) => `<tr><td><b>${a.name}</b><br><span class="muted">${a.note}</span></td><td>${acqOn(k) ? `+${Math.round(a.boost() * 100)}%` : a.need?.() === false ? '<span class="muted">locked</span>' : ''}</td>
    <td>${btn('acq', k, S.acq?.[k] ? 'On · stop' : 'Start', a.need?.() !== false, S.acq?.[k] ? 'on' : '')}</td></tr>`).join('');
  const t = supTier(), n = SUPPORT_TIERS.length - 1;
  return `<div class="card" style="grid-column: span 2"><h3>Sign-up tools and support</h3><table class="kv">${rows}</table><br>
    Support: ${btn('support', '-1', '-', (S.supTier || 0) > 0)} <b>${t.name}</b> ${btn('support', '1', '+', (S.supTier || 0) < n)}<br>
    <span class="muted">${t.perCust ? `${money(t.perCust)} per customer a month (${money(supCost())}/mo now), ` : ''}${t.churn < 1 ? `customers leave ${pct(1 - t.churn)} less often.` : 'the cheapest way to answer customers.'}</span></div>`;
}
