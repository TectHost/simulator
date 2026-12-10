// Rack power circuits: draw more kW per rack instead of renting another rack. Data in CIRCUITS (js/data/facilities.js), costs in js/core/state.js.
const ampName = (l, i) => { const c = circuits(l)[i - 1]; return i ? `${c.v} V ${c.a} A ${c.ph === 3 ? '3-phase' : '1-phase'}` : 'Standard feed'; };

function circuitCard(l) {
  const F = FAC[l.fac], cur = l.amp ?? 0, u = rackUse(l);
  const ids = cheapest([0, ...circuits(l).map((_, k) => k + 1)].filter(i => ampOk(l, i)), i => ampMo(l, i));
  const opt = i => {
    const fits = u.w <= l.racks * kwOf(l, i) * 1000, cost = ampCost(l, i);
    const fee = i ? `+${money(ampMo(l, i))}/mo per rack` : 'included';
    return btn('amp', i, `${ampName(l, i)}<small>${kwOf(l, i)} kW · ${fee}</small>${i === cur ? '' : `<small>${fits ? `install ${money(cost)}` : 'servers draw more'}</small>`}`,
      i !== cur && fits && S.money >= cost, i === cur ? 'on' : '');
  };
  const rule = city(l.city).reg === 'NA' ? '208 V circuits, loaded to 80% of the breaker (US continuous-load rule).' : '230/400 V circuits, usable up to the breaker rating.';
  return `<div class="card"><h3>Power circuit</h3>Each rack is wired with one circuit: ${rule}
    Cooling here handles up to ${F.max} kW a rack.${isOwn(l) ? ' Your own building pays once for switchgear, UPS and cooling per extra kW.' : ''}<br>
    Now: <b>${ampName(l, cur)}</b> · ${rackKw(l)} kW per rack${cur ? ` · +${money(ampMo(l))}/mo per rack` : ''}
    <div class="opts">${ids.map(opt).join('')}</div>
    <span class="muted">Changing it rewires every rack here. New racks get the same circuit.</span></div>`;
}

Object.assign(A, {
  amp(arg) {
    const l = loc(S.at), i = +arg, cost = ampCost(l, i);
    if (!l || i === (l.amp ?? 0) || !ampOk(l, i) || S.money < cost || rackUse(l).w > l.racks * kwOf(l, i) * 1000) return;
    S.money -= cost; pop(-cost);
    l.amp = i;
    log(`${city(l.city).name}: racks rewired to ${ampName(l, i)} (${kwOf(l, i)} kW each).`);
  },
});
