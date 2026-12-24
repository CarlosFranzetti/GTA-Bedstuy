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
