# RP-FINAL (Priya Natarajan): make the realistic people path correct, light and ready

Status: in progress (started 26 Dec 07:20 UTC). Behind `?rocket=1`.

## Done
- Boots and hands at distance (seen by the lead on the phone): the bake's simplifier collapsed feet and forearms on mid and far. Each
  end now has its own allowance (`scripts/rocketbox-bake.mjs`), all 34 re-baked from their sources (masks identical, close level
  untouched). New test `tests/unit/entities/rocket-limbs.test.ts`: every limb keeps 60% (mid) and 35% (far) of its close size.
  Far level (about 500 triangles, from 14 m on a phone) is still crude.
