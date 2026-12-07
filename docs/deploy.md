# Deploying to GitHub Pages

The repo root is the site: `index.html` plus `css/` and `js/`. Nothing to build.

1. Create a repository and push this folder to `main`.
2. In the repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Wait for the Pages workflow to finish, then open `https://<user>.github.io/<repo>/`.

Notes
- All paths are relative, so the site works under a `/<repo>/` subpath and from `file://`.
- `docs/`, `tools/` and the `.md` files are published too. They are harmless, but you can exclude them with a `_config.yml` if you want.
- Fonts come from Google Fonts. Without network access the game falls back to the system monospace font.
- Saves live in the player's browser (`localStorage`), per origin. Moving the site to another domain starts players fresh.
