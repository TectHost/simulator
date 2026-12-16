// Sales > Market: what four fictional competitors charge per GB (RIVALS), cheapest overall first, with your row on top.
const rivalPrice = (r, k) => marketPrice(k) * r.mult[k];
function rivalsCard() {
  const cats = Object.keys(CATS).filter(k => S.plans[k].on);
  if (!cats.length) return '';
  const rows = cheapest(RIVALS, r => sum(cats, k => rivalPrice(r, k)));
  const cheapest1 = cats.filter(k => S.plans[k].price <= Math.min(...RIVALS.map(r => rivalPrice(r, k))) + 1e-9).length;
  return `<h2>Competitors</h2><p class="muted">Four other hosts sell the same plans, and the market price is their average. You are the cheapest on ${cheapest1} of ${cats.length} plans you sell.</p>
    <table class="tight"><tr><th>Host</th>${cats.map(k => `<th>${CATS[k].name}</th>`).join('')}<th>Style</th></tr>
    <tr><td><b translate="no">${esc(S.name)}</b> (you)</td>${cats.map(k => `<td class="nowrap ${S.plans[k].price <= marketPrice(k) ? 't1' : 't3'}"><b>$${S.plans[k].price.toFixed(2)}</b></td>`).join('')}<td class="muted">Your prices</td></tr>
    ${rows.map(r => `<tr><td translate="no">${r.name}</td>${cats.map(k => `<td class="nowrap">$${rivalPrice(r, k).toFixed(2)}</td>`).join('')}<td class="muted">${r.note}</td></tr>`).join('')}</table>`;
}
