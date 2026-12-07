// First-time tutorial: a small box in the bottom-left corner, one step at a time. Steps with done() move on by
// themselves when the player does the thing; the others have a Next button. Skippable at any time.
// Progress is per browser ("mchost-tut": step number or "done"); only a browser that has never named a company starts it.
const TUT_KEY = 'mchost-tut';
const TUT = [
  { title: 'Welcome to BlockHost', text: 'You run a Minecraft hosting company: rent server space, sell RAM to players as plans, and grow into your own datacenters. This short tour covers the basics.' },
  { title: 'Open your first location', tab: 'map', done: () => S.locs.length > 0,
    text: 'Click a city on the Map, then pick a datacenter in the drawer on the right and press <b>Open</b>. Green <b>$</b> cities are cheap: Dallas or Ashburn are easy starts.' },
  { title: 'Get server space', tab: 'servers', done: () => S.servers.length > 0,
    text: 'In <b>Servers</b>, buy a reseller slice. The chips under each node (Budget, Standard...) show which plans it can host. Start small: 8-16 GB.' },
  { title: 'Set your prices', tab: 'plans',
    text: 'Players sign up on their own for the plans you sell. <b>Plans</b> sets your price per GB: close to the market price is safe, cheaper brings more players.' },
  { title: 'Keep an eye on things', text: 'Money settles every 30 days (<b>Payday</b> in the header). Clients send contract offers to your <b>Inbox</b>, and <b>News</b> moves prices. Buy more space before servers fill up. Space pauses, 1/2/3 sets the speed.' },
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
