// TPS (ticks per second, 20 is perfect) and noisy neighbours. TPS drops as a server is oversold past its RAM, and while one customer hogs the CPU.
// A server that is at least NOISY.fill full may get a noisy neighbour (chance from a hash of server and day, no random numbers); its customers
// then leave NOISY.churn times as often until you move the offender to another server or NOISY.days pass.
const noisyAt = sid => { const s = S.servers.find(x => x.id === sid); return s?.noisy && s.noisy.until > day() ? s.noisy : null; };
// Evening peaks: players log on after school and work, so a location whose customers all live in one time zone peaks at PEAK.base times its average load.
// Every other region that supplies at least PEAK.share of its customers flattens that by PEAK.per. A server whose full-RAM load at the peak passes PEAK.lag is stressed.
let peakAt = { key: '', map: {} };
const peakMap = () => {
  const key = day() + ':' + S.customers.length;
  if (peakAt.key !== key) {
    const by = {};
    for (const c of S.customers) { const m = (by[c.loc] ??= {}); m[c.reg] = (m[c.reg] || 0) + 1; }
    peakAt = { key, map: Object.fromEntries(Object.entries(by).map(([l, m]) => { const n = sum(Object.values(m), x => x), k = Object.values(m).filter(x => x / n >= PEAK.share).length; return [l, Math.max(1, PEAK.base - PEAK.per * (Math.max(1, k) - 1))]; })) };
  }
  return peakAt.map;
};
const peakOf = l => peakMap()[l?.id ?? l] ?? PEAK.base;
const stress = s => Math.max(0, s.used / s.ram * peakOf(s.loc) - PEAK.lag);
const tps = s => clamp(20 - 25 * stress(s) - (s.noisy && s.noisy.until > day() ? NOISY.tps : 0), 4, 20);
function noisyDaily() {
  for (const s of S.servers) {
    if (s.noisy && s.noisy.until <= day()) delete s.noisy;
    if (s.noisy || s.used / s.ram < NOISY.fill || h01(`nn${s.id}:${day()}`) >= NOISY.chance) continue;
    const mine = S.customers.filter(c => c.sid === s.id && !c.contract);
    if (!mine.length) continue;
    const c = mine[Math.floor(h01(`nc${s.id}:${day()}`) * mine.length)];
    s.noisy = { cid: c.id, name: c.name, until: day() + NOISY.days };
    log(`<span class="bad">Noisy neighbour:</span> ${c.name} is hogging the CPU on ${s.name}.`);
  }
}
Object.assign(A, {
  // move the offender to the server in the same location with the most free RAM that can take it
  moveNoisy(sid) {
    const s = S.servers.find(x => x.id === +sid), c = S.customers.find(x => x.id === s?.noisy?.cid);
    if (!c) return;
    const to = S.servers.filter(x => x.id !== s.id && x.loc === s.loc && intake(x) && fits(x, c.cat) && freeRam(x) >= c.ram).sort((a, b) => freeRam(b) - freeRam(a))[0];
    if (!to) return log(`<span class="bad">No server with ${c.ram} GB free</span> to move ${c.name} to.`);
    moveCustomer(c, to); delete s.noisy;
    log(`Moved ${c.name} to ${to.name}.`);
  },
});
