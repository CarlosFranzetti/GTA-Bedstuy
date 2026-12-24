# CUTSCENE (Nadia Okonedo-Marsh), 24 Dec 2026

Short scenes in the running game: an opening for a new game, one scene before each of the first two missions, all skippable.

## Files
- `src/game/cutscene/scenes.ts`: EVERY word, camera and mark. Change the text here only.
- `types.ts` (the data's shape), `camera.ts` (pure lens maths), `Cutscenes.ts` (plays, borrows people and cars, puts all back), `view.ts` + `cutscene.css` (bars, caption, skip), `settings.ts` (Settings row, "seen" list, opening owed after "New game").
- `src/entities/Pedestrian.ts`: `script`, a mark a scene gives a HELD person to walk to. Nothing else in the game sets it.
- `tests/unit/game/cutscene.test.ts`; shooter `scripts/dev/cutscene-shoot.mjs` (needs a build with the main.ts lines in).
- `docs/swarm/tasks/CUTSCENE-main.diff`: the `src/main.ts` change, for the lead.

## How it works
- Points are [out from the building, up, south] from an anchor (home, deli, laundromat, the junction of Throop and Kosciuszko), so a scene fits both maps. A shot may be for one map only.
- The simulation goes on; the input gate is closed; the mission clock, police and tutorial wait. It is not a panel, so the pointer stays captured.
- People: nearest free adults at least 10 m from the player, never a minor, taken out of the collision world and put back exactly. Cars: parked ones only.
- The last opening shot (`toGame`) settles on the game camera's own view, so play starts without a jump.
- A mission scene plays once per game, never on a retry. Skipping keys: Space, Enter, Esc, tap, pad A or Start; the first 0.35 s ignores them (the Space that started the game).
- Reduced motion (system setting): shots hold still. `?cutscene=0` turns scenes off; `?perf=0` (review scripts) too unless `?cutscene=1`.

## The scenes
- Opening, real map, about 29 s: the junction from above; Pretzel Pipe Shop; the camera tilts up to the sky by the Honeycomb Residence; DeKale Market on DeKalb; the player walks up to his door; the game's own view. On the grid map the laundromat and Troop Deli stand in for the pipe shop and DeKale.
- `bodega-run` 10.6 s and `laundromat-getaway` 11 s: three shots each, the player and the giver.
- It tells the game's present story (Air Rights). The loading posters tell Pedro's. The two do not match until the rewrite.
- CASTING RULE: nobody in religious dress is ever borrowed. The first try cast a Hasidic neighbour as "the man with a clipboard": a joke at a group's expense, by accident. That shot now shows no man at all.

## Measured (scratch copy of the tree with the main.ts lines in, headless, medium, 960 x 540)
- Opening shots 784k to 1,196k triangles, 355 to 606 draw calls. The junction shot is the heaviest.
- Watched to the end and skipped in every shot (Space, Enter, Esc in turn): player, camera and fov came back exactly (difference 0), nobody lost from the collision world, input open, no pause menu.
- Single-file build: 11,080,753 bytes without, 11,095,012 with (+14,259).

## Found on the way
- On the real map the Troop Deli mission spot (8.4, -55.9) faces the blank Throop side of the supermarket building: there is no deli front there.
- The home door shows an orange wedge on its dark panel in some light. Not looked into.
- Weapon pickups glow in the background of the deli and laundromat shots.

## Not verified
Hands on keys, a real pad or phone, how the title track sounds under the opening, a real graphics card, the high tier. The skip hint, bars and captions were tested in jsdom, not photographed: the sheet's bars and captions are drawn on by the sheet tool.
