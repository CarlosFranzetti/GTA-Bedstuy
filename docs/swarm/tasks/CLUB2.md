# CLUB2 (seat Teo Marsh): club crowd, bartender, the print (28 Dec)

Status: DONE, not committed by this seat, not deployed. Seen with software drawing, real map, low and medium; no real graphics card or phone.

## What
- Floor and couches, realistic people on (low, medium, high): `entities/models/rocketClub.ts` through the hook `world/interiors/clubFolk.ts`,
  started by `rocketStock` (never on a phone). 10 on the floor and 2 by the couches: CROWD2's five painted bodies plus loaded crowd bodies,
  each in its own colour, put in one a frame on entering, taken out on leaving. A painted body not there after 6 s: a crowd body stands in.
  Close skin only within 2.2 m, no shadow pass.
- Classic and phones: our own bodies, twelve outfits (`nightOut` in rooms.ts). Phone not looked at.
- New dance for the floor (`clubDance`): the old one swung the arms backwards. `danceFigure` is unchanged (DJ, venue rooms).
- Bartender behind the counter: counter 0.4 m further from the wall, its collider now 1.7 wide. Spots unchanged.
- Print: pause menu, STATS, row "Golden Hour print" while the item is held (`ui/bagItems.ts`, `holdUpPrint` in friendsPhoto.ts).
  The stored copy is now 384x240 (was 160x100; old saves keep the small one). There was no list of the bag anywhere before.

## Measured (stepped by hand, same views, whole frame)
| | before draws / tris | after |
| medium | 65-70 / 129k-146k | 57-62 / 94k-121k |
| low | 58-63 / 90k-100k | 49-54 / 62k-77k |
| low, Classic | | 53-58 / 85k-101k |
Entering: the only room update over 40 ms was the room's own build (about 0.4 s here); half the arrivals happen in unmeasured steps.
Ten visits (medium): geometries 577 to 586, textures 443 to 447, programs 147 to 156 (CLUBROOM saw similar growth before).
tsc clean. Tests: ui 517 (+1 new menu-bag), interiors and clubroom 62, game/npc 82, rocket-stock 10.

## Sheets
`docs/swarm/teams/sheets/club2-floor.jpg`, `club2-bar.jpg`, `club2-print.jpg`. Tools: `scripts/dev/club-shoot.mjs`, `print-shoot.mjs`.

## Weak
- On low, one of the twelve places stayed empty (the stock had no spare body).
- Dressed bodies not yet fetched appear a few seconds after the player does.
- Motion seen only as stills. The DJ's and bartender's colours are the loaded body's own.

Lead, 28 Dec: DJ Sloth stood sunk in the stage with his arms turned backwards (so did the simple-body dancers): on the stage now, hands at the decks, seen on low.
