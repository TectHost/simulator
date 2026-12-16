// Balance sweep: plays the bot on seeds 1..N for each start city and prints the spread of the final bank balance and the monthly margin.
// Usage: node tools/balance.js [days=730] [seeds=12] [city ...]   (default cities: dal lon)
// City "all" sweeps every start city and reports day 365 and day 730 (the balance dashboard); it is slow, use few seeds (2-3).
// Seeded runs are repeatable, so run it before and after a change and compare the same seeds.
const { execFileSync } = require('child_process'), path = require('path'), fs = require('fs');
const [days = '730', seeds = '12', ...args] = process.argv.slice(2);
const all = args.includes('all');
const cities = all ? [...fs.readFileSync(path.join(__dirname, '../js/data/world.js'), 'utf8').matchAll(/^\s*\{ id: '(\w+)', name:/gm)].map(m => m[1]) : args.length ? args : ['dal', 'lon'];
const mean = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
// margin: (revenue - costs) / revenue for the last month of one run, from simulate.js's printed summary
const margin = out => {
  const rev = +out.match(/revenue: (-?\d+)/)[1], cost = [...out.match(/costs: \{([^}]*)\}/)[1].matchAll(/: (-?\d+)/g)].reduce((s, m) => s + +m[1], 0);
  return rev > 0 ? (rev - cost) / rev : 0;
};
for (const c of cities) for (const d of all ? ['365', '730'] : [days]) {
  const money = [], margins = [];
  for (let s = 1; s <= +seeds; s++) {
    const out = execFileSync('node', [path.join(__dirname, 'simulate.js'), d, c, String(s)], { encoding: 'utf8' });
    money.push(+out.match(/money: (-?\d+)/)[1]);
    margins.push(margin(out));
  }
  money.sort((a, b) => a - b);
  console.log(`${c.padEnd(4)} day ${d}  mean ${mean(money)}  median ${money[money.length >> 1]}  min ${money[0]}  max ${money.at(-1)}  margin ${Math.round(mean(margins.map(m => m * 1000)) / 10)}%  bankrupt ${money.filter(m => m < -2500).length}/${money.length}`);
}
