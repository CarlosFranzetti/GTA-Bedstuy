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

## Status
Code compiles (tsc clean). Waiting for the lead's release lock before tests and pictures: NOTHING SEEN YET.
