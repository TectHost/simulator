// Dashboard charts: plain inline SVG with square marks in the game's colours. Every mark has a <title> tooltip.
// The SVG stretches to the card (preserveAspectRatio none), so all text stays in HTML around it.
const CW = 300, CH = 100;
const cy = (v, lo, hi) => CH - (hi === lo ? .5 : (v - lo) / (hi - lo)) * (CH - 4);
const svg = (inner, label) => `<svg class="chart" viewBox="0 0 ${CW} ${CH}" preserveAspectRatio="none" role="img" aria-label="${label}">${inner}</svg>`;
let chartHide = [], chartSpan = 12; // view settings, not saved: cost categories switched off, months shown
const chartEmpty = '<p class="muted chart-empty">Fills in as the days pass.</p>';

// pts: [[day, value]] oldest first; color: a CSS colour token
function lineChart(pts, color, fmt, label) {
  if (pts.length < 2) return chartEmpty;
  const ys = pts.map(p => p[1]), lo = Math.min(0, ...ys), hi = Math.max(lo + 1, ...ys), step = CW / (pts.length - 1);
  const xy = pts.map(([, v], i) => `${(i * step).toFixed(1)},${cy(v, lo, hi).toFixed(1)}`).join(' ');
  const zero = lo < 0 ? `<line class="zero" x1="0" x2="${CW}" y1="${cy(0, lo, hi)}" y2="${cy(0, lo, hi)}"/>` : '';
  // one hover column per day: the column lights up and its tooltip names the day and value
  const hits = pts.map(([d, v], i) => `<rect class="hit" x="${Math.max(0, i * step - step / 2)}" width="${step}" height="${CH}"><title>Day ${d}: ${fmt(v)}</title></rect>`).join('');
  return `<p class="chart-head">Now <b>${fmt(ys.at(-1))}</b> <span class="muted">· high ${fmt(Math.max(...ys))} · low ${fmt(Math.min(...ys))}</span></p>
    ${svg(`<polygon points="0,${cy(lo, lo, hi)} ${xy} ${CW},${cy(lo, lo, hi)}" style="fill:${color};opacity:.15"/>${zero}
      <polyline points="${xy}" style="stroke:${color}"/>${hits}`, label)}
    <p class="chart-x muted"><span>Day ${pts[0][0]}</span><span>Day ${pts.at(-1)[0]}</span></p>`;
}

// monthly revenue (solid green) next to costs (striped red: the stripes tell them apart without colour)
function monthBars(hist) {
  if (!hist.length) return '<p class="muted chart-empty">Your first bank statement comes at the end of month 1.</p>';
  const hi = Math.max(1, ...hist.flatMap(h => [h.rev, h.cost])), slot = CW / hist.length, w = Math.max(2, slot / 2 - 3);
  const bar = (x, v, cls, tip) => `<rect class="${cls}" x="${x.toFixed(1)}" y="${cy(v, 0, hi).toFixed(1)}" width="${w.toFixed(1)}" height="${(CH - cy(v, 0, hi)).toFixed(1)}"><title>${tip}</title></rect>`;
  const bars = hist.map((h, i) => bar(i * slot + 2, h.rev, 'rev', `Month ${h.month}: revenue ${money(h.rev)}`)
    + bar(i * slot + 2 + w + 2, h.cost, 'cost', `Month ${h.month}: costs ${money(h.cost)}`)).join('');
  const last = hist.at(-1), profit = last.rev - last.cost;
  return `<p class="chart-head"><i class="key rev"></i>Revenue <i class="key cost"></i>Costs
      <span class="muted">· month ${last.month} profit</span> <b class="${profit >= 0 ? 'good' : 'bad'}">${money(profit)}</b></p>
    ${svg(`<defs><pattern id="stripes" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="6" height="6" style="fill:var(--red)"/><rect width="2" height="6" style="fill:#9b3122"/></pattern></defs>${bars}`, 'Monthly revenue and costs')}
    <p class="chart-x muted"><span>Month ${hist[0].month}</span><span>Month ${last.month}</span></p>`;
}

// where the monthly costs go, biggest first (a share breakdown, not a price list to pick from)
function costBars(c) {
  const all = Object.entries(c).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), rows = all.filter(r => !chartHide.includes(r[0])), total = sum(rows, r => r[1]);
  if (!all.length) return '<p class="muted chart-empty">No running costs yet.</p>';
  const chips = `<div class="tags">${all.map(([k]) => btn('chartCat', k, k, true, 'tag' + (chartHide.includes(k) ? '' : ' on'))).join('')}</div>`;
  if (!rows.length) return chips + '<p class="muted">Every category is switched off.</p>';
  return chips + rows.map(([k, v]) => `<div class="hbar" title="${k}: ${money(v)}/mo (${pct(v / total)})"><span>${k}</span>
    <div><i style="width:${(v / rows[0][1] * 100).toFixed(1)}%"></i></div><b>${money(v)}</b></div>`).join('');
}

const dashCharts = () => {
  const t = S.trend ?? [];
  return `<div class="grid charts">
    <div class="card"><h3>Cash, last ${MONTH * 3} days</h3>${lineChart(t.map(p => [p.d, p.cash]), 'var(--gold)', money, 'Cash by day')}
      <small class="muted">Balance plus what this month has earned so far.</small></div>
    <div class="card"><h3>Customers, last ${MONTH * 3} days</h3>${lineChart(t.map(p => [p.d, p.cust]), 'var(--grass)', n => n.toLocaleString(), 'Customers by day')}</div>
    <div class="card"><h3>Revenue and costs, last ${chartSpan} months</h3>${btn('chartSpan', chartSpan === 12 ? 24 : 12, chartSpan === 12 ? 'Show 24 months' : 'Show 12 months', true, 'tag')}${monthBars(S.history.slice(0, chartSpan).reverse())}</div>
    <div class="card"><h3>Where the money goes</h3>${costBars(costs())}</div>
  </div>`;
};

Object.assign(A, {
  chartCat(k) { chartHide = chartHide.includes(k) ? chartHide.filter(x => x !== k) : [...chartHide, k]; },
  chartSpan(n) { chartSpan = +n === 24 ? 24 : 12; },
});
