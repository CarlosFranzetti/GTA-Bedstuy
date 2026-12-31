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

## Seen in the running game (31 Dec, low setting, real map, software drawing, canvas hidden; `scripts/dev/friends4-shoot.mjs`; no page errors in four runs)
- `docs/swarm/teams/sheets/friends4-looks.jpg`: the eight combinations by the stoop. The moustache goes and comes, the black outfit reads as black with a
  zip and a chain (the hood is only a shape painted on the back: not seen from behind), white trainers kept. THE CAP took four tries; the final shape (seen in four frames) reads as a plain grey
  baseball cap, a little boxy, hair at the sides, no flecks. Two frames of the sheet ("clean, cap" and "black, cap") still show the third shape, which
  read as a hard hat: they are labelled.
- `friends4-doing.jpg`: by the taco truck (from behind: the taco itself is not seen), at the counter with the record held out, to the door with the
  paper bag, a normal day and a heavier day side by side (a modest belly, seen from the side; from the front he is a little fuller), the second cap.
  Karate: `friends4-karate.jpg` (stance, punch, block, kick all read at street distance; the feet are not planted).
- `friends4-berserker.jpg`: pulling the cart (the caption is not in a canvas picture: the log of that run has "Berserker: VAGINE!" twice in a row); he
  asks; he runs over the cross street with the cart; three boxes by the cart at the door; two at the door; three at the door.
  The log of that run: job started on walking up to the cart, six steps done by standing at the cart and the door in turn, "Fast. I counted. Three.",
  money 120 to 135. In the shop: both lines said, he left, `tally.bought` 1.
- Where he stops is a SHOP FRONT with a mat (z 103, east Throop), not a stoop: the words were changed to "the door".
- Standing where he loiters his hands go to his hips (meant as thumbs in pockets; folded arms were tried and read as a gesture).

## Measured
- Bytes added to what loads: `clean` 1,378 (low 2,048), `black` 23,138 (low 26,398); index rows +166 bytes each. The cap, the heavier shape, the taco,
  the bag and the boxes are built in code. Nothing is in the single file (friends are hosted and native only).
- A frame with the cap: +1 draw, under 250 triangles. A day with an overlay: one more atlas-sized texture on the card while he is about.

## Tests (31 Dec)
- tsc clean. `tests/unit/game/npc/friends4.test.ts` (10, new), `friends.test.ts`, `friends-inside.test.ts`: 31 pass together on the final code.
- The whole `tests/unit/game/npc` folder was run twice BEFORE the last small changes: all pass but `crowd.test.ts` "outside COYOTTO ... fills on a Friday
  night" (expects 2 pieces in Coyotto's front, finds 3: another seat's front, not touched here). `tests/unit/entities`: 1653 pass, 5 skipped.
- Changed expectation (hours, not behaviour): `friends-inside.test.ts` hour 15 was 'walk', is 'arcade' (16 is 'walk').
- `scripts/dev/cameo-check.mjs`: exit 0 on four builds. BUT it passed while a slip of mine in `vite.config.ts` had stopped the build copying ANY
  cameo file (a comment set in the middle of a line; in the tree for about an hour, in work-in-progress saves only). Fixed; a hosted build was then listed:
  all nine cameo files and the four new pictures are there. The check looks for names in text and file names and found enough elsewhere: it should
  also demand the .glb files when the switch is on.

## Not done / not verified
- The "Los sold these back" crate is not built (`friends.soldBack(day)` is ready for the shop's seat). Purchases and the weekday are not saved.
- He stands by the stoop, does not sit or lean on anything; by Coyotto he stands as before with the new hands. Nothing checks walls for the posts
  by the arcade (not seen in a picture) or the stoop (seen: clear).
- The taco in his hand was not seen (shot from behind). The idle kata was started by hand for the picture, never seen starting by itself.
- The black outfit's hood and the heavier face were not looked at closely. The heavier shape on phones/"Classic" is only the 'stocky' build of our own body.
- Changing looks while he is in view never happens by design (a test drives McBibbims' version of this; his own was not watched).
- A pop of the look is possible if the street body and the room body of two different days exist at once (they share one skin): not seen, not tried.
- The drop-off: only the forced start was run in the game; the once-a-day chance was run in unit tests with stand-ins. The door is a shop front.
  With the cart at a run nothing was checked against trees or people in the way (people are pushed aside unhurt, as before).
- Medium and high settings, a real graphics card, a phone: not run. Nothing heard. Nothing played by hand.

## main.ts lines for the lead
None needed: everything hangs off `Friends` (loader.ts already makes it).
