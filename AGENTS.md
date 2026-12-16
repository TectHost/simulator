# AGENTS.md

Instructions for coding agents working on **BlockHost**, a browser game where you run a Minecraft hosting company on a world map.
It is a static site served by GitHub Pages: HTML, CSS and plain JavaScript, with no build step and no dependencies.

## Commands
| What | Command |
|---|---|
| Play locally | open `index.html` in a browser (works from `file://`) |
| Balance check + smoke test | `node tools/simulate.js [days] [startCity]`, e.g. `node tools/simulate.js 730 dal` |
| Repeatable run | `node tools/simulate.js 730 lon 7` (the last argument is a seed: the same seed plays the same game) |
| Balance sweep | `node tools/balance.js [days] [seeds] [city ...]`, e.g. `node tools/balance.js 730 20 dal lon` (city `all` sweeps every start city at day 365 and 730): mean, median, min, max and bankruptcies over seeds 1..N. Run it before and after a change and compare |
| Unit tests | `node --test tests/*.test.js` |
| Syntax check one file | `node --check js/core/sim.js` |
| Translation coverage | `node tools/i18n-check.js [lang] [days] [startCity]`, e.g. `node tools/i18n-check.js es 730 dal` |

`tools/simulate.js` loads every script listed in `index.html` with DOM stubs, runs a simple bot, renders every tab once and
prints a summary with the cost breakdown. It exits 1 if a self-check in `js/main.js` fails or server usage drifts from the customer list.
Run it after any change to `js/`. `tools/i18n-check.js` plays the same bot (`tools/bot.js`) in a language and lists every text still shown in English.

## Layout
```
index.html          page shell, script order (the nav is drawn by js/ui/nav.js)
assets/             icons and any other art
js/data/            pure data tables: world, facilities, hardware, business, market (events), clients (deal templates, segments), ips, transit, web, advancements;
                    addons, brand, crew, events2, gpu, hw2, hz2 (modes, hazards), legal, netsec, power, products2 (VPS, rentals, other games), rivals, traffic
js/core/            util, state (save + money math), market, sim (tick/daily/monthEnd), mail (inbox, contracts), actions, repair (faults, BidBay), outages, ips/ipmarket/ipdesk, transit, staff/managers/agents (automation);
                    money: billing (promo, annual, pay-ahead), tax (income tax, VAT), finance (fees, insurance, loans, credit), equity (investors, IPO, sale), acquire (trials, referrals, support tiers), addons;
                    market: brand (viral, PR, closing rivals), segments, noisy (TPS), latency, events2 (offers, regulation, supply, lead times);
                    infrastructure: power (PUE season, ageing, contracts), hw2 (switches, generators, RAID, blades), hazards (monitoring, disasters), traffic (fair use, 95th percentile, peering, anycast), netsec (RPKI, BGP, abuse, CDN, maintenance), rentals, gpu;
                    people and risk: crew (seniority, quits, night shifts, contractors, licences), legal, security, owner (hours, alerts, team log), hz2 (pandemic, ransom, bad releases), mode (difficulty, scenarios, seed, score), sandbox, planner (cost per GB, bulk, presets)
js/ui/              audio, fx, modal, map, drawer (city drawer), cables, views (one function per tab), nav, servers, used, customers, charts, forecast, inventory, ips/ipmarket/ipdesk, transit, tsales, web, tutorial, saves, header;
                    one UI file per core topic above (billing, finance, brand, rivals, regions, addons, power, hw2, traffic, netsec, legal, crew, owner, hz2, gpu, planner, events2, ops);
                    glossary, stagetips, access (focus rings, colour-blind palette), share (summary text)
css/                base, layout, map, effects, site, a11y (focus rings, colour-blind), mobile (below 700px)
js/lang/<code>/     one folder per language (Spanish: es/), registered with addLang(); engine in js/core/i18n.js
js/main.js          render(), click wiring, game loop, self-checks, boot
tools/              simulate (headless balance run), balance (sweep over seeds), bot (the strategy it plays), i18n-check (translation coverage)
tests/              node:test unit tests; tests/load.js loads the real scripts into a VM with a fake DOM
docs/               player and developer docs
```
Details: [docs/architecture.md](docs/architecture.md). Economy formulas: [docs/economy.md](docs/economy.md).

## Hard rules
- **Every file stays under 250 lines** (docs, `*.md` and `LICENSE` excluded). `tests/size.test.js` fails otherwise.
  When a file grows past it, split by topic into a new file (as `js/ui/servers.js` and `js/ui/cables.js` were split out) and add it to `index.html`.
- **Art and images live in `assets/`**: icons, pictures, any non-code file the page shows. Reference them with relative paths (`assets/icon.svg`).
- **No modules, no bundler, no npm packages.** Scripts are classic `<script>` tags sharing globals, loaded in the order in `index.html`.
  ES modules would break `file://` play. A new file must be added to `index.html` in dependency order (data → core → ui → main).
- **Must keep working on GitHub Pages**: relative paths only, no server code, no absolute `/` URLs.
- **Every button goes through actions**: markup uses `btn(act, arg, label, enabled, cls)` and `A[act](arg)` does the work.
  The click handler in `main.js` saves and re-renders after every action. Do not add separate event listeners per button.
