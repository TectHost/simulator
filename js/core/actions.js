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
  const cash = s.kind === 'own' ? upCash(up) : up; // financing (js/core/equity.js) pays only part up front
  S.money -= cash; pop(-cash);
  S.capex = (S.capex || 0) + cash; // hardware bought this tax year, written off against its profit (js/core/tax.js)
  if (cash < up) eqLoanAdd(up - cash);
  S.servers.push({ id: S.nid, loc: l.id, used: 0, up, since: S.hour, ...s, name: `${s.name} #${S.nid++}` });
  sfx('buy');
  log(`Added ${s.name} in ${city(l.city).name}.`);
  shipOrder(S.servers[S.servers.length - 1], l, key); // lead time of own builds and BidBay buys: js/core/events2.js
}

// take a reseller slice or rented server offer (resellAt / rentedAt) at location l: shared by the buttons and the capacity planner
const takeResell = (l, o) => { const { id, city: _, ...r } = o; addServer(l, { ...r, kind: 'resell' }, 0, 'resell:' + id); };
const takeRent = (l, r) => { const { id, up, ...spec } = r; addServer(l, { ...spec, kind: 'rent', name: `${r.cpuName} ${r.ram} GB` }, up, 'rent:' + id); };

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
    if (F.type === 'own') { l.built = day() + Math.round(CONSTRUCT.days * (PERMIT[c.id] ?? 1)); l.over = Math.round(cost * CONSTRUCT.over * h01(`over${l.id}`)); } // js/core/power.js
    S.locs.push(l); S.at = l.id;
    log(`<span class="good">Opened ${F.name} in ${c.name}.</span>`);
    toast(`Opened <b>${c.name}</b> · ${F.name}`, 'build');
  },
  close() {
    const l = locIn(S.sel);
    if (!l || srvAt(l).length || stockAt(l).length) return;
    S.locs = S.locs.filter(x => x !== l);
    S.cables = S.cables.filter(k => k.a !== l.id && k.b !== l.id);
    S.tsales = S.tsales.filter(s => s.loc !== l.id);
    log(`Closed ${city(l.city).name}.`);
  },
  tr(arg) {
    const [k, d] = arg.split(','), l = locIn(S.sel);
    if (+d > 0 && ((CARRIERS[k].stage ?? 0) > S.stage || !FAC[l.fac].carriers.includes(k))) return;
    if (+d < 0 && l.tr[k] > 0 && !termExit(l, trMo(l, k) / trPaid(l))) return; // early exit on a transit term: js/core/traffic.js
    l.tr[k] = Math.max(0, (l.tr[k] || 0) + +d);
    if (+d > 0) log(`${city(l.city).name}: added ${CARRIERS[k].gbps} Gbps of ${CARRIERS[k].name}.`);
  },
  cable(arg) { // "locationId,kind,tier": order a cable from the open location
    const [id, kind, t] = arg.split(','), a = locIn(S.sel), b = loc(+id);
    if (!a || !b || !CABLE.kinds[kind]) return;
    const q = cableQuote(a, b), p = q.options.find(o => o.kind === kind && o.tier === +t);
    if (!p || S.money < p.up) return;
    S.money -= p.up; pop(-p.up);
    S.cables.push({ a: a.id, b: b.id, km: p.km, kind, tier: p.tier, ready: S.hour + p.days * 24, lit: false });
    log(`Ordered a ${CABLE.kinds[kind].name.toLowerCase()} ${city(a.city).name} - ${city(b.city).name} (${p.km.toLocaleString()} km, ${CABLE.caps[p.tier]} Gbps): ready in ${p.days} days.`);
  },
  cableUp(pair) {
    const [a, b] = pair.split(',').map(Number), k = S.cables.find(x => x.a === a && x.b === b), u = k && cableUpgrade(k);
    if (!u || S.money < u.up) return;
    S.money -= u.up; pop(-u.up);
    k.next = { tier: u.tier, ready: S.hour + u.days * 24 };
    log(`Ordered ${CABLE.caps[u.tier]} Gbps for the cable ${city(loc(a).city).name} - ${city(loc(b).city).name}: ready in ${u.days} days.`);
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
    if (building(l)) return;
    if (+d > 0) { const up = l.amp ? ampCost(l, l.amp, 1, FAC[l.fac].kw) : 0; if (S.money < up) return; S.money -= up; l.racks++; log(`${city(l.city).name}: rented a rack.`); return; }
    const u = rackUse(l);
    if (l.racks > 0 && u.u <= (l.racks - 1) * 42 && u.w <= (l.racks - 1) * rackKw(l) * 1000) l.racks--;
  },
  at(id) { S.at = +id; },
  here() { const l = locIn(S.sel); if (l) { S.at = l.id; tab = 'servers'; } },

  // ---- hardware ----
  resell(id) {
    const l = loc(S.at), o = resellAt(l).find(x => x.id === id);
    if (o) takeResell(l, o); // offers are local to each building
  },
  rent(id) {
    const l = loc(S.at), r = rentedAt(l).find(x => x.id === id);
    if (r && S.stage >= 1 && S.money >= r.up) takeRent(l, r); // only what a provider sells in this building
  },
  bset(arg) {
    const [k, v] = arg.split(':');
    S.build[k] = k === 'ram' ? +v : v;
    S.build.ram = Math.min(S.build.ram, CPUS[S.build.cpu].maxRam);
  },
  build() {
    const l = loc(S.at), b = buildSpec(), u = rackUse(l), c = rackCap(l);
    const up = b.cost * (city(l.city).imp ?? 1), wire = (city(l.city).imp ?? 1) > 1 ? wireFee(`${l.id}:${S.nid}`) : 0; // imported hardware is paid by wire
    if (S.stage < 2 || building(l) || S.money < upCash(up) + wire || u.u + b.u > c.u || u.w + b.w > c.w || ipFree(l) < 1) return; // each server needs an IPv4 (js/core/ips.js)
    const sto = STORAGE[S.build.sto];
    addServer(l, { kind: 'own', name: `${b.cpu.name} ${b.ram} GB`, cpu: S.build.cpu, ram: b.ram, st: b.cpu.st, sto: S.build.sto,
      cpuName: b.cpu.name, cores: b.cpu.cores, ramType: b.cpu.ramType, disks: `${DRIVES}x ${sto.name} ${sto.kind}` }, up, buildKey(b.ram));
    if (wire) { S.money -= wire; pop(-wire); }
  },
  intake(id) { const s = S.servers.find(x => x.id === +id); if (s) s.closed = !s.closed; },
  drop(id) {
    const s = S.servers.find(x => x.id === +id);
    if (s.used > 0) return;
    if (s.kind === 'own') S.money += resale(s);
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
    toast(`Upgraded to <b>${n.name}</b>`, 'stage'); stageTip(S.stage); // js/ui/stagetips.js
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
  decline(id) { const d = findMail(id)?.deal; if (d?.status === 'open') d.status = 'declined'; },
  haggle(id) {
    const m = findMail(id), d = m?.deal;
    if (d?.status !== 'open' || d.haggled) return;
    if (d.tr) return tsHaggle(m);
    if (d.ipl) return ipdHaggle(m);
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
  settingsMenu() { $('#settings').classList.toggle('on'); },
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
  mkt(k) { S.mkt[k] = S.mkt[k] ? false : day(); log(`${MKT[k].name} ${S.mkt[k] ? 'started' : 'stopped'}.`); },
  // DDoS protection is bought per location (the one open in the map drawer)
  ddos(i) {
    const l = locIn(S.sel);
    if (!l || (DDOS[i].stage ?? 0) > S.stage) return;
    l.ddos = +i;
    log(`${city(l.city).name}: DDoS protection set to ${DDOS[i].name}.`);
  },
  backups(i) { S.backups = +i; },
  oversell(d) { S.oversell = clamp(Math.round((ovs() + +d) * 100) / 100, 1, OVERSELL.max); if (S.oversell === 1) delete S.oversell; },
  insure() { if (S.stage >= INSURANCE.stage) S.insured = !S.insured; },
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
      fields: [{ name: 'name', label: 'Company name', value: localStorage.getItem(NAME) || suggestName() },
        { name: 'sandbox', label: 'Game type', value: '0', options: [['0', 'Normal game'], ['1', 'Sandbox: unlimited money, no bankruptcy']] }, ...newFields()],
      onOk({ name, sandbox, ...v }) {
        if (!name) return 'Enter a name.'; stashNew(v); localStorage.setItem(SANDBOX_KEY, sandbox === '1' ? '1' : '0'); // js/core/mode.js, sandbox.js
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
