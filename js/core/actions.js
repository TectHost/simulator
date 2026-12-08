// Everything a button can do. Buttons carry data-act (method name) and data-arg.
function buildSpec() {
  const b = S.build, cpu = CPUS[b.cpu];
  const ram = Math.min(b.ram, cpu.maxRam);
  return { cpu, ram, cost: partsCost(b.cpu, ram, b.sto), w: cpu.w + ram * .375 + 40, u: CHASSIS[cpu.ch].u };
}

const partsCost = (k, ram, sto) => { const c = CPUS[k]; return (CHASSIS[c.ch].cost + c.cost + ram * (c.ecc ? ECC_PRICE : RAM_PRICE) + STORAGE[sto].cost * DRIVES) * S.market.hw; };

// key marks the offer as recently bought in the shop (last 8; old saves have no S.bought)
const wasBought = key => (S.bought ?? []).includes(key);
const buildKey = ram => `build:${S.build.cpu}/${ram}/${S.build.sto}`;
function addServer(l, s, up, key) {
  S.bought = [key, ...(S.bought ?? []).filter(k => k !== key)].slice(0, 8);
  S.money -= up; pop(-up);
  S.servers.push({ id: S.nid, loc: l.id, used: 0, up, ...s, name: `${s.name} #${S.nid++}` });
  sfx('buy');
  log(`Added ${s.name} in ${city(l.city).name}.`);
}

