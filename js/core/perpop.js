// Settings each location (PoP) has of its own: backup tier (l.bk), cold backup storage (l.cold) and RAM oversell (l.os).
// A location without its own value uses the company default (S.backups, S.cold, S.oversell), which is also what older saves hold.
const bkOf = l => l?.bk ?? S.backups;
const coldOf = l => l?.cold ?? !!S.cold;
const ovs = l => l?.os ?? S.oversell ?? 1;
const bkTier = l => coldOf(l) ? COLD.cost : 1;
const coldRep = l => coldOf(l) ? COLD.rep : 0;
const anyBk = () => S.locs.length ? S.locs.some(l => bkOf(l) > 0) : S.backups > 0;
// a BACKUPS field for events that hit the whole company: the average over the locations, weighted by the RAM customers use there
const bkAvg = k => { const used = usedAll(); return used ? sum(S.servers, s => s.used * BACKUPS[bkOf(loc(s.loc))][k]) / used : BACKUPS[S.backups][k]; };

// arg: "value" sets every location and the default for new ones, "value:locId" sets one location
function perPop(arg, key, def, next) {
  const [v, id] = String(arg).split(':');
  if (id) { const l = loc(+id); if (l) l[key] = next(v, l); return; }
  S[def] = next(v);
  for (const l of S.locs) delete l[key];
}
Object.assign(A, {
  backups(arg) { perPop(arg, 'bk', 'backups', v => +v); },
  cold(id) { perPop(id ? ':' + id : '', 'cold', 'cold', (v, l) => !coldOf(l)); },
  oversell(arg) {
    perPop(arg, 'os', 'oversell', (d, l) => clamp(Math.round((ovs(l) + +d) * 100) / 100, 1, OVERSELL.max));
    if (S.oversell === 1) delete S.oversell;
  },
});
