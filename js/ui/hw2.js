// Servers tab card: top-of-rack switches, generator, build fault-rate preview, storage tiers, cold backups.
const rebuildTag = s => s.rebuild ? `<small class="t2">Rebuilding mirror: ${s.rebuild.h} h</small><br>` : '';
function hwCard(l) {
  const b = S.build, cpu = CPUS[b.cpu], t = torOf(l), plain = { kind: 'own', cpu: b.cpu }, ram = Math.min(b.ram, cpu.maxRam);
  const eccCost = cpu.ecc ? ram * (ECC_PRICE - RAM_PRICE) * S.market.hw : 0, rate = faultsYr(plain);
  const tiers = TOR.map((x, i) => btn('tor', `${l.id}:${i}`, `${x.name}<small>${money(x.cost)} each</small>`, true, (l.tor ?? 0) === i ? 'on' : '')).join('');
  const gen = genOn(l) ? `<tr><td>Generator</td><td>fuel and upkeep ${money(fuelMo(l))}/mo · last test ${genAge(l)} days ago · fails to start ${pct(genFail(l))}
      ${btn('gtest', l.id, `Test run ${money(GENSET.test)}`, S.money >= GENSET.test)}</td></tr>` : '';
  const hot = Object.entries(STORAGE).map(([k, s]) => `${s.kind} ${money(s.cost / TB[k])}/TB`).join(' · ');
  return `<div class="card"><h3>Switches, faults and storage</h3><table class="kv">
    <tr><td>Rack switches</td><td><div class="opts">${tiers}</div>${money(torMo(l))}/mo for ${l.racks} rack(s)${t.fail ? ` · ${pct(t.fail * 365)} a year a switch dies and the rack is offline for a day` : ' · a pair covers a failure'}</td></tr>${gen}
    <tr><td>This build</td><td>about ${pct(rate)} faults a year${cpu.ecc ? ` (non-ECC would be ${pct(rate * 2)}) · ECC RAM costs ${money(eccCost)} more` : ' · no ECC: twice the faults of an ECC build'}${cpu.ch === '2U4N' ? ' · blade node: 4 servers in 2U share the PSUs, 1.5x the faults and no spare PSU' : ''}</td></tr>
    <tr><td>Storage tiers</td><td>${hot}</td></tr>
    <tr><td>Backups on</td><td>${btn('cold', '', S.cold ? 'Cold HDD pool' : 'Hot storage', S.backups > 0, S.cold ? 'on' : '')} ${S.backups ? `cold costs ${pct(COLD.cost)} of the price, a restore costs ${COLD.rep} more reputation` : 'needs a backup service'}</td></tr></table></div>`;
}
