// Everything a button can do. Buttons carry data-act (method name) and data-arg.
function buildSpec() {
  const b = S.build, cpu = CPUS[b.cpu];
  const ram = Math.min(b.ram, cpu.maxRam);
  const cost = (CHASSIS[cpu.ch].cost + cpu.cost + ram * (cpu.ecc ? ECC_PRICE : RAM_PRICE) + STORAGE[b.sto].cost * DRIVES) * S.market.hw;
  return { cpu, ram, cost, w: cpu.w + ram * .375 + 40, u: CHASSIS[cpu.ch].u };
}

function addServer(l, s, up) {
  S.money -= up; pop(-up);
  S.servers.push({ id: S.nid, loc: l.id, used: 0, up, ...s, name: `${s.name} #${S.nid++}` });
  log(`Added ${s.name} in ${city(l.city).name}.`);
}

const A = {
  speed(n) { if (!S.over) speed = +n; },
  go(t) { tab = t; },
  sel(id) { S.sel = id; },

  // ---- locations ----
  open(f) {
    const c = city(S.sel), F = FAC[f], cost = F.open * c.rent;
    if (!F || F.city !== c.id || locIn(S.sel) || S.money < cost || (F.stage ?? 0) > S.stage) return;
    S.money -= cost; pop(-cost);
    const l = { id: S.nid++, city: c.id, fac: f, tr: {}, racks: 0 };
    S.locs.push(l); S.at = l.id;
    log(`<span class="good">Opened ${F.name} in ${c.name}.</span>`);
    toast(`Opened <b>${c.name}</b> · ${F.name}`);
  },
  close() {
    const l = locIn(S.sel);
    if (!l || srvAt(l).length) return;
    S.locs = S.locs.filter(x => x !== l);
    log(`Closed ${city(l.city).name}.`);
  },
  tr(arg) {
    const [k, d] = arg.split(','), l = locIn(S.sel);
    l.tr[k] = Math.max(0, (l.tr[k] || 0) + +d);
    if (+d > 0) log(`${city(l.city).name}: added ${CARRIERS[k].gbps} Gbps of ${CARRIERS[k].name}.`);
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
    const l = loc(S.at), o = RESELL.find(x => x.id === id);
    if (!o || o.city !== l.city) return; // offers are local to each city
    const { id: _, city: __, ...r } = o;
    addServer(l, { ...r, kind: 'resell' }, 0);
  },
  rent(id) {
    const r = RENTED.find(x => x.id === id), l = loc(S.at);
    if (S.stage < 1 || S.money < r.up) return;
    const { id: _, up, ...spec } = r;
    addServer(l, { ...spec, kind: 'rent', name: `${r.cpuName} ${r.ram} GB`, mo: r.mo * localMult(city(l.city)) }, up);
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
      cpuName: b.cpu.name, cores: b.cpu.cores, ramType: b.cpu.ramType, disks: `${DRIVES}x ${sto.name} ${sto.kind}` }, up);
  },
  drop(id) {
    const s = S.servers.find(x => x.id === +id);
    if (s.used > 0) return;
    if (s.kind === 'own') S.money += s.up * .4;
    S.servers = S.servers.filter(x => x !== s);
    log(`Removed ${s.name}.`);
  },

  // ---- business ----
  stage() {
    const n = STAGES[S.stage + 1];
    if (!n || S.money < n.cost || S.customers.length < n.req) return;
    S.money -= n.cost; pop(-n.cost); S.stage++;
    log(`<span class="good">Upgraded to ${n.name}!</span>`);
    toast(`Upgraded to <b>${n.name}</b>`);
  },
  plan(k) { S.plans[k].on = !S.plans[k].on; },
  match(k) { S.plans[k].price = +marketPrice(k).toFixed(2); },

  // ---- inbox & news ----
  read(id) { const m = findMail(id); if (m) { m.read = true; S.openMail = m.id; } },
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
  price(arg) { const [k, d] = arg.split(','); S.plans[k].price = clamp(+(S.plans[k].price + +d).toFixed(2), .5, 15); },
  domain() {
    const raw = prompt('Domain name (letters, numbers, dashes), e.g. blockhost:');
    if (!raw) return;
    const base = raw.toLowerCase().replace(/\.[a-z]+$/, '');
    if (!/^[a-z0-9-]{2,30}$/.test(base)) return alert('Invalid domain name.');
    const tld = prompt(`TLD? ${Object.entries(TLD).map(([t, p]) => `${t} ($${p}/yr)`).join(', ')}`, '.com');
    if (!(tld in TLD)) return alert('Unknown TLD.');
    if (S.money < TLD[tld]) return alert('Not enough money.');
    S.money -= TLD[tld]; S.domain = base + tld;
    log(`Registered ${S.domain}.`);
  },
  web() {
    const n = WEB[S.web + 1];
    if (!n || !S.domain || S.money < n.cost) return;
    S.money -= n.cost; S.web++;
    log(`Launched website: ${n.name}.`);
  },
  mkt(k) { S.mkt[k] = !S.mkt[k]; log(`${MKT[k].name} ${S.mkt[k] ? 'started' : 'stopped'}.`); },
  hire(k) { if (S.staff[k] < STAFF[k].max) { S.staff[k]++; log(`Hired: ${STAFF[k].name}.`); } },
  fire(k) { if (S.staff[k] > 0) S.staff[k]--; },
  ddos(i) { if ((DDOS[i].stage ?? 0) <= S.stage) S.ddos = +i; },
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
  rename() { const n = prompt('Company name:', S.name); if (n) S.name = n.slice(0, 40); },
  reset() { if (confirm('Start over? Your save will be deleted.')) { wiping = true; localStorage.removeItem(SAVE); location.reload(); } },
};
