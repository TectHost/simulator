// Website tab: who builds the site, add-ons, SEO, then a preview of the live site. Data: js/data/web.js, logic: js/core/web.js.
const row = (k, v, cls = '') => `<tr><td>${k}</td><td class="${cls}">${v}</td></tr>`;
const priceRows = o => row('Setup', o.up ? money(o.up) : 'free') + row('Monthly', o.mo ? money(o.mo) : 'free');

function webSummary() {
  const s = S.site, p = webParts(), b = s.builder && BUILDERS[s.builder], dom = S.domain ? 1 : .6;
  return `<div class="card"><h3>Your website</h3>${b ? `<b>${b.name}</b> built ${esc(S.domain)}` : 'No website yet: visitors only find a bare domain.'}
    ${s.build ? `<p class="good">${BUILDERS[s.build.id].name} is building your new site: ${s.build.done - day()} days left.</p>` : ''}
    <table class="kv">${row('Design', p.design.toFixed(2))}${row('Add-ons', '+' + p.feats.toFixed(2))}${row(`Search rank ${pct(s.rank)}`, '+' + p.seo.toFixed(2))}
    ${row('Domain', S.domain ? '×1' : '×0.6', S.domain ? '' : 'bad')}${row('<b>Sign-ups</b>', `<b>×${(webMult() * dom).toFixed(2)}</b>`, 'good')}</table>
    <span class="muted">Website bills: ${money(webMo())}/mo</span></div>`;
}

function builderCard([id, b]) {
  const label = !S.domain ? 'Needs a domain' : S.site.builder ? 'Redesign' : 'Order';
  const state = S.site.builder === id ? tag('Live', 'ok') : S.site.build?.id === id ? tag('Building', 'ok')
    : btn('builder', id, label, !!S.domain && !S.site.build && S.money >= b.up, 'primary');
  return `<div class="card"><h3>${b.name}</h3><span class="muted">${b.kind}</span>
    <table class="kv">${priceRows(b)}${row('Build time', b.days + ' days')}${row('Sign-ups', '×' + b.mult, 'good')}${row('Reputation', '+' + b.rep, 'good')}</table>
    ${procon(b.pro, b.con)}<br>${state}</div>`;
}

function featCard([id, f]) {
  const on = S.site.feat[id], need = f.tier > siteTier();
  return `<div class="card"><h3>${f.name}</h3><span class="muted">${f.by}</span><p>${f.desc}</p>
    <table class="kv">${priceRows(f)}${row('Sign-ups', '+' + f.add, 'good')}${f.rep ? row('Reputation', '+' + f.rep, 'good') : ''}</table><br>
    ${on ? `${tag('Active', 'ok')} ${btn('feature', id, 'Cancel')}` : btn('feature', id, need ? 'Needs a better builder' : 'Add', !need && !!S.site.builder && S.money >= f.up, 'primary')}</div>`;
}

function seoCard([id, v]) {
  const need = v.tier > siteTier();
  return `<div class="card"><h3>${v.name}</h3><span class="muted">${v.by || ''}</span><p>${v.desc}</p>
    <table class="kv">${row('Monthly', v.mo ? money(v.mo) : 'free')}${row('Best rank', pct(v.cap))}</table><br>
    ${S.site.seo === id ? tag('Active', 'ok') : btn('seo', id, need ? 'Needs a better builder' : 'Switch', !need && !!S.site.builder, 'primary')}</div>`;
}

// the live site as visitors see it: the builder sets the look, add-ons add sections
function sitePreview() {
  const t = siteTier(), f = S.site.feat, name = esc(S.name);
  if (!t) return `<div class="site1"><h1>Under construction</h1><p>${name} coming soon.</p></div>`;
  const plans = cheapest(Object.entries(CATS).filter(([k]) => S.plans[k].on), ([k]) => S.plans[k].price).map(([k, c]) =>
    `<div class="plan"><b>${c.name}</b><br>from $${(c.sizes[0] * S.plans[k].price).toFixed(2)}/mo${f.shop ? '<br><span class="obtn">Order now</span>' : ''}</div>`).join('');
  const where = S.locs.map(l => city(l.city).name).join(' · ');
  const hero = t === 1 ? `<h1>${name}</h1><p>Minecraft servers in ${where || 'the cloud'}.${f.shop ? '' : ' Email us to order.'}</p>`
    : `<div class="hero"><h1>${name}</h1><p>${t === 2 ? `Instant Minecraft servers. ${where}` : `Lag-free Minecraft hosting trusted by ${S.customers.length} servers.`}</p>${f.trial ? '<p class="trial">Try it free for 24 hours</p>' : ''}</div>`;
  return `<div class="site${Math.min(t, 3)} tier${t}">${hero}${t > 1 || f.shop ? `<div class="plans">${plans}</div>` : ''}
    ${f.blog ? '<div class="blog"><b>Latest guides</b><br>How to pick a server plan · Lower your lag in 5 steps · Backups explained</div>' : ''}
    ${f.status ? `<div class="status">${S.locs.map(l => `<span class="led"></span>${city(l.city).name} `).join('')}All systems operational</div>` : ''}
    ${f.cdn ? '<div class="foot">Loads in 0.4 s</div>' : ''}${f.chat ? '<span class="chat">Chat with us</span>' : ''}</div>`;
}

VIEWS.site = function () {
  if (S.stage < 1) return `<div class="grid">${locked('Your company website', 1)}</div>`;
  const cost = ([, o]) => o.up + o.mo * 12;
  return `${!S.domain ? '<p class="card tip">Register a domain in Business first: builders need it.</p>' : ''}<h2>Your site</h2>
    <div class="grid">${webSummary()}<div class="card"><h3>Search rank</h3>${bar(S.site.rank, false)}Best with your current SEO and blog: ${pct(seoCap())}<br>
      <span class="muted">SEO takes months to work and fades if you stop.</span></div></div>
    <h2>Preview</h2><div class="browser"><div class="url">https://${esc(S.domain || 'your-domain.com')}</div>${sitePreview()}</div>
    <h2>Who builds it</h2><div class="grid">${cheapest(Object.entries(BUILDERS), cost).map(builderCard).join('')}</div>
    <h2>Add-ons</h2><div class="grid">${cheapest(Object.entries(FEATURES), cost).map(featCard).join('')}</div>
    <h2>Search engine optimisation</h2><div class="grid">${cheapest(Object.entries(SEO), ([, v]) => v.mo).map(seoCard).join('')}</div>`;
};
