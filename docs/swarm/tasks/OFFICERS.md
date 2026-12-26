# OFFICERS (seat Wren Adeyemi, 26 Dec 2026)

Behind `?rocket=1` only. Merged: claude/laughing-volta-47hi3v and RP-NAMED.

## What was built
- `src/entities/models/rocketUniform.ts`: the invented uniform. Shirt details painted in the officer's own material, in rest space from the joints
  (collar, shoulder straps, two pockets, buttons, belt and buckle, dark trousers, black shoes) over the photograph's folds. Plain shield, belt cases,
  holster (a closed case) and radio are geometry joined into the same mesh: no new draw call.
- `rocketHats.ts`: eight-point peaked cap ('peaked'); baseball caps with panels, button, thicker brim, more crown; beanie with ribbed cuff and slouch;
  flat cap rebuilt and switched on (`HATS_OK` in rocketLooks); `rocketGlasses` (two thin rims, bridge, arms; dark glass for sunglasses).
- `rocketNamed.ts`: officers on Male_Adult_08, Male_Adult_12, Medical_Female_01; one body dealt to each officer asked for (before: all the same);
  their build follows the body's sex. Glasses back on.
- `rocketBuild.ts`: glasses use the new builder; `join` is exported and keeps the class of pieces joined before it.
- Tests `tests/unit/entities/rocket-officers.test.ts`. Sheet `scripts/dev/officers-sheet.html`.

## Status (26 Dec, about 08:00 UTC): done, seen in the sheet pages, NOT seen in the running game
- Sheets: `docs/swarm/teams/sheets/officers-before-after.jpg` (close, chest, 15 m), `officers-hats-glasses.jpg`.
- Close-level triangles: officers 7,362 / 7,790 / 8,954 (before: 7,128 to 7,586); hats add up to 676 over bare; test limit 9,000 unchanged.
  The woman officer is over REALPEOPLE's 8,500 aim for medium (her body is about 8,200 before the cap and kit).
- Tests: rocket-looks, -named, -bake, -officers, -move and knees: 118 passed. `tsc` clean.
- Weak: the woman's tunic reads as a short skirt panel below the belt; belt cases are plain boxes (they show a pale top edge close up);
  the cap crown is a little tall; ball caps still sit rounder than a real one and the beanie's cuff flares over long locs;
  an officer keeps the body's own build rules, so the woman reads heavy-set; officers' voices are not matched to the woman.
- Not verified: in game (drawing, officers getting out of cars, hats on the crowd), dressing time of an officer, far level, low set.
