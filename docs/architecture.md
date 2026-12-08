# Architecture

## Loading
`index.html` loads classic scripts in this order. Each file only uses names defined by files above it (or inside functions called later):
```
js/data/world.js        REGIONS, NEAR, reach, CITIES, PRICES, costIndex/costTier, LAND polygons
js/data/facilities.js   FAC_TYPES, OPERATORS, METRO -> FAC (per-city datacenters), facilitiesIn, facOfType, CARRIERS
js/data/hardware.js     GBPS_PER_GB, FAIL, REPAIR, localMult, STORAGE, RESELL_NODES -> RESELL_BY_CITY / RESELL (per-city offers), RENTED, CPUS, CHASSIS, RAM_*
js/data/business.js     STAGES, CATS, WEB, TLD, MKT, STAFF, DDOS, BACKUPS, PANELS, LOAN_*, name parts
js/data/market.js       EVENTS, NEWS_GAP, MARKET_FADE, MARKET_DRIFT
js/data/clients.js      CLIENT_KINDS, PEOPLE, DEAL_MONTHS, DEAL_DAYS
js/core/util.js         $, $$, money, esc, pct, clamp, sum, btn, bar, tag, procon, locked
js/core/state.js        S (the game), speed, tab, fresh/save/load/log, day/month helpers, lookups, costs() and power/rack/transit math
js/core/market.js       freshMarket, marketPrice, fadeMarket, driftMarket, announce (News tab)
js/core/sim.js          demand, signChance, coverage, newCustomer, daily, monthEnd, repTarget, tick
js/core/mail.js         mail(), maybeDeal, dealCheck, signContract, endContract, dailyMail, slaBreach
js/core/actions.js      A = { action(arg) } for every button, buildSpec()
js/core/repair.js       hardware faults with repair downtime, BidBay used-hardware listings, buying and repairing broken servers
js/core/i18n.js         translations: LANGS registry, addLang(), tr(); a MutationObserver translates text as the page writes it; A.lang, langButtons()
js/lang/<code>/*.js     one folder per language (es: ui, servers, game, world, data); each file calls addLang() with exact and pattern entries
js/ui/audio.js          Web Audio music loop + sfx(); settings menu audio rows (on/off + volume per channel) saved in localStorage "mchost-audio"
js/ui/modal.js          shared dialog (modal/notice/ask)
js/ui/cables.js         laying private cables on the map, drawer cable list
js/ui/relocate.js       moving a location to another datacenter in the same city (with or without downtime)
js/ui/tutorial.js       first-visit tutorial box (skippable), progress in localStorage "mchost-tut"
js/ui/servers.js        Servers tab (offers left, fleet panel right) and the server builder
js/ui/used.js           BidBay section of the Servers tab, broken/repairing status of a fleet server
js/ui/customers.js      Customers tab: filter by location (custLoc), kick a walk-in customer (A.kick, contract clients excluded)
js/ui/fx.js             renderStats (date, unread badges), balance tween, pop, toast(html, kind)
js/ui/map.js            map raster, view/zoom/pan/keys, A.zoom/A.fly, mapView, cityPanel
js/ui/charts.js         dashboard charts: lineChart, monthBars, costBars (S.trend: one point a day, last 90)
js/ui/views.js          VIEWS (one per tab), builder()
js/ui/modal.js          modal()/notice()/ask(): the shared dialog, A.modalOk/A.modalClose
assets/                 all art: icon.svg (favicon), icon-180.png (touch icon)
js/main.js              render, click delegation, loop, selftest, boot
```
No modules on purpose: the game must run from `file://` and on GitHub Pages without a build.

## State
Everything that is saved lives in one object `S` (`fresh()` in `state.js`), stored as JSON in `localStorage` under `SAVE:<profile id>`.
The active profile id is in `mchost-profile`, the last company name in `mchost-name` (a browser that has one is never asked again).
Saves from before profiles (plain `SAVE` key) move to profile `1` on boot.
| Key | Meaning |
|---|---|
| `money`, `debt`, `hour`, `rep`, `stage` | core numbers |
| `domain`, `web`, `panel`, `ddos`, `backups`, `mkt{}`, `staff{}` | business choices (tier indexes, toggles, counts) |
| `plans{cat: {on, price}}` | what you sell |
| `locs[]` | `{id, city, fac, tr{carrier: units}, racks}` |
| `servers[]` | `{id, loc, kind: resell/rent/own, name, ram, used, st, sto, mo, up, cpu?, cpuName, cores, ramType, disks}` |
| `customers[]` | `{id, name, cat, ram, reg, price, sid, loc, since, contract?}` |
| `contracts[]` | `{id, client, cat, ram, price, gbps, loc, months, until}`; its RAM is spread over customer rows with `contract: id` |
| `mail[]`, `openMail` | inbox; deal offers live in `mail.deal` (`status`: open/won/declined/expired/lost) |
| `market`, `news[]`, `nextNews` | market multipliers per category (`p` price, `d` demand), `hw`, `tr`, `power[region]`; announcements |
| `ledger`, `history[]` | this month's accrued revenue/cost; past monthly statements |
| `sel`, `at`, `build` | UI selections that should survive reloads (map city, servers location, builder parts) |
| `lost`, `far`, `log[]`, `nid`, `over` | counters, event log, id counter, bankruptcy flag |

Derived values (costs, capacity, bandwidth, coverage) are always computed from `S`, never stored.
The exception is `server.used`, a cached sum updated by `newCustomer`/`removeCustomer` because placement runs every hour.
`S.at` holds a location id and `S.sel` a city id.

## Flow
```
loop() --(every 1000ms/speed)--> tick()
  tick: maybe newCustomer(); rep drifts; every 24h -> daily() -> render()   otherwise renderStats()
  daily: accrue 1/30 of monthly revenue & costs into S.ledger, churn (not contracts), incidents (+SLA credits),
         market fade, maybe announce news, inbox upkeep (expire offers, renew/end contracts, maybe a new deal),
         on day 30: monthEnd() pays the ledger into S.money, statement email, price drift, bankruptcy check; save()

click on [data-act] -> A[act](arg) -> save() -> render(enter?)
click on [data-tab] -> tab = ...  -> render(true)
render: header stats, nav state, #view.innerHTML = VIEWS[tab](), map view sync
```
The map is re-rendered from scratch like every other tab; its camera lives in the `view` object (`map.js`),
which `applyView()` turns into an SVG viewBox. Pins are counter-scaled so they stay the same size on screen.
Dragging, wheel and keyboard handlers live on `document`, so they survive re-renders.

## Self-checks
`selftest()` in `main.js` runs on every page load before the save is loaded and uses `console.assert`.
`tools/simulate.js` treats any failed assert as a failure.
