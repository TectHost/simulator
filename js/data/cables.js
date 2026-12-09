// Private cables between your locations (Datacenter Operator, one end must be your own facility).
// Prices are per route km (great circle x route: real routes run longer). Rough 2026 street prices:
// a leased 100G wave on a 500 km route is ~$4-5k/mo, a dark fiber IRU ~$450/km up front, a new long-haul conduit $30k/km.
// reach: how well each end serves the other end's region.
// caps: Gbps per tier. optics: one-time cost of lighting a tier at both ends (dark fiber and own conduit only; a wave is lit by the carrier).
// kinds: fix + up x km once; mo x km per month by tier; days + km/per to deploy; upd days for a capacity upgrade; land: no subsea.
// sea: subsea routes (capacity on a consortium system) multiply setup and monthly, and take longer.
const CABLE = {
  reach: .9, route: 1.2, caps: [10, 100, 400, 1600], optics: [6e3, 3e4, 1.1e5, 3.8e5], sea: { up: 2, mo: 2.5, days: 60 },
  kinds: {
    wave: { name: 'Leased wave', max: 2, fix: 1500, up: .5, mo: [2.5, 9, 22], days: 30, per: 50, upd: 14, note: 'carrier lights it, fast, price grows with capacity' },
    dark: { name: 'Dark fiber', max: 3, fix: 5e3, up: 450, mo: [4, 4, 4, 4], optics: true, land: true, days: 120, per: 10, upd: 30, note: 'you light it, cheap per Gbps at scale' },
    build: { name: 'Own conduit', max: 3, fix: 2e4, up: 3e4, mo: [1.5, 1.5, 1.5, 1.5], optics: true, land: true, days: 180, per: 5, upd: 30, note: 'you dig it, huge setup, lowest running cost' },
  },
};
