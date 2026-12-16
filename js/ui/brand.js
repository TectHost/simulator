// Dashboard: brand and reliability, viral complaint, closing rival, market share.
function brandCard() {
  const viral = viralOn() ? `<br><b class="bad">Viral complaint: sign-ups ${pct(1 - VIRAL.mult)} down for ${S.viral.until - day()} more days.</b> ${btn('pr', '', `PR campaign ${money(prCost())}`, S.money >= prCost())}` : '';
  const r = S.rescue, rescue = rescueOpen() ? `<br><b>${esc(r.name)}</b> is closing: ${r.n} customers need a host (${r.until - day()} days left). ${btn('rescue', '', `Take them · ${money(r.n * RESCUE.per)}`, S.money >= r.n * RESCUE.per)}`
    : r?.left ? `<br><span class="muted">Moving ${r.left} of ${r.n} customers from ${esc(r.name)}.</span>` : '';
  return `<div class="card"><h3>Brand and market</h3>Brand ${brandNow().toFixed(0)} ${bar(brandNow() / 100, false)}<span class="muted">Slow: grows with age, marketing and customers. Reputation (${S.rep.toFixed(0)}) is fast: outages move it.<br>
    Brand moves sign-ups ${chg(brandMult())} and soaks up ${pct(brandCushion())} of an outage's reputation loss.</span><br>
    Market share <b>${pct(marketShare())}</b> of ~${(MARKET.gb / 1e6).toFixed(1)}M GB of paid servers · rank ${marketRank()} of ${Object.keys(MARKET.rivals).length + 1} named hosts${viral}${rescue}</div>`;
}
