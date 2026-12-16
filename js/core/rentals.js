// Dedicated server rental (Colocation+): lease a whole idle server to one renter for a fixed fee. The server leaves the game-plan pool (see intake() in state.js)
// until you take it back. Also the SLA stance: the highest uptime promise you accept on business contracts (S.slaMax, -1 = none; offers in js/core/mail.js).
const dedOk = s => S.stage >= DED.stage && s.kind !== 'resell' && !s.used && !s.ded && online(s);
const dedPrice = s => Math.round(DED.base + s.ram * DED.perGb + STORAGE[s.sto].tier * DED.tier + (s.st >= 90 ? DED.fast : 0));
const dedRev = () => sum(S.servers.filter(s => s.ded?.rented && online(s)), s => s.ded.price);
const slaMax = () => S.slaMax ?? SLA.tiers.length - 1;
// the tier an offer carries: picked from the client's name, capped by your stance; undefined when you accept none
const slaTier = client => { if (slaMax() < 0) return undefined; const r = hash01(client + 'tier'); return Math.min(slaMax(), r < .15 ? 2 : r < .4 ? 1 : 0); };
function dedDaily() {
  for (const s of S.servers.filter(s => s.ded)) {
    if (!s.ded.rented) { if (online(s) && Math.random() < DED.fill * (.4 + S.rep / 100)) { s.ded.rented = true; log(`<span class="good">Dedicated rental:</span> ${s.name} leased for ${money(s.ded.price)}/mo.`); } }
    else if (Math.random() < DED.leave) { s.ded.rented = false; log(`<span class="bad">Dedicated rental ended:</span> the renter left ${s.name}. It is back on the market.`); }
  }
}
Object.assign(A, {
  ded(id) { const s = S.servers.find(x => x.id === +id); if (!s) return; if (s.ded) delete s.ded; else if (dedOk(s)) s.ded = { price: dedPrice(s), rented: false }; },
  slaMax(i) { if (S.stage >= 2 && i >= -1 && i < SLA.tiers.length) S.slaMax = +i; },
});
