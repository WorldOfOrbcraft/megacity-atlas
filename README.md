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
  placement on the central California coast is editorial (`src/world/frames.ts`); the plane declares its link to
  Earth (local-plane, azimuthal equidistant about Corpo Plaza, 1 m per unit) and positions go through it.

## Commands
```
bun install
bun run check        # typecheck, map --verify, content build, vercel.json --check, tests
bun run build        # content + typecheck + vite build
bun run precompress  # Brotli 11 copies of /assets and /content (orbcraft-site precompress)
bun run site:check   # vercel.json against the build, .vercelignore, docs/licensing.md (orbcraft-site check)
bun run smoke        # every route at desktop and phone size in headless Chromium (orbcraft-site smoke)
bun run serve        # the build as vercel.json serves it (orbcraft-site serve)
bun run size         # first-screen JS/CSS at Brotli 11 (reported, no budget)
bun run map:build    # rebuild src/map/*.bin from data/geography.ts
bun run content:import && bun run content:build
```
vercel.json, precompression, the checks, the server and the smoke test come from `site.config.mjs` (Orbcraft's site
kit); page loads are measured with `orbcraft-phone-perf --url <origin of bun run serve> --pages /,/chronicle`.
Built on Orbcraft (upstream GitHub release tarball; version in `package.json` and `bun.lock`).
