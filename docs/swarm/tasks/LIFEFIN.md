# LIFEFIN: finishing street life (Nadia Brooks, 26 Dec)

STATUS (09:05 UTC): switch stays OFF. NOT ready to turn on: the ten minute play run never finished in a browser (page died, box short of memory, no off-run to compare).

## Done
- Vendor's table: cloth, crate of records with a disc, book stacks, two lamps, sunglasses (still the one props mesh; about 1,100 triangles, counted by hand).
- Bus stop: pole with an invented sign (no lettering) at the city's stops within 70 m (up to 3, about 300 triangles each); two or three wait, looking up the road.
- "Not My Phone" could be impossible in time (claimants up to 115 m apart, red test): the three now stand within 65 m.
- Sheet `teams/sheets/npcmind-2.jpg` (panels 1 to 4 are NPCMIND's earlier pictures).

## Tests (switch on = VITE_NPCLIFE=1)
- game: on and off 697 pass, 1 fail (phone job), fixed afterwards; npcmind-jobs alone 8 of 8 (one new). The whole folder was not re-run after the fix.
- sim: on and off pass. entities: on passes; off stopped unfinished (traffic and pedestrian files pass on and off, 79 of 79).

## Cost (node, no drawing, real streets, seed 21, 600 steps after 2 minutes, box load about 25, so noisy)
| | median ms off / on | worst ms off / on | stuck off / on |
|---|---|---|---|
| full | 0.76 / 1.12 | 149 (first run warm-up) / 25.5 | 0 / 0 |
| lite (phone) | 0.90 / 0.86 | 11.9 / 17.7 | 0 / 0 |
Draws and triangles: NOT MEASURED. Tool ready: `scripts/dev/npcmind-cost.mjs`.

## Play (`scripts/dev/npcmind-play.mjs`, browser, ?npclife=1)
- Seen: F enters a car and leaves it; talk answers with a caption and they walk on; F takes the home door; no page errors.
- Not seen in a browser: a job done, failed, ignored, saved (node tests cover done, failed, withdrawn, save). Door blocking count not reached. Stoop group picture: none. ?rocket=1: run timed out with no picture, no error recorded.

## To turn on for hosted builds (not applied)
In `src/game/npc/index.ts` replace the `NPC_LIFE_ON` line with the two lines in NPCMIND.md, "On by default".
