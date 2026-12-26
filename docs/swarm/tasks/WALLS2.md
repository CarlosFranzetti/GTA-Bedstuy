# WALLS2 (25 Dec 2026), seat "Nadia Brandt": photo stone and painted brick in the facade sheet

Status: brownstone and stoop, limestone and painted brick swapped in `src/textures/cc0.ts`; looking at pictures from the game.
- Files: `src/assets/textures/cc0/{stone_brownstone,stone_limestone,brick_painted_worn}/`, made by `scripts/dev/walls2-build.py`.
- Pictures tool: `scripts/dev/walls-shoot.mjs` (finds the walls with most of each layer, then reuses the same camera list).
- Old BASE_PACKS files for these three classes were inlined and never drawn: removed from `packs.ts`.
