# FRIENDS4 (seat Ilse Marchetti): more of the two friends (31 Dec 2026)

STATUS (about 18:00 UTC): all six parts are WRITTEN and compile; unit tests of this seat pass (10); pictures from the running game are being
taken. Not committed by this seat, nothing heard, nothing played by hand. See "Not done / not verified" before trusting any of it.

## What is in
1. LOS FIESTA'S DAYS (`src/game/npc/friendsLooks.ts`): one body, `losLook(day)` picks moustache or clean (about half), track suit or the
   BLACK outfit (about 4 days in 10), grey cap (about a third). Day 0 of a save is the look he signed off (moustache, track suit, no cap).
   The night out wears the day it started on (`lookDay`). He changes only where nobody is looking (as McBibbims).
   - Pictures laid over the baked one: `cameo/losfiesta/losfiesta_male.clean.webp` (1,378 bytes; low 2,048) and `.black.webp` (23,138; low 26,398),
     listed as `looks` in `index.json`. The bake makes them: `pictures.looks` in `scripts/rocketbox-losfiesta.mjs` (the head is painted twice, the
     body twice); `scripts/rocketbox-bake.mjs` writes any number of such pictures. The glb files came out byte-identical, so they and the `hold`
     fields were NOT replaced and the hand-fit test did not need to run.
   - The cap: built in code from his own head (crown, bill, button; under 250 triangles, one more draw), plain grey, no lettering; it rides the head joint.
   - The spec's id carries the look (`cameo-losfiesta-cbkh`: c clean, b black, k cap, h heavy); phones and "Classic" bodies are dressed from the same spec.
   - Shared files touched (small): `src/entities/models/cameoOutfit.ts` (`loadOutfit` also reads `looks`; a neutral table `cameoLooks`),
     `src/entities/models/rocketNamed.ts` (one line calls `cameoLooks[body name]` after the joints are bound).
2. HEAVIER DAYS: from day 10 of a save, about 4 days in 10 (`HEAVY_FROM`). No second body and no morph in the file: the same skin moved in
   place (`heavyDelta`: belly about 4 cm, sides, seat, cheeks, under the chin, neck), zero bytes. No line mentions it (a test checks the words).
3. WHAT HE DOES (`losWhere`): by a stoop 10 to 11, outside the arcade 15 to 16, by the taco truck 18 to 19:30 (he eats a taco: `friendsMoves.ts`),
   arms folded where he waits. In The Wax Museum, once the player has watched him dig for 22 s, he takes a record to the counter, says a line,
   and leaves by the door with a paper bag (`BUY_WAY`, once a day). `friends.soldBack(day)` gives an index three days after a purchase for the
   shop's "Los sold these back" crate: THE CRATE ITSELF IS NOT BUILT (the shop's sleeves are seat POSTERS'). 30 more talk lines (38 in all).
4. KARATE (`friendsMoves.ts`): `KARATE.stance/punch/block/kick`, hand-keyed. Shown only as a rare idle (`Friends.kata`: at a post, player 9 to 45 m
   away, nobody within 5 m). To call from a fight: `friends.karate('punch')` holds a move (null lets go), `friends.startKata()` plays the idle,
   or `karate(model, holdHand, pos, groundY, heading, KARATE.kick, weight)` on any figure after its own pose.
5. BERSERKER'S SHOUT: `SHOUT.text` "VAGINE!" as a caption, one to three in a row, 45 to 120 s apart, walking and pulling the cart; `SHOUT.said`
   ("VAJ-een") is there for a voice. Nothing answers it. Not while another job runs.
6. THE DROP OFF (`friendsDropOff.ts`): out with the cart, at most once a day, he walks up, asks, runs (3.5 m/s) south down east Throop with the
   cart yelling, over the next cross street (he still waits for cars) to z 103. Player within 16 m there: three boxes by the cart, walking up to it
   starts the job "Drop Off" (pick up, carry to the stoop, three times; $15). Otherwise he is taken away unseen, or walks back.

## Not done / not verified
- see the end of this file once pictures are in.

## main.ts lines for the lead
None needed: everything hangs off `Friends` (loader.ts already makes it).
