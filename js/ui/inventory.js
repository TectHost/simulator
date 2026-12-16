// Inventory: each location has its own. An owned server you take out of a location waits in that location's inventory (s.fromLoc, s.from = its city) until you install it there,
// ship it to another location's inventory (you pay the shipping, it is NOT installed) or sell it (55% of the price paid, 10 points less each year).
// Rented and reseller servers are subscriptions, so they can only be cancelled. Servers under repair (s.down) can't be stored: their timer runs in S.servers.
const stockValue = resale;
const canStore = s => s.kind === 'own' && !s.used && !s.down;
// the way out of a server you no longer need: owned hardware keeps its value in the inventory, anything else is cancelled
const retire = s => canStore(s) ? A.store(s.id) : A.drop(s.id);

// What it costs to ship server s to location l. A stored server sits where it came from (s.from city, s.fromLoc), so reinstalling it there is free.
// Customs = the import-duty gap (`imp`) between the two cities on the server's value; moving to a cheaper-import city costs none.
function shipQuote(s, l) {
  const fromCity = city(s.from ?? loc(s.loc)?.city), none = { km: 0, freight: 0, handling: 0, customs: 0, insurance: 0, total: 0 };
  if (!fromCity || (s.fromLoc ?? s.loc) === l.id) return none;
  const to = city(l.city), km = Math.round(kmBetween(fromCity, to) * SHIP.route), kg = SHIP.kgBase + SHIP.kgPerU * CHASSIS[CPUS[s.cpu].ch].u;
  const q = { km, freight: Math.round(kg * (SHIP.perKg + SHIP.perKgKm * km)), handling: SHIP.handling,
    customs: Math.round(s.up / (fromCity.imp ?? 1) * Math.max(0, (to.imp ?? 1) - (fromCity.imp ?? 1))), insurance: Math.round(s.up * SHIP.insure) };
  return { ...q, total: q.freight + q.handling + q.customs + q.insurance };
}

Object.assign(A, {
  store(id) {
    const s = S.servers.find(x => x.id === +id);
    if (!s || !canStore(s)) return;
    S.servers = S.servers.filter(x => x !== s);
    s.from = loc(s.loc).city; s.fromLoc = s.loc; delete s.loc;
    S.stock.push(s);
    sfx('sell');
    log(`${s.name} moved to the inventory.`);
  },
  // straight to another location (any city): the same as store + install, with the rack check in the dialog
  moveTo(id) {
    const s = S.servers.find(x => x.id === +id), to = S.locs.filter(l => l.id !== s?.loc);
    if (!s || !canStore(s)) return;
    if (!to.length) return notice('No other location', 'Open a second location on the Map first.');
    modal({ title: `Move ${s.name}`, body: 'The server keeps its value and is installed at once, but you pay to ship it: freight by distance, handling, insurance and import duty. It must fit the racks there.', ok: 'Move',
      fields: [{ name: 'to', label: 'Move to', value: String(to[0].id), options: to.map(l => [String(l.id), `${city(l.city).name} · ${FAC[l.fac].name} · ${money(shipQuote(s, l).total)}`]) }],
      onOk({ to: lid }) {
        const l = loc(+lid);
        if (!l || !rackFits(l, s.cpu, s.ram)) return `No rack space or power left in ${l ? city(l.city).name : 'that location'}.`;
        const q = shipQuote(s, l);
        if (S.money < q.total) return `Shipping to ${city(l.city).name} costs ${money(q.total)}: you don't have it.`;
        S.money -= q.total; pop(-q.total);
        log(`Moved ${s.name} to ${city(l.city).name} (shipping ${money(q.total)}).`);
        s.loc = l.id;
      } });
  },
  // installs in the location whose inventory holds it: no shipping, it is already there
  install(id) {
    const s = S.stock.find(x => x.id === +id), l = s && loc(s.fromLoc);
    if (!l || !rackFits(l, s.cpu, s.ram)) return;
    S.stock = S.stock.filter(x => x !== s);
    const { from, fromLoc, ...rest } = s;
    S.servers.push({ ...rest, loc: l.id });
    sfx('buy');
    log(`Installed ${s.name} in ${city(l.city).name}.`);
  },
  // ships it to the inventory of another location; nothing is installed
  invMove(id) {
    const s = S.stock.find(x => x.id === +id), to = S.locs.filter(l => l.id !== s?.fromLoc);
    if (!s) return;
    if (!to.length) return notice('No other location', 'Open a second location on the Map first.');
    modal({ title: `Move ${s.name}`, body: 'The server goes to the inventory of that location, not into a rack. You pay to ship it: freight by distance, handling, insurance and import duty.', ok: 'Move',
      fields: [{ name: 'to', label: 'Move to', value: String(to[0].id), options: to.map(l => [String(l.id), `${city(l.city).name} · ${FAC[l.fac].name} · ${money(shipQuote(s, l).total)}`]) }],
      onOk({ to: lid }) {
        const l = loc(+lid);
        if (!l) return 'Pick a location.';
        const q = shipQuote(s, l);
        if (S.money < q.total) return `Shipping to ${city(l.city).name} costs ${money(q.total)}: you don't have it.`;
        S.money -= q.total; pop(-q.total);
        s.from = l.city; s.fromLoc = l.id;
        log(`Moved ${s.name} to the inventory of ${city(l.city).name} (shipping ${money(q.total)}).`);
      } });
  },
  sellStock(id) {
    const s = S.stock.find(x => x.id === +id);
    if (!s) return;
    S.stock = S.stock.filter(x => x !== s);
    S.money += stockValue(s); pop(stockValue(s));
    sfx('sell');
    log(`Sold ${s.name} for ${money(stockValue(s))}.`);
  },
});

VIEWS.inventory = function () {
  if (!S.locs.length) return `<p class="card tip">Open a location on the Map first. ${btn('go', 'map', 'Go to map', true, 'primary')}</p>`;
  const l = loc(S.at) || S.locs[0], here = stockAt(l), name = city(l.city).name;
  const card = s => {
    const fit = rackFits(l, s.cpu, s.ram);
    return `<div class="card"><h3>${s.name}</h3>${specLine(s)}<br><b>${money(stockValue(s))}</b> if sold${s.worn ? ' · used' : ''}${s.broken ? ' · <span class="bad">broken</span>' : ''}
      <div class="tags">${catTags(s)}</div>${btn('install', s.id, fit ? `Install in ${name}` : `No rack space in ${name}`, fit, 'primary')} ${btn('invMove', s.id, 'Move to...', S.locs.length > 1)} ${btn('sellStock', s.id, `Sell ${money(stockValue(s))}`)}</div>`;
  };
  const pick = S.locs.map(x => btn('at', x.id, `${city(x.city).name} (${stockAt(x).length})`, true, x.id === l.id ? 'on' : '')).join(' ');
  return `<h2>Inventory</h2><p class="loc-pick">Location: ${pick}</p>${here.length ? `
    <p class="muted">${here.length} server(s) here worth ${money(sum(here, stockValue))} if sold. Install puts a server in a rack of this location. Move to... ships it to the inventory of another location (it is not installed there); shipping depends on the distance. Nothing is lost while a server waits.</p>
    <div class="grid">${here.map(card).join('')}</div>` : '<p class="card tip">Empty here. When you remove an owned server (or move its clients and cancel it) it waits in this location instead of being sold for 40%.</p>'}
    ${S.stock.length > here.length ? `<p class="muted">${S.stock.length - here.length} more in your other locations.</p>` : ''}`;
};
