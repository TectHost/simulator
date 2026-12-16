// Sales > Market: one price factor per world region (S.reg), e.g. 80% for South America. Cheaper regions draw more of your sign-ups and keep them longer.
Object.assign(A, {
  regPrice(arg) {
    const [r, d] = arg.split(','), v = clamp(Math.round((regMult(r) + +d) * 100) / 100, REGION_PRICE.min, REGION_PRICE.max);
    (S.reg ??= {})[r] = v;
    if (v === 1) delete S.reg[r];
  },
});
const regionCard = () => `<h2>Regional pricing</h2><p class="muted">Charge players from each region a share of your plan prices. A discount draws more sign-ups from that region
  (a region at 80% gets about 1.6 times its normal share) and fewer leave; a premium does the opposite. Existing customers move to it at the next bill. Region shares: where players come from.</p>
  <table class="tight"><tr><th>Region</th><th>Share of players</th><th>Price factor</th><th>Customers</th></tr>${Object.entries(REGIONS).map(([r, [name, w]]) =>
  `<tr><td>${name}</td><td>${pct(w)}</td><td class="nowrap">${btn('regPrice', r + ',-0.05', '-', regMult(r) > REGION_PRICE.min)} <b>${pct(regMult(r))}</b> ${btn('regPrice', r + ',0.05', '+', regMult(r) < REGION_PRICE.max)}</td>
  <td>${S.customers.filter(c => c.reg === r).length}</td></tr>`).join('')}</table>`;
