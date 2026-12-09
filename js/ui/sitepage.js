// The live company site as visitors see it. Shared by the Website tab data and website/index.html (reads the save, no game UI needed).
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
