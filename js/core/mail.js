// Inbox: client deals with requirements, contracts, SLA penalties and monthly statements.
// emails the player can hide from Settings (kept per browser, like the audio settings)
const MAIL_KINDS = { deal: 'New hosting requests', contract: 'Contract renewals and endings', sla: 'SLA breach notices', transit: 'IP transit buyers (requests, sign-ups, renewals)', ips: 'IP leasing tenants (requests, sign-ups, renewals, abuse)', bank: 'Monthly bank statements' };
const MAIL_KEY = 'mchost-mail-off', mailOff = JSON.parse(localStorage.getItem(MAIL_KEY) || '{}');

// kind: a MAIL_KINDS key, or none for mail that always arrives
function mail(from, subject, body, deal, kind) {
  if (mailOff[kind]) return;
  // an offer the account manager can sign right away arrives already handled: read, signed, and without any toast
  const auto = !!deal && S.staff.acct > 0 && deal.status === 'open' && dealCheck(deal).ok;
  S.mail.unshift({ id: S.nid++, day: day(), from, subject, body, deal, read: auto });
  S.mail.length = Math.min(S.mail.length, 60);
  const m = S.mail[0];
  if (auto) signContract(deal, undefined, true); else toast(`New email: <b>${subject}</b>`, 'mail');
  return m;
}
// mail the Clear buttons may delete: read (or unread) mail, never an offer still waiting for a reply
const canClear = (m, unread = false) => m.read !== unread && m.deal?.status !== 'open';
const findMail = id => S.mail.find(m => m.id === +id);
const slaPct = i => `${+(SLA.tiers[i].up * 100).toFixed(2)}%`;
const roundTo = (x, n) => Math.max(n, Math.round(x / n) * n);

// a business client asks for capacity on a contract
function maybeDeal() {
  if (!S.locs.length || Math.random() > .1 + S.rep / 1000) return;
  const k = pick(clientKinds()), cat = pick(k.cats), person = pick(PEOPLE);
  const client = `${pick(N1)}${pick(N2)} ${pick(k.suffix)}`;
  const reg = pickWeighted(Object.entries(REGIONS).map(([r, [, w]]) => [r, w]));
  const cities = CITIES.filter(c => c.reg === reg);
  const deal = {
    client, cat, reg, status: 'open', haggled: false,
    ram: roundTo((k.ram[0] + Math.random() * (k.ram[1] - k.ram[0])) * (1 + S.stage * .75), 8),
    city: Math.random() < .3 ? pick(cities).id : null,
    ddos: Math.random() < .35 ? (S.stage >= 2 && Math.random() < .3 ? 2 : 1) : 0,
    price: +(marketPrice(cat) * (.95 + Math.random() * .35)).toFixed(2),
    months: pick(DEAL_MONTHS), deadline: day() + DEAL_DAYS,
  };
  if (k.res) { deal.price = +(deal.price * RES.price).toFixed(2); deal.res = 1; } // wholesale
  if (k.cert) deal.price = +(deal.price * AUDIT.premium).toFixed(2); // audited clients pay more (js/core/legal.js)
  if (hash01(client + day()) < SLA.chance && slaMax() >= 0) { deal.sla = slaTier(client); // js/core/rentals.js
    deal.price = +(deal.price * (1 + SLA.tiers[deal.sla].premium)).toFixed(2); }
  if (ipOn() && Math.random() < DEAL_IPS.chance) { deal.ips = pick(DEAL_IPS.sizes); deal.ipp = +(addonMarket() * DEAL_IPS.price).toFixed(2); }
  deal.gbps = Math.random() < .5 ? roundTo(deal.ram * GBPS_PER_GB * (3 + Math.random() * 5), .1) : 0;
  const where = deal.city ? `in ${city(deal.city).name}` : `somewhere in ${REGIONS[reg][0]}`;
  const needs = [`${deal.ram} GB of ${CATS[cat].name} servers (${CATS[cat].need})`, `hosted ${where}`];
  if (deal.gbps) needs.push(`${deal.gbps} Gbps of dedicated bandwidth on top of normal traffic`);
  if (deal.ips) needs.push(`${deal.ips} dedicated IPv4 addresses, at $${deal.ipp.toFixed(2)} each per month`);
  if (deal.sla != null) needs.push(`at least ${slaPct(deal.sla)} uptime at that location over the last year, with a ${pct(SLA.tiers[deal.sla].credit)} credit for every outage (the price includes a ${pct(SLA.tiers[deal.sla].premium)} premium)`);
  if (deal.ddos) needs.push(`at least ${DDOS[deal.ddos].name} DDoS protection at that location`);
  mail(`${person} · ${client}`, `Hosting request: ${deal.ram} GB ${CATS[cat].name} ${where}`,
    `Hi ${esc(S.name)} team,\n\nWe're ${client}, ${k.about}. We're looking for a new host and would like:\n` +
    needs.map(n => `- ${n}`).join('\n') +
    `\n\nWe can pay $${deal.price.toFixed(2)}/GB per month (${money(deal.ram * deal.price)}/mo) on a ${deal.months}-month contract.` +
    ` Please answer by day ${deal.deadline}.\n\nThanks,\n${person}`, deal, 'deal');
}

