// Page bars for long tables. Which page a list shows is a view setting (not saved), kept per list key.
const PAGE = {};
// paged('cust', list, 50) -> { items: this page's rows, bar: the page buttons ('' when it all fits) }
function paged(key, list, per = 25) {
  const n = Math.max(1, Math.ceil(list.length / per)), p = PAGE[key] = clamp(PAGE[key] ?? 0, 0, n - 1);
  const items = list.slice(p * per, (p + 1) * per);
  const go = (i, label, ok) => btn('page', `${key}:${i}`, label, ok);
  const bar = n < 2 ? '' : `<p class="pager">${go(0, '«', p > 0)}${go(p - 1, 'Prev', p > 0)}
    <span>Page ${p + 1} of ${n} · ${p * per + 1}-${p * per + items.length} of ${list.length}</span>${go(p + 1, 'Next', p < n - 1)}${go(n - 1, '»', p < n - 1)}</p>`;
  return { items, bar };
}
Object.assign(A, { page(arg) { const i = arg.lastIndexOf(':'); PAGE[arg.slice(0, i)] = +arg.slice(i + 1); } });
