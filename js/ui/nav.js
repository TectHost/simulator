// Navigation: six sections in the top row, their pages in a second row. `tab` (js/core/state.js) is still the page shown (a VIEWS key).
// Pages that belong to a later stage stay hidden until they unlock; then they get a "New" mark until visited (S.seen: page -> 0 announced, 1 visited).
// Advancements live behind the trophy button in the header.
const SECTIONS = [
  { id: 'map', name: 'Map', tabs: ['map'] },
  { id: 'overview', name: 'Overview', tabs: ['dash', 'news', 'log'] },
  { id: 'inbox', name: 'Inbox', tabs: ['inbox'] },
  { id: 'infra', name: 'Infrastructure', tabs: ['servers', 'inventory', 'backups', 'ops', 'network', 'ips', 'ipmkt'] },
  { id: 'sales', name: 'Sales', tabs: ['plans', 'market', 'marketing', 'products', 'terms', 'customers', 'transit'] },
  { id: 'company', name: 'Company', tabs: ['staff', 'teamlog', 'business', 'legal', 'site', 'finance'] },
];
// page name and the stage it appears at
const PAGES = { map: ['Map'], dash: ['Dashboard'], news: ['News'], log: ['Log'], inbox: ['Inbox'], servers: ['Servers'], inventory: ['Inventory', 2], ips: ['IP addresses', 2], ipmkt: ['IP market', 2],
  backups: ['Backups'], ops: ['Operations'], network: ['Network', 1], plans: ['Plans'], market: ['Market'], marketing: ['Marketing'], products: ['Products'], terms: ['Billing'], customers: ['Customers'], transit: ['Transit', 4], staff: ['Staff'], business: ['Business'], site: ['Website', 1], finance: ['Finance'], legal: ['Risk and legal', 1], teamlog: ['Team log', 1], adv: ['Advancements'] };
// view setting, kept per browser so a reload keeps it too: the page each section opened last
const PAGES_KEY = 'mchost-pages', lastPage = (() => { try { return JSON.parse(localStorage.getItem(PAGES_KEY)) || {}; } catch { return {}; } })();
const pageOn = t => S.stage >= (PAGES[t][1] ?? 0) || t === 'inventory' && S.stock?.length > 0;
const secOf = t => SECTIONS.find(s => s.tabs.includes(t));
const isNew = t => PAGES[t][1] !== undefined && pageOn(t) && S.seen?.[t] !== 1;

function renderNav() {
  const cur = secOf(tab);
  if (cur && lastPage[cur.id] !== tab) { lastPage[cur.id] = tab; localStorage.setItem(PAGES_KEY, JSON.stringify(lastPage)); }
  if (S.seen) S.seen[tab] = 1;
  const newTag = '<i class="badge new">New</i>';
  $('#nav').innerHTML = SECTIONS.map(s => {
    const to = pageOn(lastPage[s.id] ?? s.tabs[0]) ? lastPage[s.id] ?? s.tabs[0] : s.tabs[0];
    return `<button data-tab="${to}" class="${s === cur ? 'on' : ''}">${s.name} <i id="nb-${s.id}" class="badge"></i>${s.tabs.some(isNew) ? newTag : ''}</button>`;
  }).join('');
  const pages = cur ? cur.tabs.filter(pageOn) : [];
  $('#subnav').innerHTML = pages.length > 1 ? pages.map(t => `<button data-tab="${t}" class="${t === tab ? 'on' : ''}">${PAGES[t][0]} <i id="pb-${t}" class="badge"></i>${isNew(t) ? newTag : ''}</button>`).join('') : '';
  $('#subnav').classList.toggle('on', pages.length > 1);
  $('#advBtn').classList.toggle('on', tab === 'adv');
  navBadges();
}

// counts on pages (unread mail, unread news, servers waiting in inventory), summed up on their section; called hourly by renderStats
function navBadges() {
  const n = { inbox: S.mail.filter(m => !m.read).length, news: S.news.filter(x => !x.read).length, inventory: S.stock?.length || 0 };
  for (const t in n) if (!badgeOn(t)) n[t] = 0; // turned off in Settings > Header (js/ui/header.js)
  for (const s of SECTIONS) { const el = $(`#nb-${s.id}`); if (el) el.textContent = sum(s.tabs.filter(t => t !== tab || s.tabs.length > 1), t => n[t] || 0) || ''; }
  for (const t in n) { const el = $(`#pb-${t}`); if (el) el.textContent = n[t] || ''; }
  $('#advN').textContent = `${Object.keys(S.adv ?? {}).length}/${ADVANCEMENTS.length}`;
  // announce pages that just unlocked, once
  S.seen ??= {};
  for (const t in PAGES) if (isNew(t) && S.seen[t] === undefined) { S.seen[t] = 0; toast(`New page unlocked: ${PAGES[t][0]} in ${secOf(t).name}`, 'good'); }
}
// saves from before the sections: pages already open to them are not new
function seenMigrate() { if (S.seen) return; S.seen = {}; for (const t in PAGES) if (pageOn(t)) S.seen[t] = 1; }
