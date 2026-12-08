// Power redundancy per location (map drawer): absorbs some power and cooling failures, cutting the daily outage chance.
// Rented datacenters sell it per rack/mo; in your own facility you build it once and run it at a higher monthly cost.

function redundancyPanel(l) {
  const own = isOwn(l), cur = l.red ?? 0;
  const tiers = REDUNDANCY.map((t, i) => {
    const up = own ? Math.max(0, t.up - REDUNDANCY[cur].up) : 0;
    const price = `${money(redMo(l, i))}/mo${own && t.up ? ` · build ${money(t.up)}` : ''}`;
    return `<div class="tier ${i === cur ? 'cur' : ''}"><b>${t.name}</b> <span class="muted">${price}${t.cut ? ` · absorbs ${pct(t.cut)} of power and cooling failures` : ''}</span><br><small class="muted">${t.desc}</small><br>
      ${i === cur ? tag('Active', 'ok') : btn('red', i, up ? `Build for ${money(up)}` : 'Switch', S.money >= up)}</div>`;
  }).join('');
  return `<h2>Power redundancy</h2><div class="card">${tiers}<b>Outage chance here: ${pct(outageRisk(l))}/day</b><br>
    <span class="muted">${own ? 'Your own building: you pay for the whole plant, so it costs more. Downgrading refunds nothing.' : 'Billed by the datacenter per rack.'}</span></div>`;
}

Object.assign(A, {
  red(i) {
    const l = locIn(S.sel), cur = l?.red ?? 0, up = l && isOwn(l) ? Math.max(0, REDUNDANCY[i].up - REDUNDANCY[cur].up) : 0;
    if (!l || +i === cur || S.money < up) return;
    S.money -= up; if (up) pop(-up);
    l.red = +i;
    log(`${city(l.city).name}: power redundancy set to ${REDUNDANCY[i].name}.`);
  },
});
