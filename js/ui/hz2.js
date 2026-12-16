// Business > Services: incidents (ransom, pandemic, bad releases, corrupted worlds) and the game mode, score and leaderboard. Logic: js/core/hz2.js, mode.js.
function ransomBox() {
  const R = S.hz?.ran, l = R && ranTarget();
  if (!R) return '';
  return `<div class="tier cur"><b class="bad">Ransom demand: ${money(R.amt)}</b><br>Attackers will flood <b>${esc(city(l.city).name)}</b> with about ${ranSize().toFixed(1)} Gbps in ${Math.max(0, R.until - day())} day(s) unless you pay.
    Your filtering there absorbs up to ${ddosCap(l).toFixed(1)} Gbps. Paying stops them only ${pct(RANSOM.pay)} of the time; good filtering makes the threat empty.<br>
    ${R.no ? tag('Refused', 'bad') : btn('ranPay', '', `Pay ${money(R.amt)}`, S.money >= R.amt) + ' ' + btn('ranNo', '', 'Refuse and filter it')}</div>`;
}
function incidentCard() {
  const H = S.hz ?? {}, lock = supOn().find(x => x.k === 'lockdown');
  return `<div class="card"><h3>Incidents</h3>Extortion emails, bad game releases and corrupted worlds hit hosts now and then. Filtering beats ransoms, a sysadmin shortens bad releases and backups make restores cheap.
    ${ransomBox()}${lock ? `<p class="good">Lockdown: sign-ups +${Math.round((PAND.demand - 1) * 100)}%, shipping delayed, ${lock.until - day()} day(s) left.</p>` : ''}
    <table class="kv"><tr><td>Ransoms paid</td><td>${money(H.paid ?? 0)}</td></tr><tr><td>Attacks after a ransom demand</td><td>${H.hit ?? 0}</td></tr>
    <tr><td>Bad game releases</td><td>${H.bugs ?? 0}</td></tr><tr><td>Worlds restored from backups</td><td>${H.restored ?? 0}</td></tr><tr><td>Worlds lost (refund and bad review)</td><td>${H.refunded ?? 0}</td></tr></table></div>`;
}
function modeCard() {
  const m = modeOf(), sc = SCENARIOS[S.scn] ?? SCENARIOS.garage;
  const rows = board().map((e, i) => `<tr><td>${i + 1}. <span translate="no">${esc(e.name)}</span><br><span class="muted">${MODES[e.mode]?.name ?? 'Normal'} · ${SCENARIOS[e.scn]?.name ?? 'Garage host'}${e.seed ? ` · seed <span translate="no">${esc(e.seed)}</span>` : ''} · day ${e.day}${e.end === 'bankrupt' ? ' · bankrupt' : ''}</span></td><td>${e.score.toLocaleString('en-US')}</td></tr>`).join('');
  return `<div class="card"><h3>Game mode and score</h3><table class="kv"><tr><td>Difficulty</td><td>${m.name}</td></tr><tr><td>Start</td><td>${sc.name}</td></tr>
    ${S.seed ? `<tr><td>Seed</td><td translate="no">${esc(S.seed)}</td></tr>` : ''}<tr><td>Score now</td><td><b>${score().toLocaleString('en-US')}</b></td></tr></table>
    <p class="muted">${m.text} The score is recorded every year and when you go bankrupt: profit over the last 12 months, customers and uptime. Start a New game to pick another difficulty, scenario or seed.</p>
    <h3>Leaderboard (this browser)</h3>${rows ? `<table class="kv">${rows}</table>` : '<p class="muted">No runs recorded yet. Your first yearly score appears after 12 months.</p>'}</div>`;
}
const hz2Cards = () => incidentCard() + modeCard();
