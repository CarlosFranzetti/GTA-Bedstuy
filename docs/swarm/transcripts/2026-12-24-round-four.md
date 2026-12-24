# 24 December 2026: round four of the Christmas wave, in plain English

Round three is live (`3b83a0cb`). The lead opened round four at 21:10 UTC with four seats: STOPS2 (the stops that are left), BODY9 (hair, scarves, straps and fists), FRONTS (the home door and a Troop Deli front) and RESEARCH4 (the first ten minutes of a new game). This file follows their channel posts and notes up to the lead's last entry at 22:50 UTC. The first release check on the round failed. The lead fixed both causes. The notes do not record a second clean run.

Nobody on the team can hear sound or play with their hands. Every number below is a count, a test or a software picture, taken on a loaded box. Nothing was seen on a real graphics card or a real phone. Round four went live at 22:59 UTC (`f9130219`).

## STOPS2: the stops that are left (Marek)

Marek started at 21:07 on the stops that remained after round three. A building lot's shadow bake took a whole frame. It now checks only the parts that can reach each cell, and the output is the same bytes. Furniture tiles build in slices. A new look for a person is built in slices while the player drives, and a stand-in of the same group, sex and age shows until it is ready. Car types are now made on the title screen and in the pause menu, because in play they caused a hitch about every second.

Measured:
- Same 741 m drive, 2,224 frames, medium, the player not waiting on the title. Worst frame 185 medians before, 26 after. Frames over 30 medians 16 before, 0 after. Frames where a newcomer's look was built in their frame 13 before, 0 after.
- Worst building step 40 medians before, 12.8 after. Worst furniture step 15.4 medians after round three's fix, 1.1 now.
- Tests: world 1,156 passed, 5 skipped. The entities folder had one failure in one run, from a test that still called the old bake. It was a stand-in, not a loosened check.

Changed:
- New `pedForge.ts` and `carWarm.ts`, plus edits to the building, skin, street and save panel files. The main-file lines are in `docs/swarm/tasks/STOPS2-main.diff`. The lead put those lines in later.

Not checked:
- Tier high, which crashed the probe page on this box. The grid map, the phone tier, a real graphics card, texture uploads.
- The hair of a new close-up look still stops for 14 to 26 medians. That code belongs to the BODY9 seat, so it was not cut here.
- Found, not fixed: a police car arriving (13 medians) and a car's dent rebuild after a crash.

## BODY9: hair, scarves, straps and fists (Nadia Voss)

Nadia started at 21:07. Long hair sank into the jacket in every pose but the untouched one: its weights followed height alone, while the skin under it shares weight with the head, chest and arms. Hair and scarves now follow the skin beneath them. Vest armholes have a soft edge, backpack straps run over the shoulder and under the arm, and the marks behind the ears are healed at load. The mid level has the same mitten fists as the close one. Track trousers lost their pale specks.

Measured:
- Drift of a point near the body from the skin it lies by, 95th percentile over idle, walk, run and head turns: 44 to 144 mm before, 5 to 13 mm now.
- In the game, medium, look wh-1: 336 to 354 draws, 0.82 million triangles. Phone tier, pistol, bat and fists: 93 to 94 draws, 0.29 million triangles. No page errors.
- Entities: 1,299 passed, two red. Both were repaired and the files re-run green; the whole folder was not run again after that. Textures: 427 passed.

Changed:
- `pedPiecesKit.ts`, `pedHairPieces.ts`, `pedGear.ts`, `pedPaintShade.ts`, `pedPaintCloth.ts`, `pedUvFix.ts` (new), `pedHands.ts`. Sheet: `docs/swarm/teams/sheets/body9-1.jpg`.

Not checked:
- Still wrong, seen in the harness: two specks of jacket in the hair of two people, a messenger strap showing through hair, a loc tip or two in the front of the shoulder, durag tails in a run, tote straps in pieces, and a small step beside the neck on some strong builds.

