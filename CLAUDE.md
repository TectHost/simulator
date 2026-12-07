@AGENTS.md
@DESIGN.md

## Claude-specific notes
- Verify balance changes with `node tools/simulate.js 730 <city>`, comparing a cheap start (`dal`) with an expensive one (`lon`).
- To check visuals without a person, take a headless Chrome screenshot of `index.html` with `--force-prefers-reduced-motion`,
  so entrance animations don't leave cards half-faded. The first visit shows a `prompt()` for the company name, which blocks headless Chrome:
  load a copy of the page that stubs `window.prompt` before the game scripts.
- The user plays on Windows; the shell is PowerShell or Git Bash.
