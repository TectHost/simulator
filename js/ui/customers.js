// Customers tab: everyone you host, filtered by location, with a button to kick a customer off your servers.
let custLoc = 'all'; // view setting: 'all' or a location id

Object.assign(A, {
  custLoc(id) { custLoc = id === 'all' ? 'all' : +id; PAGE.cust = PAGE.deals = 0; },
  // contract clients stay until their contract ends; anyone else can be removed, freeing their RAM
  kick(id) {
    const c = S.customers.find(x => x.id === +id);
    if (!c || c.contract) return;
    removeCustomer(c);
    S.customers = S.customers.filter(x => x !== c);
    log(`Kicked ${c.name} (${c.ram} GB in ${city(loc(c.loc).city).name}).`);
  },
  // end a contract early: pay the exit fee now, the client's servers are freed
  endDeal(id) {
    const k = S.contracts.find(x => x.id === +id);
    if (!k) return;
    const fee = exitFee(k);
    ask('End contract?', `${k.client} leaves now. You pay ${money(fee)}: half of what is left on the contract (${money(k.ram * k.price)}/mo until day ${k.until}).`, 'End contract', () => {
      if (S.money < fee) return `Not enough money: it costs ${money(fee)}.`;
      S.money -= fee; pop(-fee);
      endContract(k);
      log(`Ended the contract with ${k.client} early: paid ${money(fee)}.`);
      mail(k.client, 'Contract terminated', `We received your termination payment of ${money(fee)}. We'll move our servers elsewhere.`);
    });
  },
});

VIEWS.customers = function () {
  if (!S.customers.length) return '<p class="muted">No customers yet.</p>';
  if (custLoc !== 'all' && !loc(custLoc)) custLoc = 'all'; // the location was closed
  const here = custLoc === 'all' ? S.customers : S.customers.filter(c => c.loc === custLoc);
  const pick = `<p class="loc-pick">${btn('custLoc', 'all', `All (${S.customers.length})`, true, custLoc === 'all' ? 'on' : '')}
    ${S.locs.map(l => btn('custLoc', l.id, `${city(l.city).name} (${S.customers.filter(c => c.loc === l.id).length})`, true, custLoc === l.id ? 'on' : '')).join(' ')}</p>`;
  const by = (key, names) => Object.entries(names).map(([k, n]) => {
    const c = here.filter(x => x[key] === k).length;
    return c ? `<div class="reg"><span>${n} (${c})</span>${bar(c / here.length, false)}</div>` : '';
  }).join('');
  const deals = paged('deals', S.contracts.filter(k => custLoc === 'all' || k.loc === custLoc), 20), list = paged('cust', [...here].reverse(), 50);
  return `${pick}<div class="grid"><div class="card"><h3>By region</h3>${by('reg', Object.fromEntries(Object.entries(REGIONS).map(([k, v]) => [k, v[0]])))}</div>
    <div class="card"><h3>By plan</h3>${by('cat', Object.fromEntries(Object.entries(CATS).map(([k, v]) => [k, v.name])))}</div></div>
    ${deals.items.length ? `<h2>Contracts</h2>${deals.bar}<table><tr><th>Client</th><th>Plan</th><th>RAM</th><th>Bandwidth</th><th>Location</th><th>Pays</th><th>Until</th><th></th></tr>${deals.items.map(k =>
      `<tr><td>${k.client}</td><td>${CATS[k.cat].name}</td><td>${k.ram} GB</td><td>${k.gbps} Gbps</td><td>${city(loc(k.loc).city).name}</td><td>${money(k.ram * k.price)}/mo</td><td>Day ${k.until}</td>
       <td>${btn('endDeal', k.id, `End · ${money(exitFee(k))}`, S.money >= exitFee(k))}</td></tr>`).join('')}</table>${deals.bar}` : ''}
    <h2>Customers (${here.length}), newest first</h2>${list.bar}
    ${list.items.length ? `<table><tr><th>Server name</th><th>Plan</th><th>From</th><th>Hosted in</th><th>RAM</th><th>Pays</th><th>Since</th><th></th></tr>${list.items.map(c =>
      `<tr><td>${c.name}${c.contract ? ' ' + tag('contract', 'ok') : ''}</td><td>${CATS[c.cat].name}</td><td>${REGIONS[c.reg][0]}</td><td>${city(loc(c.loc).city).name}</td><td>${c.ram} GB</td>
       <td>${money(c.ram * c.price)}/mo</td><td>Day ${c.since}</td><td>${c.contract ? '' : btn('kick', c.id, 'Kick')}</td></tr>`).join('')}</table>${list.bar}` : '<p class="muted">No customers here.</p>'}
    <p class="muted">Kicking frees the customer's RAM at once and they stop paying. Contract clients stay until their contract ends, unless you end it early and pay half of what is left.</p>`;
};
