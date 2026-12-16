// Boot, render, input wiring and the game loop.
// enter=true replays the card entrance animation (tab switches, not the daily refresh)
function render(enter) {
  renderNav();
  renderStats();
  renderTut();
  document.title = S.name ? `${S.name} | BlockHost` : 'BlockHost'; // plain text, no escaping needed
  document.body.classList.toggle('maptab', tab === 'map');
  const v = $('#view'), scrolled = SCROLLERS.map(sel => $(sel)?.scrollTop), tabsX = $('.dtabs')?.scrollLeft || 0;
  v.innerHTML = VIEWS[tab]();
  refreshModal();
  v.classList.toggle('enter', !!enter);
  if (tab === 'map') { mountLand(); applyView(); keepTabs(enter ? 0 : tabsX); }
  // keep inner lists where the player left them on re-renders (not on tab switches)
  if (!enter) SCROLLERS.forEach((sel, i) => { const el = $(sel); if (el && scrolled[i]) el.scrollTop = scrolled[i]; });
}
const SCROLLERS = ['.drawer', '.maillist', '.fleet'];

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
  A[act](a.dataset.arg); ownerAct(act); // js/core/owner.js
  save();
  render(tab !== before || ['open', 'sel', 'pin', 'fly', 'read'].includes(act));
});

// keyboard: Space pauses/resumes, 1-5 = 1x/2x/4x/8x/16x. Not while typing or while a dialog is open.
const SPEED_KEYS = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };
let resumeSpeed = 1;
document.addEventListener('keydown', e => {
  if (dlg || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input, select, textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); A.speed(speed ? 0 : resumeSpeed); } // also stops Space "clicking" the focused button
  else if (SPEED_KEYS[e.key]) A.speed(SPEED_KEYS[e.key]);
  else return;
  if (speed) resumeSpeed = speed;
  renderStats();
});

// self-check of core math (silent unless something breaks)
(function selftest() {
  S = fresh();
  console.assert(reach('EU', 'NA') === reach('NA', 'EU') && reach('EU', 'EU') === 1, 'reach symmetric');
  console.assert(LAND.every(r => r.length === COLS), 'land rows span the map');
  console.assert(CITIES.every(c => isLand(...cellOf(c.lon, c.lat))), 'every city is on land');
  const l = { id: 1, city: 'fra', fac: 'fra-local', tr: { cheap: 2 }, racks: 1 };
  S.locs.push(l);
  console.assert(bwCap(l) === 2.25 && bwCap(l, { cheap: 1 }) === .25, 'transit capacity');
  console.assert(!CATS.pre.req({ st: 60, sto: 'sata', ram: 32 }) && CATS.pre.req({ st: 100, sto: 'nvme', ram: 64 }), 'category hardware gating');
  console.assert(signChance('EU', l) === 1 && signChance('OC', l) < .2, 'latency reach');
  S.plans.bud.price = 100; console.assert(demand() > 0, 'price clamp keeps demand positive');
})();

function found(name) {
  newGameSetup(); // difficulty, scenario and seed chosen at New game (js/core/mode.js)
  S.name = name.slice(0, 40);
  localStorage.setItem(NAME, S.name);
  sandboxStart(); // js/core/sandbox.js
  log('Company founded. Pick a city on the map!');
  mail('Upstream Hosting Co.', 'Welcome, new partner!', `Welcome aboard, ${esc(S.name)}.

Pick a city on the Map and open a location, then rent reseller slices of our nodes in Servers. Bigger clients will email you here with requests: check their requirements before you accept.

Market news shows up in the News tab. Your money is settled at the end of every ${MONTH}-day month.

Good luck!`);
}

startI18n(); // before any game text is written, so the first render is already translated
$('#langs').innerHTML = langButtons();
$('#mailKinds').innerHTML = mailKinds();
$('#headStats').innerHTML = headStats();
applyHead();
$('#ver').textContent = 'v' + VERSION;
S = load();
const returning = !!S;
if (!S) {
  S = fresh();
  // only a browser that has never named a company gets asked
  const known = localStorage.getItem(NAME);
  if (known) found(known);
  else {
    speed = 0;
    modal({ title: 'Name your hosting company', ok: 'Found company', cancel: null, fields: [{ name: 'name', label: 'Company name', value: suggestName() }, ...newFields()],
      onOk({ name, ...v }) { if (!name) return 'Enter a name.'; stashNew(v); found(name); speed = 1; tut = '0'; } }); // first visit: start the tutorial
  }
}
S.cables ??= []; S.stock ??= []; S.adv ??= {}; S.stats ??= {}; S.tsales ??= []; tsMigrate(); for (const s of S.stock) if (!loc(s.fromLoc)) s.fromLoc = (S.locs.find(l => l.city === s.from) ?? S.locs[0])?.id; // inventories are per location now
for (const k in STAFF) S.staff[k] ??= 0; S.noc ??= { ...NOC_DEFAULT }; S.abuse ??= { ...ABUSE_DEFAULT }; S.planner ??= { ...PLANNER_DEFAULT }; S.fm ??= { ...FM_DEFAULT }; S.cfo ??= { ...CFO_DEFAULT }; // saves from before cables, the inventory and newer staff
for (const k of S.cables) if (!k.kind) Object.assign(k, { kind: "wave", tier: 1, ready: 0, lit: true }); // cables from before kinds: a 100 Gbps wave
catMigrate(); // js/core/state.js
migrateSite(); // saves from before the website update
ipMigrate(); // saves from before IP addresses (js/core/ips.js)
seenMigrate(); // saves from before the nav sections (js/ui/nav.js)
rngResume(); // a seeded game carries on its random sequence (js/core/mode.js)
for (const l of S.locs) l.ddos ??= S.ddos ?? 0; // DDoS protection used to be one global tier
delete S.ddos;
if (S.over) speed = 0;
const was = speed;
if (returning) { // pick a profile before the clock runs
  speed = 0;
  modal({ title: 'Profiles', body: profileTable(), ok: `Continue ${esc(S.name)}`, cancel: null, onOk() { whatsNew(true, () => { speed = was; }); } });
} else whatsNew(false, () => {});
if (S.locs.length) tab = 'dash';
render(true);
applyAudio();
loop();
setTimeout(land, 50); // draw the map terrain right after boot, so the Map tab opens without a pause