// what one location offers for the deal: rows of [text, met], a score and its free RAM
function dealRows(d, l) {
  const c = city(l.city), free = sum(srvAt(l).filter(s => intake(s) && fits(s, d.cat)), freeRam);
  const bw = d.gbps + d.ram * GBPS_PER_GB, spare = bwCap(l) - bwUsed(l) + cableSpare(l); // cables count, as in the network warning
  const rows = [
    [d.city ? `Location: ${city(d.city).name}` : `Location in ${REGIONS[d.reg][0]}`, d.city ? l.city === d.city : c.reg === d.reg],
    // only servers of this exact grade count, so say how much that is
    [`${d.ram} GB free on ${CATS[d.cat].name} servers (${CATS[d.cat].need}): you have ${free} GB`, free >= d.ram],
    [`${bw.toFixed(2)} Gbps of spare bandwidth: you have ${spare.toFixed(2)}`, spare >= bw],
  ];
  if (d.ips) rows.push([`${d.ips} free IPv4 addresses: you have ${Math.max(0, ipFree(l))}`, ipFree(l) >= d.ips]);
  if (d.ddos) rows.push([`${DDOS[d.ddos].name} or better`, l.ddos >= d.ddos]);
  if (d.sla != null) rows.push([`${slaPct(d.sla)} uptime over the last year: you have ${(uptime(l) * 100).toFixed(2)}%`, uptime(l) >= SLA.tiers[d.sla].up]);
  // a location in the right place always beats one elsewhere, then most rows met, then most free RAM of that grade
  return { loc: l, rows, free, ok: rows.every(r => r[1]), score: (rows[0][1] ? 100 : 0) + rows.filter(r => r[1]).length };
}

// the recommended location (or the one the player picked) and what is missing
function dealCheck(d, loc) {
  if (d.tr) return tsDealCheck(d); // IP transit request (js/core/transit.js)
  if (d.ipl) return ipdDealCheck(d); // IPv4 lease request (js/core/ipdesk.js)
  let best = null;
  for (const l of loc ? [loc] : S.locs) {
    const r = dealRows(d, l);
    if (!best || r.score > best.score || r.score === best.score && r.free > best.free) best = r;
  }
  return best || { ok: false, rows: [['Open a location first', false]] };
}

// quiet: signed by the account manager, no toast (it still goes in the Log)
function signContract(d, loc, quiet) {
  if (d.tr) return tsSign(d, quiet);
  if (d.ipl) return ipdSign(d, quiet);
  const l = dealCheck(d, loc).loc, cid = S.nid++;
  let left = d.ram;
  for (const s of srvAt(l).filter(s => intake(s) && fits(s, d.cat)).sort((a, b) => freeRam(b) - freeRam(a))) {
    const take = Math.min(left, freeRam(s));
    if (take <= 0) continue;
    s.used += take; left -= take; // contract RAM is split over servers as several customer rows
    S.customers.push({ id: S.nid++, name: d.client, cat: d.cat, ram: take, reg: d.reg, price: d.price, sid: s.id, loc: l.id, since: day(), contract: cid });
    if (!left) break;
  }
  S.contracts.push({ id: cid, client: d.client, cat: d.cat, ram: d.ram, price: d.price, gbps: d.gbps, loc: l.id, months: d.months, until: day() + d.months * 30, ips: d.ips || 0, ipp: d.ipp || 0, sla: d.sla, res: d.res, net: hash01('net' + cid) < .7 ? 1 : 2 });
  d.status = 'won';
  log(`<span class="good">Contract signed:</span> ${d.client}, ${d.ram} GB for ${d.months} months.`);
  if (!quiet) toast(`Contract signed with <b>${d.client}</b> · ${money(d.ram * d.price)}/mo`, 'coin');
}

// paid once to end a contract early: EXIT_FEE of the months left (whole days count)
const exitFee = k => Math.max(0, k.until - day()) / 30 * k.ram * k.price * EXIT_FEE;

function endContract(k) {
  for (const c of S.customers.filter(c => c.contract === k.id)) removeCustomer(c);
  S.customers = S.customers.filter(c => c.contract !== k.id);
  S.contracts = S.contracts.filter(x => x !== k);
}

function dailyMail() {
  for (const m of S.mail) if (m.deal?.status === 'open' && day() > m.deal.deadline) m.deal.status = 'expired';
  for (const k of [...S.contracts]) {
    if (k.res && h01(`rx${k.id}:${day()}`) < RES.exit) { endContract(k); mail(k.client, 'Reseller left', 'We are consolidating with another provider and moving our customers away. No hard feelings.', null, 'contract'); continue; }
    if (day() < k.until) continue;
    if (Math.random() < clamp(S.rep / 100 + .1, .2, .9)) {
      k.until += k.months * 30;
      mail(k.client, 'Contract renewed', `We're happy with the service and renewed for another ${k.months} months. Thanks!`, null, 'contract');
    } else {
      endContract(k);
      mail(k.client, 'Contract ended', `Our contract has ended and we decided to move on. Thanks for hosting us.`, null, 'contract');
    }
  }
  maybeDeal();
  autoSign();
}

// the account manager signs every open offer that meets all its requirements; the rest stays for the player.
// What he answers counts as read, so it adds nothing to the Inbox badge
function autoSign() {
  if (!S.staff.acct) return;
  for (const m of S.mail) if (m.deal?.status === 'open' && dealCheck(m.deal).ok) { signContract(m.deal, undefined, true); m.read = true; }
}

// an incident at a location breaks the SLA of contracts hosted there: 10% monthly credit
function slaBreach(l) {
  tsBreach(l, 'outage');
  for (const k of S.contracts.filter(k => k.loc === l.id)) {
    const credit = k.ram * k.price * (k.sla != null ? SLA.tiers[k.sla].credit : SLA.plain);
    S.ledger.cost += credit;
    mail(k.client, 'SLA breach: service credit applied', `Our servers in ${city(l.city).name} had problems today. Per our SLA we've applied a ${money(credit)} credit to this month's bill. Please make sure it doesn't happen again.`, null, 'sla');
  }
}
