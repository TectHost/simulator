# BlockHost

Run a Minecraft hosting company on a world map. Pick a city and a facility, buy IP transit, then grow from reseller to rented dedicated servers,
colocation with servers you build yourself, and finally your own datacenters. Prices are realistic, and every city has its own power, space and transit costs.

Taxes, payroll, brand, investors, hardware ageing, bandwidth billing, BGP, legal risk, crew management, difficulty modes and a sandbox are all part of the game, with a plan for Minecraft, VPS, dedicated rental and (late game) GPU hosting.

Plain HTML/CSS/JS, no build step. Progress saves in the browser.

- Play: open `index.html`, or deploy to GitHub Pages ([docs/deploy.md](docs/deploy.md)).
- How to play: [docs/gameplay.md](docs/gameplay.md)
- Formulas and prices: [docs/economy.md](docs/economy.md)
- Code structure: [docs/architecture.md](docs/architecture.md)
- Visual system: [DESIGN.md](DESIGN.md)
- Working on the code (people or agents): [AGENTS.md](AGENTS.md)
- Ideas and status: [SUGGESTIONS.md](SUGGESTIONS.md)
- Balance check: `node tools/simulate.js 730 dal`, sweep `node tools/balance.js 730 20 dal lon`

Map controls: drag or WASD/arrows to move, mouse wheel or +/- to zoom, click a city to open it.
Time: Space pauses and resumes, 1 to 5 set 1x / 2x / 4x / 8x / 16x speed.
