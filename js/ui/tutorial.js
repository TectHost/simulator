// First-time tutorial: a small box in the bottom-left corner, one step at a time. Steps with done() move on by
// themselves when the player does the thing; the others have a Next button. Skippable at any time.
// Progress is per browser ("mchost-tut": step number or "done"); only a browser that has never named a company starts it.
const TUT_KEY = 'mchost-tut';
const TUT = [
  { title: 'Welcome to BlockHost', text: 'You run a Minecraft hosting company: rent server space, sell RAM to players as plans, and grow into your own datacenters. This short tour covers the basics. You can skip it at any time.' },
  { title: 'Open your first location', tab: 'map', done: () => S.locs.length > 0,
    text: 'Click a city on the Map, then pick a datacenter in the drawer on the right and press Open. Cities marked $ are cheap: Dallas or Ashburn are easy starts. $$$ cities like London cost more up front.' },
  { title: 'Get server space', tab: 'servers', done: () => S.servers.length > 0,
    text: 'In Servers, buy a reseller slice. The chips under each node (Budget, Standard...) show which plans it can host. Start small: 8-16 GB.' },
  { title: 'Set your prices', tab: 'plans',
    text: 'Plans sets your price per GB for each plan you sell. Close to the market price is safe, cheaper brings more players, much dearer loses them. Turn off the plans your servers cannot host.' },
  { title: 'Wait for your first customer', done: () => S.customers.length > 0,
    text: 'Players sign up on their own and each one uses RAM on your servers. Space pauses the game and 1-5 sets the speed. The Customers tab lists who is hosted where.' },
  { title: 'Watch your network', tab: 'map',
    text: 'Every GB of customers uses bandwidth. Open your city on the Map and use the Transit tab to add IP transit before the network bar turns red, or players lag and leave. A second carrier also protects you from outages. Carrier hotels and your own facilities sell IX peering ports: 10 Gbps for about $800/mo, ten times the 1 Gbps most carriers sell for $350-700, so they are by far the best deal per Gbps.' },
  { title: 'Payday and cash', tab: 'finance',
    text: 'Money settles every 30 days (Payday in the header). Finance shows where it goes and offers a bank loan. If your cash falls below -$2,500 you go bankrupt, so keep a cushion.' },
  { title: 'Inbox and News', tab: 'inbox',
    text: 'Clients email contract offers to your Inbox: check their RAM, bandwidth and location needs before you accept, and haggle once. News announces price swings, shortages and events that move your costs.' },
  { title: 'Grow your company', tab: 'dash',
    text: 'Fill your servers before you buy more. The Dashboard shows the next stage: Rented Dedicated (your own website), Colocation (build servers), Datacenter Operator (own facilities, private cables) and Tier 2 Carrier (sell IP transit). Support staff and a good reputation keep players.' },
];
let tut = localStorage.getItem(TUT_KEY); // null: never started (returning player), 'done', or a step number

function renderTut() {
  if (tut === null || tut === 'done') return void ($('#tut').innerHTML = '');
  while (TUT[+tut]?.done?.()) tut = String(+tut + 1); // the player already did it
  if (+tut >= TUT.length) return A.tutSkip(), renderTut();
  localStorage.setItem(TUT_KEY, tut);
  const i = +tut, t = TUT[i];
  $('#tut').innerHTML = `<div class="tut card" role="status"><small class="muted">Tutorial ${i + 1}/${TUT.length}</small><h3>${t.title}</h3><p>${t.text}</p>
    <div class="dlg-btns">${btn('tutSkip', '', 'Skip tutorial')}${t.tab && tab !== t.tab ? btn('go', t.tab, `Go to ${t.tab[0].toUpperCase() + t.tab.slice(1)}`, true, 'primary') : ''}
    ${t.done ? '' : btn('tutNext', '', i === TUT.length - 1 ? 'Finish' : 'Next', true, 'primary')}</div></div>`;
}

Object.assign(A, {
  tutNext() { tut = String(+tut + 1); },
  tutSkip() { tut = 'done'; localStorage.setItem(TUT_KEY, tut); },
});
