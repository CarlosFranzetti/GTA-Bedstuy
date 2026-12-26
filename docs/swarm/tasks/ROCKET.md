# ROCKET (seat: Iris Okafor): Microsoft Rocketbox people as pedestrians, a proof

25 Dec 23:50 UTC to 26 Dec 00:30 UTC (a 40 minute seat). Own worktree, commits "Lanes' work in progress: ROCKET". Nothing in `src/main.ts`.

## What exists

- `scripts/rocketbox-bake.mjs <Adults dir> <outDir> Name:height ...`: FBX (three's FBXLoader in node, parse only) to one glb per person.
  The 80 Biped bones' weights are merged onto the nearest mapped ancestor of our rig (`rig` + the 13 clip bones, clip order, bind rotations
  identity, so our Euler clips apply unchanged); half a turn so they face -z with our left at -x; the A pose arms are turned down in two
  steps (shoulder, then elbow); scaled to the asked height, soles at y = 0; welded; two more levels by meshoptimizer (mid 2,500, far 600);
  head and body colour 2048 TGA to 1024 JPEG (quality 80) inside the glb. No normal or specular maps. The "opacity" material
  (lashes, loose hair cards) is LEFT OUT: it needs an alpha material.
- `public/rocket/`: seven adults (asked: six), `index.json`, `LICENSE.txt` (the repository's MIT text, "Copyright (c) 2020 Microsoft").
  4,754,636 bytes of glb in all (606,824 to 730,480 each). Triangles close 6,722 to 8,272, mid 2,497 to 2,499, far 595 to 599.
  Male_Adult_01, 05, 08, 12; Female_Adult_01, 03, 05. Female_Adult_10 (a full-length cloak) was baked and dropped: a cloak on leg bones tears.
- `src/entities/models/rocketPeople.ts`: `loadRocket`, `buildRocketPerson(which, rng)` (a PedModel: fresh bones, a `PedLod` with our
  12 m and 40 m distances, shared geometry and materials), `rocketPick` (the crowd's own draw first, so children, teens and elders keep
  our bodies; about half of adults, same sex), `enableRocket(Pedestrian)`.
- `src/entities/rocketSwitch.ts`: `maybeEnableRocket(quality)`: hosted build + `?rocket=1` + medium or high, dynamic import.
- `src/entities/Pedestrian.ts`: `static rocket` hook, one changed line in the constructor (crowd people only; cast people untouched).
  With the hook null (the default) the line builds exactly what it built before, with the same random draws.
- Test `tests/unit/entities/rocket-bake.test.ts` (8): bones, budgets, weights, finite, on the ground, left at -x.
- Sheet page `scripts/dev/rocket-sheet.html` (run through `SHEET=rocket-sheet ... scripts/dev/grip-sheet.mjs`), in-game tool
  `scripts/dev/rocket-ingame.mjs` (dev server, so no main.ts edit is needed to switch the path on).

## For the lead: the lines for src/main.ts (NOT applied)

    import { maybeEnableRocket } from '@/entities/rocketSwitch';
    // before the traffic system makes its first pedestrians (people already made keep their bodies):
    await maybeEnableRocket(quality);      // or `void maybeEnableRocket(quality)` if the boot must not wait: early people are then ours

`rocketSwitch.ts` imports `Pedestrian` statically (already in every build) and `rocketPeople` dynamically (GLTFLoader comes with it:
check the single-file size after wiring; the single file never takes the branch but Vite may still inline the chunk: NOT MEASURED).

## Seen in pictures (docs/swarm/teams/sheets/rocket-1.jpg walk, rocket-1-stand.jpg)

- Faces, hair, cloth folds and shoes are photo-sourced and read far better than ours at the same light.
- They walk on our clips with no tearing at knees, hips or neck in the sheet. Feet on the ground (min y -0.002 to 0 m in mid-walk).
- Faults: shoulders pinch a little on the women (one blended turn of about 40 degrees at the shoulder); arms hang out from the body
  about as far as our own people's; hands are open mitts with no finger bones (ours close); no eye or face movement.
- One look per body: clothes are painted into the texture, so seven bodies repeat in a crowd. No tint was tried.

## Not done / not verified (kept current)

- IN THE RUNNING GAME, 26 Dec 00:56 UTC, dev server, real map, MEDIUM, hour 15, canvas hidden, stepped by hand
  (`rocket-ingame.mjs --q medium`, and `--off` for the pair): 17 of 35 pedestrians got a Rocketbox body, no page errors. Seen in
  `docs/swarm/teams/sheets/rocket-street-1.jpg` and `rocket-street-wide.jpg`: three of them walking by the HOME door beside one of ours,
  right size against the door, feet on the sidewalk, shadows cast, no torn limbs. They stand in a knot at the start (the opening crowd).
- Draw calls, medium, the same start view, one run each: OFF 356 draws, 860,913 triangles; ON 410 draws, 901,679 triangles
  (+54 draws, +40,766 triangles). More than one extra draw a person: each is two meshes and `castShadow` is set on both, so the
  shadow passes draw them too. Not split by pass. Other views with the path on: 421, 456, 482 draws.
- Knock-down, sitting, fighting, held things, the hand grip (`userData.hands` is absent: our Hands class is not built for them),
  blob shadow, the people forge and prewarm (these bodies are built whole in the constructor, about 14 bones and 6 meshes: cheap, not timed).
- No lashes or loose hair cards; no normal or specular maps; no tints; no finger, eye or jaw bones.
- Six were asked; seven baked. Only 8 of the 40 adults were looked at. Children were not touched.
- Single-file size after wiring: not measured (see the lines for main.ts).
- The makers may ask for a citation of their paper: the repository README was not read by this seat.
