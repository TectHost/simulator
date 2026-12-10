// Unlocks advancements (js/data/advancements.js) once a day. S.adv: { id: day unlocked }. S.stats: counters some of them read.
const bump = k => { S.stats[k] = (S.stats[k] || 0) + 1; };
function checkAdv() {
  S.stats.broke ||= S.money < 0;
  S.stats.maxDebt = Math.max(S.stats.maxDebt || 0, S.debt);
  const got = ADVANCEMENTS.filter(a => !S.adv[a.id] && a.test());
  for (const a of got) { S.adv[a.id] = day(); log(`<span class="good">Advancement:</span> ${a.name}`); }
  // an old save can unlock many at once: one toast, not a flood
  if (got.length === 1) toast(`Advancement: <b>${got[0].name}</b>`, 'stage');
  else if (got.length) toast(`<b>${got.length}</b> advancements unlocked`, 'stage');
}
