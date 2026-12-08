# BlockHost

Run a Minecraft hosting company on a world map. Pick a city and a facility, buy IP transit, then grow from reseller to rented dedicated servers,
colocation with servers you build yourself, and finally your own datacenters. Prices are realistic, and every city has its own power, space and transit costs.

Plain HTML/CSS/JS, no build step. Progress saves in the browser.

- Play: open `index.html`, or deploy to GitHub Pages ([docs/deploy.md](docs/deploy.md)).
- How to play: [docs/gameplay.md](docs/gameplay.md)
- Formulas and prices: [docs/economy.md](docs/economy.md)
- Code structure: [docs/architecture.md](docs/architecture.md)
- Visual system: [DESIGN.md](DESIGN.md)
- Working on the code (people or agents): [AGENTS.md](AGENTS.md)
- Balance check: `node tools/simulate.js 730 dal`

Map controls: drag or WASD/arrows to move, mouse wheel or +/- to zoom, click a city to open it.
Time: Space pauses and resumes, 1 to 5 set 1x / 2x / 4x / 8x / 16x speed.