- **Bump `SAVE` in `js/core/state.js`** (`mchost-save-vN`) when you change the shape of `S` or the economy in a way old saves would break.
- **Escape user text** (`esc()`) before putting it in HTML: company name and domain are user input.
- **Keep `s.used` in sync**: server RAM usage is a counter. Change it only in `newCustomer`/`removeCustomer`/`moveCustomer` (`sim.js`) and `signContract` (`mail.js`).
- **Money moves monthly**: `daily()` adds to `S.ledger`; `monthEnd()` moves the ledger into `S.money`. One-time purchases still change `S.money` immediately.
- **Market-aware prices**: use `marketPrice(cat)` (not `CATS[cat].ref`) for what players expect to pay, and apply `S.market.hw` / `.tr` / `.power` to purchases, transit and power.
- **No `alert`/`prompt`/`confirm`**: use `modal()`, `notice()` or `ask()` from `js/ui/modal.js`. `onOk` returning a string shows it as an error and keeps the dialog open.
- **Audio**: everything is synthesised in `js/ui/audio.js`; call `sfx(name)` or pass a kind to `toast()`. No audio files.
- **Write UI text in English; translate in `js/lang/`**: the code never calls a translate function. `js/core/i18n.js` swaps text as the page writes it,
  keyed by the English text between two tags. Changing English text breaks its translations: update every `js/lang/<code>/` entry and run `tools/i18n-check.js`.
  User text (company name) goes in elements with `translate="no"`.
- **Cheapest first**: every priced list in the UI goes through `cheapest(list, priceFn)` (see DESIGN.md, Ordering).
- Money values are **real-world-ish USD per month** unless named `up`, `open` or `cost` (one-time). See docs/economy.md before changing prices.
- **Every change goes in [CHANGELOG.md](CHANGELOG.md)**: add a line under `## [Unreleased]` in `### Added`, `### Changed`, `### Fixed` or `### Removed`,
  written for players (what they will notice, with numbers), not for developers. Refactors and test-only changes need no entry.

## Releasing a version
1. Make sure everything for the version is under `## [Unreleased]` in CHANGELOG.md, then push.
   Bump the minor version (0.5.0 → 0.6.0) for new features, the patch (0.5.0 → 0.5.1) for fixes only. Major stays 0 until the game is "done".
2. Create a GitHub release with the tag `X.Y.Z` (a leading `v` also works). `.github/workflows/release-notes.yml` then:
   puts the Unreleased notes in the release description, renames them to `## [X.Y.Z] - date` under a new empty Unreleased, adds the link at the bottom,
   and sets `VERSION` in `js/core/state.js` (shown in the Settings menu; `tests/changelog.test.js` checks it). Pull afterwards: it commits to the default branch.
   If the changelog already has a `## [X.Y.Z]` section, that is used and nothing is committed.
   To refill an existing release: Actions → "Release notes from changelog" → Run workflow, with the tag.
   The repository uses SHA-256 commit ids, so workflows can't use `actions/checkout`; read and write files through `gh api` instead.

## Adding content
- City: add a row to `CITIES`, a `[kwh, rent, tr]` entry to `PRICES` in `js/data/world.js` and a code to `METRO` in `js/data/facilities.js`.
- Datacenter operator: add to `OPERATORS` in `js/data/facilities.js` with the cities it is in (`where`). Fictional names only.
- Hardware: add a node to `RESELL_NODES` (with `hub`: how big a market must be to sell it; offers are generated per city), or a row to `RENTED` or `CPUS` in `js/data/hardware.js`. Give real CPU, core, RAM type and disk specs.
- Market event: add to `EVENTS` in `js/data/market.js` (effects: price, demand, hw, tr, power).
- Client type: add to `CLIENT_KINDS` in `js/data/clients.js`.
- Plan category: add to `CATS` in `js/data/business.js` with a `req(server)` rule. `fresh()` picks it up automatically.
- Staff, marketing, service tiers: add to `STAFF`, `MKT`, `DDOS`, `BACKUPS` or `PANELS`; their effects are read in `sim.js`.
- New page: add `VIEWS.x()` returning HTML (`js/ui/views.js` or its own file), list `x` in a section of `SECTIONS` and give it a name in `PAGES` (`js/ui/nav.js`),
  with the stage it unlocks at if it belongs to a later stage. Keep it to six sections: a new page goes inside one.
- Optional system (insurance, add-on, rule): keep its state in an optional `S` key read through a safe getter (`S.x ??= {}`), so old saves keep loading; constants in a `js/data/` table, logic in `js/core/`, its card in a matching `js/ui/` file.
- Language: copy `js/lang/es/` to `js/lang/<code>/`, change the code and name in every `addLang()` call, translate the values (keys stay English),
  add the files to `index.html` after `js/core/i18n.js`, then run `node tools/i18n-check.js <code>` until nothing is missing. The settings menu lists it by itself.
- New text in any language: an `exact` entry for fixed text, a `pat` entry with `{}` slots (`{#}` for numbers only) when it contains numbers or names.

## Before you finish
1. `node --test tests/*.test.js` passes and `node tools/simulate.js 730` exits 0, and the economy still makes sense (no runaway profit or guaranteed bankruptcy).
   Balance target: cheap starts (`dal`) stay profitable and `lon` stays viable. Import-heavy cities (`sao`, `bue`) are meant to be bad first picks; don't rebalance to rescue them.
   If you added or changed visible text, `node tools/i18n-check.js es` reports nothing missing.
2. Open the page and click through the tab you changed. Map changes: try dragging, wheel zoom and WASD.
3. Follow DESIGN.md for anything visual.
4. The change has a line under `## [Unreleased]` in CHANGELOG.md.
