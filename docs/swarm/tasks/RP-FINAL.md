# RP-FINAL (Priya Natarajan): make the realistic people path correct, light and ready

Status: in progress (started 26 Dec 07:20 UTC). Behind `?rocket=1`.

## Done
- Boots and hands at distance (seen by the lead on the phone): the bake's simplifier collapsed feet and forearms on mid and far. Each
  end now has its own allowance (`scripts/rocketbox-bake.mjs`), all 34 re-baked from their sources (masks identical, close level
  untouched). New test `tests/unit/entities/rocket-limbs.test.ts`: every limb keeps 60% (mid) and 35% (far) of its close size.
  Far level (about 500 triangles, from 14 m on a phone) is still crude.
- Step 1, the parts together (07:50 UTC): the player's, Pedro's, officers' (phone: one, else three), record-shop owner's, DJ's and
  bodega owner's bodies are pinned (fetched before the first build, never changed out, on top of the tier's 8/12/20). Every person
  built by name is now counted as wearing their body (before, the stock could free a body an officer had on). A freed body also
  drops the named path's builds. The warm group is added (one hidden person). Named people are no longer built twice.
  Player's and Pedro's bodies are never dealt to strangers. Limit: a named person whose body is not held (story cast, when it is
  switched on) shows our body that one time; the body is then fetched and kept.
