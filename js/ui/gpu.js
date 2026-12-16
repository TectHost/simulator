// Business > Services: the GPU hosting card.
function gpuCard() {
  const head = '<h3>GPU hosting</h3>';
  if (S.stage < GPU.stage) return `<div class="card">${head}<span class="muted">Needs ${STAGES[GPU.stage].name}</span></div>`;
  const nodes = S.gpu?.nodes ?? [], rows = nodes.map((n, i) => `<tr><td>${esc(city(S.locs.find(l => l.id === n.loc).city).name)}<br><span class="muted">${GPU.gpus} GPUs · ${money(gpuRate(n))}/GPU-hour</span></td>
    <td>${money(gpuNodeRev(n))}/mo<br><span class="muted">power ${money(gpuNodeMo(n))}/mo</span></td><td>${btn('gpuSell', i, `Sell ${money(gpuResale(n))}`, true)}</td></tr>`).join('');
  const buy = S.locs.map((l, i) => btn('gpuBuy', i, `Add node in ${city(l.city).name}`, gpuRoom(l) && S.money >= GPU.cost, 'primary')).join(' ');
  return `<div class="card" style="grid-column: span 2">${head}An unrelated market: rent 8-GPU nodes by the hour for AI and rendering work. A node costs ${money(GPU.cost)} and draws ${GPU.kw} kW of rack power. Demand now: <b>${pct(gpuUtil())}</b> of GPU-hours sold. The hourly rate falls ${pct(GPU.fade)} a year as newer cards ship.<br>
    ${nodes.length ? `${nodes.length} node(s): <b>${money(gpuRev() - gpuCost())}/mo</b> after power<br><table class="kv">${rows}</table>` : ''}${buy || '<p class="muted">Open a location first.</p>'}</div>`;
}
