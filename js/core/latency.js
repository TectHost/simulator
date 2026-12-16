// Latency by distance: how many ms a region's players see to a city, and the share of them who still sign up (replaces the old region table).
const latMs = (reg, c) => kmBetween({ lon: REG_AT[reg][0], lat: REG_AT[reg][1] }, c) / 100 + 10;
const reachMs = ms => ms <= FREE_MS ? 1 : Math.max(MS_FLOOR, Math.exp(-(ms - FREE_MS) / MS_FALL));
const reachTo = (reg, c) => reachMs(latMs(reg, c));
const pingText = ms => ms < 50 ? 'good' : ms > 150 ? 'bad' : 'ok';
