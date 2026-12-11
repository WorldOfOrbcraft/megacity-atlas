# Megacity Atlas · 巨型都市地图集

An unofficial, non-commercial, bilingual (English / 简体中文) fan atlas of the city of the Cyberpunk setting:
districts and sub-districts as a seamless partition, landmarks, gang turf as an author-setting overlay, and a
chronicle that dates each event by both families of sources (R. Talsorian Games' tabletop game and CD PROJEKT RED's
video game) side by side.

This is an unofficial fan work and is not approved/endorsed by CD PROJEKT RED. Megacity Atlas is unofficial content
provided under the Homebrew Content Policy of R. Talsorian Games and is not approved or endorsed by RTG. This content
references materials that are the property of R. Talsorian Games and its licensees. See docs/licensing.md.

## Frames
- `city-plane`: metres, x east, y north; origin at Corpo Plaza; north up; all editorial assumptions.
- `earth`: body-fixed east longitude / north latitude in degrees on Earth's mean radius (6 371 008.8 m). The plane's
  placement on the central California coast is editorial (`src/world/frames.ts`).

## Commands
```
bun install
bun run check        # typecheck, map --verify, content build, vercel.json --check, tests
bun run build        # content + typecheck + vite build
bun run size         # first-screen JS/CSS at Brotli 11 (budget 160 KB)
bun run map:build    # rebuild src/map/*.bin from data/geography.ts
bun run content:import && bun run content:build
```
Built on Orbcraft 0.15.9 (vendored tarball).
