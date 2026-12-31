# GUIDE (seat June): two printable PDFs for the owner

Status: DONE (31 Dec). Output `docs/owner/`, scripts `scripts/dev/guide/` (`node scripts/dev/guide/build.mjs`).
- PDF 1 setup guide + photo maps. PDF 2 review notes, order and titles taken from the published deck (items.json) and radio page (data.json), saved as `scripts/dev/guide/review-data.json`.
- Rebuild: `SWARM_LIGHT=1 scripts/swarm-render.sh node scripts/dev/guide/build.mjs` (prints OVERFLOW if a page is cut).
- `review-data.json` is a snapshot: deck 454 cards (items.json), radio data.json, his votes from both pages. New cards need a new snapshot.
- Not sure: exact button names for reconnecting a connector and on Vercel/GitHub/Mac screens; prices of Blender, Vercel Analytics, Higgsfield, Claude plan ("check the price"). Blender menu path is from general knowledge.
