# STREET2 (seat Priya Nandakumar): Coyotto's corner (31 Dec 2026)

STATUS: built, seen in the running game (hosted build, real map, low and medium, software drawing). Not committed, not played by hand,
not heard, no phone, high tier or real graphics card. No main.ts change needed.

## What
- **Taco truck** (`game/npc/tacoTruck.ts`, `tacoSpot.ts`): always there, Throop's east kerb beside Coyotto's north half (x 4.78, z 134.2;
  z 131 to 137.4), north of the awning and clear of the photo shoot's cart route and spot (tested by geometry). Lamps, neon and menu lit
  18 to 4; off by day; 4 to 7 shutter down, cook hidden, "asleep on my feet" note, nothing sold. One mesh now (was four). No queue on low
  and phones. `TACO_TRUCK_NAME` unchanged. Flap line "HASTA LAS 4" became "CASI SIEMPRE". Street litter keep-clear moved with it.
- **Augie** (`game/npc/asker.ts`, `askerLines.ts`; `VITE_TACO` and `VITE_CROWD` both on): waits by the forecourt, walks up, "Sorry to bother
  you" (18 openings), buttons "1 Give $1" / "F I don't have money" (pad B gives, action button refuses, phones tap). Refused (11 lines): he
  tries somebody else, then asks you again. Given: thanks, wanders off about a minute; counted as `crowd-gave:augie`. Keeps to z 131 to 157 of
  the pavement, 1.8 m off the door, stops for a job, a car, and from 4 to 5. Hit: nothing to take, neighbours shout. Unanswered after 10 s
  counts as no money. The bar's overheard talk waits while he speaks (`Crowd.hush`).
- **Neon** (`crowd/coyottoFront.ts`): our old coyote and mirror ball redrawn as tubes in the small window and the new transom over the door.
  No new draw. The forecourt light is the lamp the crowd already hangs there; no new one.
- **Plumbing**: PRETZEL PLUMBING SUPPLY, "from the people at Pretzel Pipe Shop"; `world/landmarks/pretzelHand.ts` holds the shop's hand
  lettering (moved out of koscArt.ts) and a new pipe-pretzel mark, also put on the shop's own sign.

## Draws (total per frame; before = tree at the start of this seat, both include random people)
| view | low before / after | medium before / after |
|---|---|---|
| front, 13:00 | 245 / 245 | 413 / 404 |
| along, 13:00 | 245 / 254 | 378 / 369 |
| from south, 13:00 | 306 / 301 | 432 / 427 |
| front, 22:00 | 273 / 273 | 434 / 424 |
| along, 22:00 | 324 / 324 | 407 / 401 |
| from south, 22:00 | 329 / 324 | 451 / 448 |
The one rise on low is by day looking along the pavement: the truck and cook were not there by day before.
Alone, with their shadow pass: truck 2 draws 5,068 triangles (model about 2.5k, under the 12k asked; REVIEW8's 30k was mostly cook and
queue), cook 2 / 2,998, Augie 1 / 1,500.

## Checks
- In game: Augie's loop twice and a third ask with a gift; captions and buttons on screen; taco prompt at the window (13:00); one car passed
  in the other lane in two game minutes; no page errors.
- Pictures `docs/swarm/teams/sheets/street2-{truck-day,truck-night,asker,neon,pretzel}.jpg`; `scripts/dev/street2-shoot.mjs` + `street2-extra.mjs`
  (captions need the loop running: `--only caption`).

## Weak
- Berserker's cart and the truck were not seen together in the game (needs the Golden Hour job); his everyday round does not reach there.
- A street bin can stand by the truck's window (a loose prop; it did not block the prompt).
- The traffic light pole still crosses the plumbing banner from straight across.
- Augie's body and Dell's share the same stock of bodies; he has no sitting or walking-off animation beyond walking.
