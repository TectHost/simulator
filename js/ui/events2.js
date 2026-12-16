// Business > Services: offers with a choice, regulation and supply-chain events, hardware lead times. Logic: js/core/events2.js.
function offerCard() {
  const c = S.ev2?.cur, o = c && OFFERS[c.kind];
  return `<div class="card"><h3>Offers</h3>${c ? `<b>${o.name}</b> from <b translate="no">${esc(c.from)}</b>: ${money(c.v)}<br>${o.text(esc(c.from))}<br><span class="muted">Answer within ${c.until - day()} day(s), or it counts as declined.</span><br><br>
      ${btn('ofYes', '', o.yes, true, 'primary')} ${btn('ofNo', '', o.no)}` : '<p class="muted">Nothing on the table. Offers arrive every couple of months once you are known.</p>'}</div>`;
}
function ruleCard() {
  const regs = regsOn().map(r => `<tr><td>${REGS[r.k].name}<br><span class="muted">${REGIONS[r.reg][0]}</span></td><td>${r.until - day()} day(s) left</td></tr>`).join('');
  const sup = supOn().map(x => `<tr><td>${SUPPLY[x.k].name}</td><td>${x.until - day()} day(s) left</td></tr>`).join('');
  return `<div class="card"><h3>Regulation and supply chain</h3>Laws and shortages hit one region or the whole market for months.
    ${regs || sup ? `<table class="kv">${regs}${sup}</table>` : '<p class="muted">Nothing active now.</p>'}</div>`;
}
function leadCard() {
  const far = sum(supOn(), x => SUPPLY[x.k].lead[1]), near = sum(supOn(), x => SUPPLY[x.k].lead[0]);
  const ship = S.servers.filter(s => s.ship).map(s => `<tr><td>${esc(s.name)}<br><span class="muted">${esc(city(loc(s.loc).city).name)}</span></td><td>arrives in ${s.ship - day()} day(s)</td></tr>`).join('');
  return `<div class="card"><h3>Hardware lead times</h3>Servers you build or buy on BidBay ship before they come online: ${LEAD.local[0] + near} to ${LEAD.local[1] + near} days from a local supplier, ${LEAD.cross[0] + far} to ${LEAD.cross[1] + far} days when the hardware is imported or the seller is abroad.
    Your first server is instant, and so is anything you already hold in Inventory, so keep a few spares for growth.${ship ? `<table class="kv">${ship}</table>` : ''}</div>`;
}
const eventCards = () => S.stage < 1 ? '' : offerCard() + ruleCard() + leadCard();
