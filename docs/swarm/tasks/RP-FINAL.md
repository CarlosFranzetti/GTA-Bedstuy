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
- OFFICERS joined (07:55): their uniform shader read the mask as three colours and would have broken with the one-channel mask; fixed.
  Their joined geometry is freed with its body; all three officer bodies are pinned. Cleaned hair files confirmed in the tree (all
  68 new files have the same picture and close level as the committed ones; `business_female_02` needed the copy of its source
  under `rpcast/src`).
- Step 1b, REVIEW4 items 1 to 5 (08:15): wearers counted and tested over 6,000 s of rotation; a person built and dropped between two
  looks no longer jams it; a long-standing wearer no longer jams it either; named people's build counted once; the dressing step is
  run by the game loop through main's existing `rocketStep` line; dressing code shared; `enableRocket`, `installLooks`,
  `installRocketLooks`, `scripts/dev/rocket-ingame.mjs` removed (`loadRocket` stays for the sheet pages).
- Step 4: mask one channel (region number, filtered by hand in the shader); no shadow from the far level; medium holds crowd pictures
  576 wide, pinned bodies full (estimate about 140 MB; not measured on medium).
- Step 5: `ROCKET_DEFAULT` in `src/entities/rocketSwitch.ts`, all false; `?rocket=0` off; Settings, Game, "People: New / Classic" only
  where they are the default or already running. No line for `src/main.ts`.
- Folders, path off: entities 99 files, 1541 passed; game 62 files, 698 passed (both on 5234befa, before the review fixes).

## Running game, low, real map (hosted build, software rendering, 26 Dec)
- One minute of play, 24 scans, 37 people: 14.8 million posed edges, none over the limit (longest 40 cm more than at rest). The same
  after a hit (33 cm), with an officer (35 cm) and after bodies were changed (23 cm). No page errors.
- Car in and out, a vault, a knock-down, an officer out of a patrol car on his own (Male_Adult_12): worked. 4 bodies changed and
  freed while playing. The Copy button copied the text. After a run that "never closed" the next start had our own people.
- NOT checked: a shopkeeper in a room (the script stops the loop that fills rooms); outfit change (it reloads the page in the game;
  only the unit test for one body per player covers it); medium and high; phone in the browser beyond the cost boot.
- Folders, path off: sim 23 files, 272 passed, 7 skipped, 2 todo (same commit as entities and game).

## Cost, same start and crowd seed, one boot each (software rendering; step times taken on a busy box, drawing left out)
| tier | path | draws | triangles | script heap MB | people pictures MB | longest step ms |
|---|---|---|---|---|---|---|
| low (500k, 220) | off | 195 | 356,177 | 518 | not measured | 221 |
| low | on | 204 | 435,040 | 563 | 44 | 214 |
| phone (300k, 150) | off | 77 | 282,259 | 331 | not measured | 46 |
| phone | on | 79 | 278,909 | 366 | 26 worn, 37 held | 52 |
| medium, high | | not measured | | | medium about 140 by estimate | |

## Pictures (`docs/swarm/teams/sheets/`)
`rp-final-street-new.jpg` and `-old.jpg` (DeKalb at Throop, low tier, same camera; the two boots' crowds differ: about 8 in view
against 3), `rp-final-low-checks.jpg`, `rp-final-officer.jpg`.

## Verdict
low: technically ready, after the owner has seen the street picture. phone: budgets fine, heap +35 to 50 MB, needs his own phone first
(`?rocket=1&debug=mem`). medium: not ready (never booted with this path). high: not checked.