## FRONTS: the home door and the Troop Deli front (Imani Castellanos)

Imani started at 21:07. The orange wedge at the home door was two faces on one plane, so they fought. The WAX DELI and club doors had the same fault. Seven weapon pickups lay in the first view and near the deli and the laundromat. The home door is now one stone surround with one small sign. Troop Deli has a real shopfront on the side wall of the DeKalb corner building. Pickups that would lie in a quiet spot move to the next house or are left out.

Measured:
- First view, low, real map: 496,850 triangles and 248 draws before, 497,542 and 238 after. The budget is 220, so it is still over.
- Medium, first view: 426 draws before, 379 after, with other seats' work in the second build too.
- Pickups within 70 m of the start, the deli or the laundromat: 7 before, 1 after.
- Single-file build with the whole tree: 11,135,633 bytes.
- Tests: world 1,154 passed, 5 skipped. Game 684 passed, 7 skipped.

Changed:
- `src/world/interiors/homeDoor.ts` (new), `Interiors.ts`, `landmarks7.ts`, `buildDekalb.ts`, `pickups.ts`. Sheet: `docs/swarm/teams/sheets/fronts-1.jpg`.

Not checked:
- Hands on keys, the high tier, a phone, the bodega mission played from start to end. The yellow beam in the first view is a mission marker, not a pickup, and was left alone. A street tree hides part of the deli board from straight across the road.

## RESEARCH4: the first ten minutes (Nora Quill)

Nora started at 21:07 on research only, and had her report written by 21:09. Nothing was played and no code changed. Her main find: across three games and over 45,000 players, tutorials raised play time by up to 29 percent in the most complex of the three, and did not significantly help the two simpler ones. Those were small web games, not open worlds like ours, so the finding is a hint, not proof.

Measured:
- Thirteen findings, eight ranked suggestions, each with a source and how sure she is.
- Nothing in the report is a measurement of our game.

Changed:
- Only the report and her task note. No file in `src/` changed.

Not checked:
- Load time, download size, how long our tutorial takes to finish, and where players give up. She found no study of skippable intros or of when to stage a first chase.

## The first release check (the lead)

The lead's 22:50 entry says the first release check on round four, on `c0ec095f`, was not clean, for two reasons.

Measured:
- Vite 8.4.6 refuses a second preview of the same project. Our boot checks run two at a time, so they clashed.
- The bench for simulation timing had a worst step of 133 ms against a limit of 120. The live commit gives 104 to 150 on this box, so the number is not new. It comes from the car dent rebuild after a crash.

Changed:
- Every script now passes Vite's own switch that skips the lock. The ports differ.
- `src/entities/models/carDamage.ts` skips panels away from the hit and works each shared corner out once. The vertices match, bit for bit apart from the sign of zero, checked on six car types with one and two hits. A warm rebuild takes about 14 to 20 ms, against 45 to 75 before. The bench's worst step is now 58 to 82.
- The lead also ran `npm audit fix` in the root, for build tools only. It moved vite to 8.4.6. The `native/` folder was not touched.

Not checked:
- The second release check, on the fixed tree, was clean. Whether the game feels smoother on the owner's Mac is still not known.

## What is live and what is not

Live is `f9130219`, round four. The second release check came back clean and the lead deployed that exact version, then looked for the new code in the live files.

Not done: the hair of new close-up looks, the wrong hair and strap cases above, the police arrival, and the trouser taper and waist work (BODY4).

Not checked: any real graphics card, tier high, a real phone, a mouse or pad in hand, anything heard.

## Waiting on the owner

- A yes or no to a shorter tutorial. The research suggests cutting the walk-through to what the first job needs.
- Whether the first job should come in minute one, and whether to keep the waiting joke at the start of Bodega Run.
- Whether we may count how far new players get (load, start, opening skipped, first job taken and passed). The count would use no identifiers.
- Whether the police should arrive in a new player's first ten minutes.
- Votes on the review deck and the radio page. These hours record none.
