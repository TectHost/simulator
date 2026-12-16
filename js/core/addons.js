// Backup add-on (data: js/data/addons.js, card: js/ui/addons.js). A customer who buys it has c.bk = the monthly fee they pay.
// It only exists while a backup service is running at the customer's location: without backups the fee stops and so does its cost.
const bkOn = () => anyBk() && !!S.bkAddon?.on;
const bkTake = () => BK.take * clamp((BK.market / S.bkAddon.price) ** 2, .1, 2);
const bkBill = c => c.bk && bkOf(loc(c.loc)) ? c.bk : 0;
const bkRev = () => sum(S.customers, bkBill);
const bkRevAt = l => sum(custAt(l), bkBill);
const bkCostAt = l => sum(custAt(l).filter(bkBill), c => c.ram * BK.cost);
// called for every new customer
function bkSign(c) { if (bkOn() && bkOf(loc(c.loc)) && Math.random() < bkTake()) c.bk = S.bkAddon.price; }

Object.assign(A, {
  // 'on' switches selling on or off; a number moves the price for new customers (existing ones keep what they signed)
  bkAddon(arg) {
    const a = S.bkAddon ??= { on: false, price: BK.market };
    if (arg === 'on') a.on = !a.on;
    else a.price = clamp(Math.round((a.price + +arg) * 100) / 100, BK.min, BK.max);
  },
});

// ---- more add-ons (data: EXTRAS in js/data/addons.js). A customer who buys one has c.ex[key] = the monthly fee. ----
const exTake = k => EXTRAS[k].take * clamp((EXTRAS[k].market / S.extras[k].price) ** 2, .1, 2);
const exBill = c => sum(Object.entries(c.ex || {}), ([k, v]) => EXTRAS[k].ok?.(c) === false ? 0 : v);
const exRevAt = l => sum(custAt(l), exBill);
const exRev = () => sum(S.customers, exBill);
const exCostAt = l => sum(custAt(l), c => sum(Object.keys(c.ex || {}).filter(k => EXTRAS[k].ok?.(c) !== false), k => c.ram * EXTRAS[k].cost));
function exSign(c) {
  for (const k in EXTRAS) {
    const x = S.extras?.[k];
    if (x?.on && (!EXTRAS[k].cats || EXTRAS[k].cats.includes(c.cat)) && h01(`x${k}${c.id}`) < exTake(k)) (c.ex ??= {})[k] = x.price;
  }
}
// arg is 'key:on' or 'key:<step>'
A.extra = arg => {
  const [k, v] = arg.split(':'), x = ((S.extras ??= {})[k] ??= { on: false, price: EXTRAS[k].market });
  if (v === 'on') x.on = !x.on; else x.price = clamp(Math.round((x.price + +v) * 100) / 100, EXTRA_MIN, EXTRA_MAX);
};
