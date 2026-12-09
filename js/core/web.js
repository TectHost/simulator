// Website logic: build orders, add-ons, SEO rank and the sign-up multiplier. Data: js/data/web.js. UI: js/ui/web.js.
const freshSite = () => ({ builder: null, build: null, feat: {}, seo: 'none', rank: 0 });
const siteTier = () => S.site.builder ? BUILDERS[S.site.builder].tier : 0;
const myFeats = () => Object.keys(FEATURES).filter(k => S.site.feat[k]);
const seoCap = () => Math.min(1, SEO[S.site.seo].cap + sum(myFeats(), k => FEATURES[k].seo || 0));
// sign-ups from the website, before the domain: design + add-ons + search rank (a site you do not have counts as 1)
const webParts = () => ({ design: S.site.builder ? BUILDERS[S.site.builder].mult : 1, feats: sum(myFeats(), k => FEATURES[k].add), seo: S.site.rank * SEO_GAIN });
const webMult = () => sum(Object.values(webParts()), v => v);
const webRep = () => (S.site.builder ? BUILDERS[S.site.builder].rep : 0) + sum(myFeats(), k => FEATURES[k].rep || 0);
const webMo = () => (S.site.builder ? BUILDERS[S.site.builder].mo : 0) + sum(myFeats(), k => FEATURES[k].mo) + SEO[S.site.seo].mo * (S.site.builder ? 1 : 0);

// saves from before the website update had a flat level 0-3: the same three builders at their old prices, already live
function migrateSite() {
  if (S.site) return;
  S.site = freshSite();
  S.site.builder = [null, 'freelance', 'studio', 'agency'][S.web || 0];
  delete S.web;
}

// the one-time dialog helper: charge, or say why not
const pay = (n, what) => S.money >= n ? (S.money -= n, pop(-n), true) : `Not enough money: ${what} costs ${money(n)}.`;

function webDaily() {
  const s = S.site;
  if (s.build && day() >= s.build.done) {
    const b = BUILDERS[s.build.id], dropped = myFeats().filter(k => FEATURES[k].tier > b.tier);
    s.builder = s.build.id; s.build = null;
    dropped.forEach(k => delete s.feat[k]);
    if (SEO[s.seo].tier > b.tier) s.seo = 'none';
    log(`<span class="good">Website live:</span> ${b.name} finished your site.${dropped.length ? ` Add-ons it cannot run were cancelled: ${dropped.map(k => FEATURES[k].name).join(', ')}.` : ''}`);
    toast(`Your new website is live: <b>${b.name}</b>`, 'stage');
    mail(`${b.name} · ${b.kind}`, `Your website is live: ${S.domain}`, `Hi ${esc(S.name)} team,\n\nWe've launched ${S.domain}. Add-ons and SEO are managed from the Website tab.\n\nThanks for choosing ${b.name}.`);
  }
  if (!s.builder) return;
  const v = SEO[s.seo], target = seoCap();
  s.rank = clamp(s.rank + (target - s.rank) * (target > s.rank ? v.speed : Math.max(.003, v.speed / 2)), 0, 1);
  if (v.risk && Math.random() < v.risk / MONTH) {
    s.rank *= SEO_PENALTY;
    log(`<span class="bad">Search penalty:</span> ${v.by} built spammy links. Your search rank fell to ${pct(s.rank)}.`);
    mail(`${v.by} · SEO`, 'Your site was penalised by search engines', `We're sorry, a batch of links we bought was flagged as spam and your rank dropped. It will recover over the next months.\n\nIf you want a safer approach, ask us about a different package.`);
  }
}

Object.assign(A, {
  // order a site from a builder; the previous site stays live until the new one launches
  builder(id) {
    const b = BUILDERS[id];
    if (!b || S.stage < 1 || !S.domain || S.site.build || S.site.builder === id) return;
    const go = () => { const r = pay(b.up, b.name); if (r !== true) return r; S.site.build = { id, done: day() + b.days }; log(`Ordered a website from ${b.name}: ${b.days} days.`); };
    if (!S.site.builder) return void go();
    ask('Replace your website?', `${b.name} builds a new site in ${b.days} days for ${money(b.up)}. Your current site stays up until then; add-ons it can no longer run are cancelled.`, 'Order', go);
  },
  feature(id) {
    const f = FEATURES[id];
    if (!f || !S.site.builder) return;
    if (S.site.feat[id]) { delete S.site.feat[id]; return log(`Cancelled ${f.name}.`); }
    if (f.tier > siteTier() || S.money < f.up) return;
    S.money -= f.up; if (f.up) pop(-f.up);
    S.site.feat[id] = true; log(`Added ${f.name} (${f.by}).`);
  },
  seo(id) {
    const v = SEO[id];
    if (!v || !S.site.builder || v.tier > siteTier()) return;
    S.site.seo = id; log(`SEO: ${v.name}${v.by ? ` (${v.by})` : ''}.`);
  },
});
