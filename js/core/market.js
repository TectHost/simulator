// Living market: plan prices and demand, hardware, transit and power prices move with announced events.
function freshMarket() {
  return { cat: Object.fromEntries(Object.keys(CATS).map(k => [k, { p: 1, d: 1 }])), hw: 1, tr: 1, ip: 1,
    power: Object.fromEntries(Object.keys(REGIONS).map(r => [r, 1])) };
}
const marketPrice = k => CATS[k].ref * S.market.cat[k].p;

function fadeMarket() {
  const f = x => x + (1 - x) * MARKET_FADE, m = S.market;
  for (const c of Object.values(m.cat)) c.d = f(c.d);
  m.hw = f(m.hw); m.tr = f(m.tr); m.ip = f(m.ip ?? 1);
  for (const r in m.power) m.power[r] = f(m.power[r]);
}

// monthly: plan prices wobble a little on their own (they do not fade back)
function driftMarket() {
  for (const c of Object.values(S.market.cat)) c.p = clamp(c.p * (1 + (Math.random() - .5) * MARKET_DRIFT), .6, 1.6);
}

function effects(e) {
  const pc = v => `${v > 1 ? '+' : ''}${Math.round((v - 1) * 100)}%`, out = [];
  for (const [k, v] of Object.entries(e.price || {})) out.push(`${CATS[k].name} price ${pc(v)}`);
  for (const [k, v] of Object.entries(e.demand || {})) out.push(`${CATS[k].name} demand ${pc(v)}`);
  if (e.hw) out.push(`Hardware prices ${pc(e.hw)}`);
  if (e.tr) out.push(`Transit prices ${pc(e.tr)}`);
  if (e.ip) out.push(`IPv4 prices ${pc(e.ip)}`);
  for (const [r, v] of Object.entries(e.power || {})) out.push(`${REGIONS[r][0]} power ${pc(v)}`);
  return out;
}

function announce() {
  if (day() < S.nextNews) return;
  const e = pick(EVENTS), m = S.market;
  for (const [k, v] of Object.entries(e.price || {})) m.cat[k].p *= v;
  for (const [k, v] of Object.entries(e.demand || {})) m.cat[k].d *= v;
  if (e.hw) m.hw *= e.hw;
  if (e.tr) m.tr *= e.tr;
  if (e.ip) m.ip = (m.ip ?? 1) * e.ip;
  for (const [r, v] of Object.entries(e.power || {})) m.power[r] *= v;
  S.news.unshift({ id: S.nid++, day: day(), title: e.title, text: e.text, fx: effects(e), read: false });
  S.news.length = Math.min(S.news.length, 40);
  S.nextNews = day() + NEWS_GAP[0] + Math.floor(Math.random() * (NEWS_GAP[1] - NEWS_GAP[0]));
  log(`<b>News:</b> ${e.title}`);
  toast(`News: <b>${e.title}</b>`, 'news');
}
