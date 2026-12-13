# Citty

A 3D kitty-in-the-city browser game built with **TypeScript**, **Vite**, **Three.js**, **Kenney** free 3D models, and free **SIL OFL** fonts.

**Live demo (GitHub Pages):** https://r4nt.github.io/citty/

## Controls

### Keyboard & Mouse
- `WASD` / `Arrow Keys` — Walk around Citty
- `Space` — Pounce / Jump
- `Shift` — Sprint
- `M` — Meow
- `R` — Return to Citadel Square
- **Mouse Drag / Scroll** — Orbit and zoom camera

### Touchscreen
- **Left Virtual Joystick** — Analog walk / run around Citty
- **Pounce / Sprint / Meow Buttons** — Jump, toggle sprint, and meow
- **One-Finger Drag** — Orbit camera (works simultaneously with movement)
- **Two-Finger Pinch** — Zoom camera in and out

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Jujutsu (`jj`) Auto-Push & Deploy Workflow

This repository is configured so committing automatically pushes `main` to GitHub and triggers the GitHub Pages deployment workflow (`.github/workflows/deploy.yml`):

```bash
jj ci -m "Your commit message"
# or
jj ship -m "Your commit message"
```

> Note: Jujutsu does not allow aliasing the built-in `commit` command name itself, so `jj ci` (the standard shorthand) and `jj ship` run `scripts/jj-commit-push.sh` (`jj commit` → `jj bookmark set main -r @-` → `jj git push --bookmark main`), while `jj commit` remains available if you ever want a local-only commit.

On a fresh clone, enable the repo-local `jj` aliases with:

```bash
npm run setup:jj
```

## Licenses & Credits

- **Game Code:** MIT License ([LICENSE](./LICENSE))
- **3D Models & Textures:** Kenney (`Retro Fantasy Kit` under CC0 1.0 Universal, plus `KenneyNL/Starter-Kit-3D-Platformer` clouds) — see [public/assets/kenney/retro-fantasy/LICENSE.txt](./public/assets/kenney/retro-fantasy/LICENSE.txt) and [public/assets/kenney/LICENSE.md](./public/assets/kenney/LICENSE.md)
- **Fonts:**
  - *Lilita One* (SIL Open Font License 1.1) — see [src/assets/fonts/license.txt](./src/assets/fonts/license.txt)
  - *Nunito* via `@fontsource/nunito` (SIL Open Font License 1.1)
