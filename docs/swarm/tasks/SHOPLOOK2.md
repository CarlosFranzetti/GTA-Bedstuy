# SHOPLOOK2: the other four DeKalb shops (seat "Minh Castellano", 26 Dec)

Status (09:32 UTC): built and committed on the seat's branch `worktree-agent-a2a23b7b323185fab`. Not merged, not deployed.
Sheet: `docs/swarm/teams/sheets/shoplook2-1.jpg` (before = STORES3's sheet pictures; after medium and phone; the battery
phone pictures are from the run before the elevated-line fix).

## Built
- `shops/retailRooms2.ts`: Hype Tax (6 x 9 m), Crease Anxiety (5.2 x 8), Wrong Size Screws (5 x 9), Two Percent Battery
  (4.8 x 7.5). `Plan.things` places the small things sold off shelves. `solid` moved to `retailParts.ts`.
- Mirrors: a soft picture of the opposite wall, bevel, one sheen, a thick frame (all six).
- `retail.ts` room `enter`/`leave`: hides `el:real` while inside. The elevated line (columns 37.7k triangles, bents 4.3k,
  canopy 3k, stations 2.4k) was drawn through the walls in some headings. This, not the rooms, broke the phone budget.
  Bravado, Kush, DeKale and the other rooms very likely have the same waste (not checked, not changed).
- Phone only: in these six rooms people are the middle level, rails and folded piles thinner, no laces. Since the elevated
  line turned out to be the cause, this thinning is probably not needed: reverting it is an option (never pictured).

## Measured (hosted build, real map, software rendering, stepped by hand; the room's views)
| shop | medium triangles / draws | phone triangles / draws |
|---|---|---|
| hype | 31.0k-37.5k / 35 | 9.2k-14.3k / 14 |
| crease | 33.7k / 34 | 12.4k / 14 |
| screws | 39.4k / 33 | 20.0k / 14 |
| cardigan | not re-measured (SHOPLOOK: 31k-105k) | 18.6k-18.7k / 14 |
| fade | not re-measured | NOT measured on this code |
| battery | not yet measured | 22.4k / 14 in the views that miss the elevated line (run before the fix) |
Budgets 120k/40 medium, 55k/18 phone. Low (80k/30): NOT measured; medium draws 33-35 are above low's 30, so look at this.
The phone run stopped at its 900 s limit during Screws.
Reports: `<scratchpad>/shoplook2/shots*/report-after-{medium,phone}.json`.

## Long try-on steps (1.8 to 2.4 s at medium, three of the presses)
- CPU profiles show street people being built at once (`TrafficSystem.stepPeds` -> `addPed` -> `buildPerson`), about half
  the busy time of two of those loops. The shoot tool stops the loop, which stops the people forge (MEMORY, 25 Dec), so
  players likely do not get this. The profile covers the whole press loop, not the one step: an inference, not proof.
- Not checked: in the real loop `forgeHold` stops the forge while dressing; whether a street spawn then builds in one go.
  Next: add `d.peopleForge.enable(true); d.peopleForge.step(1.5)` per frame to `shoplook-shoot.mjs` and measure again.
- Entering a room for the first time: one step of 130 to 560 ms (building the room and its atlas).

## Checked
- `tsc --noEmit` clean; world, core, ui, entities (1470 passed, 4 skipped), textures (448) green. `stores3.test.ts` re-run
  on the final source (12 passed). It now requires all six shops to have a layout.
- Single file: the new rooms' lettering is not in it (grep), so no growth expected; delta against the merge base NOT measured.
- NOT checked: medium of battery/cardigan/fade on the final code (running at hand-back), low tier, a real phone or graphics
  card, hands on keys, the last Crease mirror picture at phone.

## Left / weak
- Hype Tax: the sneaker plinth reads as a white block more than a sneaker; black spots still loud; the hoodie is flat.
- Mirrors still read partly as glazed doors, Crease most.
- Crease's cubby backs blow out white; shoes are flat silhouettes side on.
- Tool: `scripts/dev/shoplook-shoot.mjs` (`--q medium|phone --only a,b --prof --nopress --tag before`).
