// Boot, render, input wiring and the game loop.
// enter=true replays the card entrance animation (tab switches, not the daily refresh)
function render(enter) {
  renderStats();
  $$('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  document.body.classList.toggle('maptab', tab === 'map');
  const v = $('#view'), scroll = $('.drawer')?.scrollTop;
  v.innerHTML = VIEWS[tab]();
  v.classList.toggle('enter', !!enter);
  if (tab === 'map') { applyView(); if (scroll && !enter) $('.drawer').scrollTop = scroll; }
}

function loop() {
  if (speed && !S.over) tick();
  setTimeout(loop, speed ? 1000 / speed : 200); // 1x = one in-game hour per second
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]');
  if (t) { tab = t.dataset.tab; return render(true); }
  const a = e.target.closest('[data-act]');
  if (!a || a.disabled) return;
  const act = a.dataset.act, before = tab;
  sfx('click');
  A[act](a.dataset.arg);
  save();
  render(tab !== before || ['open', 'sel', 'fly', 'read'].includes(act));
});

// self-check of core math (silent unless something breaks)
(function selftest() {
  S = fresh();
  console.assert(reach('EU', 'NA') === reach('NA', 'EU') && reach('EU', 'EU') === 1, 'reach symmetric');
  console.assert(inPoly(0, 0, [[-1, -1], [1, -1], [1, 1], [-1, 1]]) && !inPoly(2, 0, [[-1, -1], [1, -1], [1, 1], [-1, 1]]), 'point in polygon');
  const l = { id: 1, city: 'fra', fac: 'fra-local', tr: { cheap: 2 }, racks: 1 };
  S.locs.push(l);
  console.assert(bwCap(l) === 2.25 && bwCap(l, { cheap: 1 }) === .25, 'transit capacity');
  console.assert(!CATS.pre.req({ st: 60, sto: 'sata', ram: 32 }) && CATS.pre.req({ st: 100, sto: 'nvme', ram: 64 }), 'category hardware gating');
  console.assert(signChance('EU', l) === 1 && signChance('OC', l) < .2, 'latency reach');
  S.plans.bud.price = 100; console.assert(demand() > 0, 'price clamp keeps demand positive');
})();

S = load();
if (!S) { S = fresh(); S.name = (prompt('Name your hosting company:', 'BlockHost') || 'BlockHost').slice(0, 40); log('Company founded. Pick a city on the map!'); }
if (S.over) speed = 0;
if (!S.mail.length) mail('Upstream Hosting Co.', 'Welcome, new partner!', `Welcome aboard, ${esc(S.name)}.

Pick a city on the Map and open a location, then rent reseller slices of our nodes in Servers. Bigger clients will email you here with requests: check their requirements before you accept.

Market news shows up in the News tab. Your money is settled at the end of every ${MONTH}-day month.

Good luck!`);
if (S.locs.length) tab = 'dash';
render(true);
applyAudio();
loop();
