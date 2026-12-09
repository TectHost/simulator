// Website tab: who builds the site, add-ons, SEO, a button that opens the live site (website/index.html). Data: js/data/web.js, logic: js/core/web.js.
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

VIEWS.site = function () {
  if (S.stage < 1) return `<div class="grid">${locked('Your company website', 1)}</div>`;
  const cost = ([, o]) => o.up + o.mo * 12, feats = myFeats().length;
  return `${!S.domain ? '<p class="card tip">Register a domain in Business first: builders need it.</p>' : ''}
    ${foldSec('webSite', 'Your site', `×${(webMult() * (S.domain ? 1 : .6)).toFixed(2)} sign-ups`, `<div class="grid">${webSummary()}<div class="card"><h3>Search rank</h3>${bar(S.site.rank, false)}Best with your current SEO and blog: ${pct(seoCap())}<br>
      <span class="muted">SEO takes months to work and fades if you stop.</span></div><div class="card"><h3>Preview</h3><p class="muted">Opens your site in a new page, as visitors see it.</p>${btn('openSite', '', 'Preview website', !!S.site.builder, 'primary')}</div></div>`)}
    ${foldSec('webBuild', 'Who builds it', S.site.builder ? BUILDERS[S.site.builder].name : 'none yet', `<div class="grid">${cheapest(Object.entries(BUILDERS), cost).map(builderCard).join('')}</div>`)}
    ${foldSec('webFeat', 'Add-ons', `${feats} active`, `<div class="grid">${cheapest(Object.entries(FEATURES), cost).map(featCard).join('')}</div>`)}
    ${foldSec('webSeo', 'Search engine optimisation', SEO[S.site.seo].name, `<div class="grid">${cheapest(Object.entries(SEO), ([, v]) => v.mo).map(seoCard).join('')}</div>`)}`;
};
Object.assign(A, { openSite() { window.open(location.protocol === 'file:' ? 'website/index.html' : 'website/', '_blank'); } });
