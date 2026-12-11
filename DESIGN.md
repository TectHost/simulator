# DESIGN.md

The look is **blocky and pixel-flavored**, in the spirit of a voxel game, without copying any real game's art.
Think of a hardware control panel built from blocks. No emojis, no rounded "SaaS dashboard" cards, no gradients on UI chrome.

## Tokens (`css/base.css`)
| Token | Value | Use |
|---|---|---|
| `--bg` | `#121411` | page background, with a 32px grid |
| `--panel` / `--panel2` | `#1c1f1a` / `#23271f` | cards, tables / row hover, locked stripes |
| `--edge` | `#0a0b09` | borders and hard shadows |
| `--line` | `#2d3229` | dividers, grid lines |
| `--grass` / `--grass-d` | `#5dbb3f` / `#3b7d27` | primary accent, headings, good values / active buttons |
| `--dirt` | `#79553a` | the strip under the header |
| `--gold` | `#f2c744` | money, owned locations, highlights |
| `--red` | `#e0533d` | losses, warnings, "con" lines |
| `--text` / `--mute` | `#e4e8df` / `#8b9384` | body text / secondary text |
| `--ocean` / `--ocean-l` | `#12263a` / `#183049` | map water and its grid |

Cost tiers use three classes everywhere: `.t1` green (cheap), `.t2` gold (average), `.t3` red (pricey).

## Type
- **Silkscreen** (pixel font) for headings, nav, table headers, card titles and big numbers. Never for paragraphs.
- **JetBrains Mono** for everything else. Numbers line up in tables.
- Both load from Google Fonts with a monospace fallback.

## Shapes
- Square corners. Borders are 2px `--edge`. Shadows are hard offsets (`4px 4px 0 var(--edge)`), never blurred.
- Buttons are bevelled blocks (inset light top-left, dark bottom-right) and move down 2px when pressed.
- Bars are segmented like blocks (`.bar`). They turn red and blink above 85% (`.bar.hot`).
- The map is a Mercator projection rasterised into square quarter-degree cells, drawn once to a canvas and shown as one pixelated image: jungle near the equator, grass, mixed forest, taiga, tundra, frost and ice toward the poles, savanna around sand deserts, and two water depths along every coast. Borders are bent by smooth noise and dithered so biomes blend instead of meeting in straight lines. Each terrain has three shades picked by a fixed hash so it never flickers (`TERRAIN` in `js/ui/terrain.js`, `DESERTS` in `js/data/world.js`). The map loops east-west.

## Motion (`css/effects.css`)
Motion must give feedback, never decoration that loops for no reason.
- Tab switch: cards rise in one after another (`.enter`). The daily re-render does **not** replay it.
- Money: the balance counts toward its new value; daily profit or loss floats up from it (`.pop`).
- Events: toasts slide in at the bottom right (good = green edge, bad = red edge), at most 4 on screen.
- Map: owned cities pulse, the selected pin grows. Nothing links your locations until you lay a cable (solid green); while laying one, a dashed gold line follows the pointer.
- Looping animations are only allowed for live status: server LEDs, owned-location pulses, network links and the primary call to action.
- Everything turns off under `prefers-reduced-motion`.

## Components
`.card`, `.grid`, `table` (+ `.kv` key/value, `.tight`), `.bar`, `.tag` (plan compatibility chips), `.tier` (service levels),
`.opts` (builder option buttons), `.locked` (striped card for content behind a later stage), `.toast`, `.led`.
Use `procon(pro, con)` for advantages and drawbacks: green `+` line, red `-` line.

## Map rules
- Navigation: six sections in the top row, the open section's pages in a smaller row under it (hidden when it has one page). Pages of a later stage appear when they unlock, with a gold "New" badge until visited. Advancements sit behind a header button with a count.
- The map tab fills the viewport below the nav. The city drawer is a solid panel on the right (440px).
  On wide screens the map stops at the drawer edge so nothing hides behind it.
- Pins and labels keep the same screen size at any zoom. Labels show on hover, for owned and selected cities, and when zoomed in.
- Controls: drag, wheel, WASD/arrows, `+`/`-`.

## Ordering
Every list with prices is shown **cheapest first** (ascending), using `cheapest(list, priceFn)` from `js/core/util.js`:
| List | Sorted by |
|---|---|
| Datacenters in a city (`facilitiesIn`) | presence fee + one rack per month, then move-in |
| IP transit carriers | $/mo per unit at that location |
| Reseller nodes / slice sizes | $/GB / $/mo |
| Rented servers | $/mo |
| Builder CPUs and storage | purchase cost |
| Plans, market table, website plan list | market price per GB (website: your price) |
| Staff | stage it unlocks at, then $/mo |
| Marketing | $/mo |
| Website builders and add-ons | setup + 12 months of fees |
| SEO vendors | $/mo |

Service tiers (game panel, DDoS, backups, website) keep their upgrade order, which is already cheapest first; their buttons use the tier index.
New priced lists must use `cheapest()` too.

## Writing
- Short, concrete UI copy with numbers: "Cheap hydro power, free cooling", not "Great location!".
- Money as `$1,234` (`money()`), monthly values with `/mo`.
- The player's company website preview (`css/site.css`) is the one place that deliberately looks different: it is "their" site.