const A = {
  speed(n) { if (!S.over) speed = +n; },
  go(t) { tab = t; },
  sel(id) { S.sel = id; },

  // ---- locations ----
  open(f) {
    const c = city(S.sel), F = FAC[f], cost = openCost(F, c);
    if (!F || F.city !== c.id || locIn(S.sel) || S.money < cost || (F.stage ?? 0) > S.stage) return;
    S.money -= cost; pop(-cost);
    const l = { id: S.nid++, city: c.id, fac: f, tr: {}, racks: 0, ddos: 0 };
    S.locs.push(l); S.at = l.id;
    log(`<span class="good">Opened ${F.name} in ${c.name}.</span>`);
    toast(`Opened <b>${c.name}</b> · ${F.name}`, 'build');
  },
  close() {
    const l = locIn(S.sel);
    if (!l || srvAt(l).length) return;
    S.locs = S.locs.filter(x => x !== l);
    S.cables = S.cables.filter(k => k.a !== l.id && k.b !== l.id);
    log(`Closed ${city(l.city).name}.`);
  },
  tr(arg) {
    const [k, d] = arg.split(','), l = locIn(S.sel);
    if (+d > 0 && ((CARRIERS[k].stage ?? 0) > S.stage || !FAC[l.fac].carriers.includes(k))) return;
    l.tr[k] = Math.max(0, (l.tr[k] || 0) + +d);
    if (+d > 0) log(`${city(l.city).name}: added ${CARRIERS[k].gbps} Gbps of ${CARRIERS[k].name}.`);
  },
  cable(id) {
    const a = locIn(S.sel), b = loc(+id);
    if (!a || !b) return;
    const q = cableQuote(a, b);
    if (q.why || S.money < q.up) return;
    S.money -= q.up; pop(-q.up);
    S.cables.push({ a: q.a, b: q.b, km: q.km });
    log(`<span class="good">Lit a private cable</span> ${city(a.city).name} - ${city(b.city).name} (${q.km.toLocaleString()} km).`);
    toast(`Cable lit: <b>${city(a.city).name} - ${city(b.city).name}</b>`, 'cable');
  },
  cutCable(pair) {
    const [a, b] = pair.split(',').map(Number), k = S.cables.find(x => x.a === a && x.b === b);
    if (!k) return;
    ask('Cut this cable?', `${city(loc(a).city).name} - ${city(loc(b).city).name}: the build cost is not refunded.`, 'Cut cable', () => {
      S.cables = S.cables.filter(x => x !== k);
      log(`Cut the cable ${city(loc(a).city).name} - ${city(loc(b).city).name}.`);
    });
  },
  rack(d) {
    const l = loc(S.at);
    if (+d > 0) { l.racks++; log(`${city(l.city).name}: rented a rack.`); return; }
    const u = rackUse(l);
    if (l.racks > 0 && u.u <= (l.racks - 1) * 42 && u.w <= (l.racks - 1) * FAC[l.fac].kw * 1000) l.racks--;
  },
  at(id) { S.at = +id; },
  here() { const l = locIn(S.sel); if (l) { S.at = l.id; tab = 'servers'; } },

  // ---- hardware ----
  resell(id) {
    const l = loc(S.at), o = resellAt(l).find(x => x.id === id);
    if (!o) return; // offers are local to each building
    const { id: _, city: __, ...r } = o;
    addServer(l, { ...r, kind: 'resell' }, 0, 'resell:' + id);
  },
  rent(id) {
    const l = loc(S.at), r = rentedAt(l).find(x => x.id === id);
    if (!r || S.stage < 1 || S.money < r.up) return; // only what a provider sells in this building
    const { id: _, up, ...spec } = r;
    addServer(l, { ...spec, kind: 'rent', name: `${r.cpuName} ${r.ram} GB` }, up, 'rent:' + id);
  },
  bset(arg) {
    const [k, v] = arg.split(':');
    S.build[k] = k === 'ram' ? +v : v;
    S.build.ram = Math.min(S.build.ram, CPUS[S.build.cpu].maxRam);
  },
  build() {
    const l = loc(S.at), b = buildSpec(), u = rackUse(l), c = rackCap(l);
    const up = b.cost * (city(l.city).imp ?? 1);
    if (S.stage < 2 || S.money < up || u.u + b.u > c.u || u.w + b.w > c.w) return;
    const sto = STORAGE[S.build.sto];
    addServer(l, { kind: 'own', name: `${b.cpu.name} ${b.ram} GB`, cpu: S.build.cpu, ram: b.ram, st: b.cpu.st, sto: S.build.sto,
      cpuName: b.cpu.name, cores: b.cpu.cores, ramType: b.cpu.ramType, disks: `${DRIVES}x ${sto.name} ${sto.kind}` }, up, buildKey(b.ram));
  },
  migrate(id) {
    const s = S.servers.find(x => x.id === +id), plan = s && migrationPlan(s);
    if (!s) return;
    if (!plan) return notice('No room to move these clients', `The other servers don't have enough free RAM that fits these clients' plans${S.customers.some(c => c.sid === s.id && c.contract) ? ' (contract clients must stay in ' + city(loc(s.loc).city).name + ')' : ''}. Add a server first.`);
    const to = {};
    for (const [, x] of plan) to[x.name] = (to[x.name] || 0) + 1;
    ask(`Move clients off ${s.name}?`, `${plan.length} clients move to ${Object.entries(to).map(([n, k]) => `<b>${n}</b> (${k})`).join(', ')}.
      Then the server is ${s.kind === 'own' ? `sold for ${money(s.up * .4)}` : 'cancelled'}.`, 'Move and cancel', () => {
      for (const [c, x] of plan) moveCustomer(c, x);
      log(`Moved ${plan.length} clients off ${s.name}.`);
      for (const l of new Set(plan.map(([, x]) => loc(x.loc)))) netAlert(l);
      A.drop(s.id);
    });
  },
  drop(id) {
    const s = S.servers.find(x => x.id === +id);
    if (s.used > 0) return;
    if (s.kind === 'own') S.money += s.up * .4;
    S.servers = S.servers.filter(x => x !== s);
    sfx('sell');
    log(`Removed ${s.name}.`);
  },

  // ---- business ----
  stage() {
    const n = STAGES[S.stage + 1];
    if (!n || S.money < n.cost || S.customers.length < n.req) return;
    S.money -= n.cost; pop(-n.cost); S.stage++;
    log(`<span class="good">Upgraded to ${n.name}!</span>`);
    toast(`Upgraded to <b>${n.name}</b>`, 'stage');
    if (S.stage === 1 && !S.domain) toast('You left the upstream marketplace: register a domain and build a website in <b>Business</b>', 'bad');
  },
  plan(k) { S.plans[k].on = !S.plans[k].on; },
  match(k) { S.plans[k].price = +marketPrice(k).toFixed(2); },

  // ---- inbox & news ----
  mailFilter(f) { mailFilter = f; },
  read(id) { const m = findMail(id); if (m) { m.read = true; S.openMail = m.id; } },
  // offers still waiting for a reply can't be deleted: decline them first
  delMail(id) { const m = findMail(id); if (m && m.deal?.status !== 'open') S.mail = S.mail.filter(x => x !== m); },
  clearMail(which) {
    const unread = which === 'unread';
    ask('Clear inbox?', unread ? 'Deletes every unread email. Read mail and offers still waiting for a reply are kept.'
      : 'Deletes every read email. Unread mail and offers still waiting for a reply are kept.', 'Clear', () => { S.mail = S.mail.filter(m => !canClear(m, unread)); });
  },
  accept(id) { const d = findMail(id)?.deal; if (d?.status === 'open' && dealCheck(d).ok) signContract(d); },
  decline(id) { const d = findMail(id)?.deal; if (d?.status === 'open') d.status = 'declined'; },
  haggle(id) {
    const m = findMail(id), d = m?.deal;
    if (d?.status !== 'open' || d.haggled) return;
    d.haggled = true;
    const who = m.from.split(' · ')[0];
    if (Math.random() < .35 + S.rep / 250) {
      d.price = +(d.price * 1.12).toFixed(2);
      mail(m.from, `Re: ${m.subject}`, `OK, you drive a hard bargain. We can do $${d.price.toFixed(2)}/GB (${money(d.ram * d.price)}/mo). The offer in the first email is updated.

${who}`);
    } else if (Math.random() < .3) {
      d.status = 'lost';
      mail(m.from, `Re: ${m.subject}`, `Sorry, that's above our budget. We've decided to go with another host.

${who}`);
    } else mail(m.from, `Re: ${m.subject}`, `That's more than we can pay. Our original offer still stands.

${who}`);
  },
  music() { setAudio('music'); },
  sound() { setAudio('sfx'); },
  settingsMenu() { $('#settingsMenu').classList.toggle('on'); },
  price(arg) { const [k, d] = arg.split(','); S.plans[k].price = clamp(+(S.plans[k].price + +d).toFixed(2), .5, 15); },
  domain() {
    if (S.stage < 1) return;
    modal({
      title: 'Register a domain', ok: 'Register',
      fields: [{ name: 'name', label: 'Name (letters, numbers, dashes)', value: S.name.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30), max: 30 },
        { name: 'tld', label: 'Ending', value: '.com', options: cheapest(Object.entries(TLD), ([, p]) => p).map(([t, p]) => [t, `${t} · $${p}/yr`]) }],
      onOk({ name, tld }) {
        if (S.domain) return;
        const base = name.toLowerCase().replace(/\.[a-z]+$/, '');
        if (!/^[a-z0-9-]{2,30}$/.test(base)) return 'Use 2-30 letters, numbers or dashes.';
        if (!(tld in TLD)) return 'Pick an ending from the list.';
        if (S.money < TLD[tld]) return `Not enough money: ${tld} costs $${TLD[tld]}.`;
        S.money -= TLD[tld]; S.domain = base + tld;
        log(`Registered ${S.domain}.`);
      },
    });
  },
  web() {
    const n = WEB[S.web + 1];
    if (!n || S.stage < 1 || !S.domain || S.money < n.cost) return;
    S.money -= n.cost; S.web++;
    log(`Launched website: ${n.name}.`);
  },
  mkt(k) { S.mkt[k] = !S.mkt[k]; log(`${MKT[k].name} ${S.mkt[k] ? 'started' : 'stopped'}.`); },
  hire(k) { if (S.staff[k] < STAFF[k].max) { S.staff[k]++; log(`Hired: ${STAFF[k].name}.`); } },
  fire(k) { if (S.staff[k] > 0) S.staff[k]--; },
  // DDoS protection is bought per location (the one open in the map drawer)
  ddos(i) {
    const l = locIn(S.sel);
    if (!l || (DDOS[i].stage ?? 0) > S.stage) return;
    l.ddos = +i;
    log(`${city(l.city).name}: DDoS protection set to ${DDOS[i].name}.`);
  },
  backups(i) { S.backups = +i; },
  panel(i) {
    const p = PANELS[i];
    if (+i <= S.panel || S.money < p.up) { if (+i < S.panel) S.panel = +i; return; }
    S.money -= p.up; S.panel = +i;
    log(`Switched to ${p.name}.`);
  },
  borrow(n) {
    n = Math.min(+n, LOAN_LIMIT[S.stage] - S.debt);
    if (n <= 0) return;
    S.debt += n; S.money += n; pop(n);
    log(`Borrowed ${money(n)}.`);
  },
  repay(n) {
    n = Math.min(+n || S.debt, S.debt, Math.max(0, S.money));
    if (n <= 0) return;
    S.debt -= n; S.money -= n; pop(-n);
    log(`Repaid ${money(n)}.`);
  },
  rename() {
    modal({ title: 'Rename company', ok: 'Rename', fields: [{ name: 'name', label: 'Company name', value: S.name }],
      onOk({ name }) { if (!name) return 'Enter a name.'; S.name = name.slice(0, 40); localStorage.setItem(NAME, S.name); } });
  },
  reset() {
    ask('Start over?', `This deletes the save of <b>${esc(S.name)}</b>. Other profiles are kept.`, 'Delete and restart',
      () => { wiping = true; localStorage.removeItem(saveKey(profile)); location.reload(); });
  },
  // ---- profiles ----
  profile(id) { if (id !== profile && load(id)) { save(); wiping = true; localStorage.setItem(PROFILE, id); location.reload(); } },
  newGame() {
    modal({ title: 'New game', body: 'Your current game stays saved as its own profile.', ok: 'Start',
      fields: [{ name: 'name', label: 'Company name', value: localStorage.getItem(NAME) || suggestName() }],
      onOk({ name }) {
        if (!name) return 'Enter a name.';
        localStorage.setItem(NAME, name.slice(0, 40));
        const id = String(Math.max(0, ...profiles().map(p => +p.id || 0)) + 1);
        save(); wiping = true; localStorage.setItem(PROFILE, id); location.reload(); // boot founds the company under the remembered name
      } });
  },
  delProfile(id) {
    const p = load(id);
    if (id === profile || !p) return;
    ask('Delete profile?', `<b>${esc(p.name)}</b> (day ${Math.floor(p.hour / 24) + 1}) will be gone for good.`, 'Delete', () => localStorage.removeItem(saveKey(id)));
  },
};
