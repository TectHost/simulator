// Dashboard: profit per location (PoP), with what brings money in (plans sold there) and what takes it out (costs there),
// then the company-wide costs no location carries. Per-location costs: locCosts() in js/core/state.js.

// "label $x" lines, biggest first, with a bar of each line's share; empty lines left out
const moneyLines = (entries, cls) => {
  const list = entries.filter(([, v]) => v > .5).sort((a, b) => b[1] - a[1]), total = sum(list, e => e[1]);
  return list.length ? `<table class="kv">${list.map(([k, v]) => `<tr><td>${k}</td><td class="${cls}">${money(v)}</td><td>${bar(v / total, false)}</td></tr>`).join('')}</table>`
    : '<span class="muted">Nothing yet</span>';
};

function popCards() {
  if (!S.locs.length) return '';
  const pops = S.locs.map(l => {
    const cust = custAt(l), out = locCosts(l), rev = revAt(l), cost = sum(Object.values(out), v => v);
    const plans = Object.keys(CATS).map(k => [CATS[k].name, sum(cust.filter(c => c.cat === k && !c.contract), c => c.ram * c.price)]);
    plans.push(['Contracts', sum(cust.filter(c => c.contract), c => c.ram * c.price)]);
    plans.push(['IP add-ons', ipRevAt(l)], ['Transit sales', sum(tsBuyers(l), tsBill)], ['Transit IPs', sum(tsBuyers(l), tsIpBill)]);
    return { l, cust, rev, cost, plans, out };
  }).sort((a, b) => (b.rev - b.cost) - (a.rev - a.cost));
  const co = companyCosts(), coTotal = sum(Object.values(co), v => v), lease = ipLeaseRev(), total = sum(pops, p => p.rev - p.cost) - coTotal + lease;
  const cards = pops.map(({ l, cust, rev, cost, plans, out }) => `<div class="card popcard"><h3>${city(l.city).name}
      <b class="${rev >= cost ? 'good' : 'bad'}">${money(rev - cost)}/mo</b></h3>
      <span class="muted">${FAC[l.fac].name} · ${cust.length} customers · margin ${rev ? pct((rev - cost) / rev) : '-'}</span>
      <h4>Money in <span class="good">${money(rev)}</span></h4>${moneyLines(plans, 'good')}
      <h4>Money out <span class="bad">${money(cost)}</span></h4>${moneyLines(Object.entries(out), 'bad')}</div>`).join('');
  return `<h2>Profit per location</h2><div class="grid">${cards}
    <div class="card popcard"><h3>Company-wide <b class="${lease >= coTotal ? 'good' : 'bad'}">${money(lease - coTotal)}/mo</b></h3><span class="muted">Not tied to a location: staff, marketing and loan interest.</span>
      ${lease ? `<h4>Money in <span class="good">${money(lease)}</span></h4>${moneyLines([['IP leasing', lease]], 'good')}` : ''}
      <h4>Money out <span class="bad">${money(coTotal)}</span></h4>${moneyLines(Object.entries(co), 'bad')}
      <br>Total profit <b class="${total >= 0 ? 'good' : 'bad'}">${money(total)}/mo</b></div></div>`;
}
