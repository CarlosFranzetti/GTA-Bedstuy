# MCBIBBIMS4 (seat Imani Castellanos): the cameo finished (26 Dec 2026)

He goes by "McBibbims". STATUS: done, committed in this branch, for the lead's full check.

## The switch
On in hosted and native builds; `VITE_MCBIBBIMS=0` leaves him out; the single file never has him (`src/entities/models/cameoOn.ts`,
spelled out again in `src/game/npc/loader.ts` so the chunk is dropped). His files are in `cameo/rocket/`, added by `vite.config.ts`
(`cameoPeople`). Proof: `node scripts/dev/cameo-check.mjs` (hosted 9 files with him; `=0` none of 696; single file none of 456).

## Look (sheet page `scripts/dev/mcbibbims-sheet.html`, software drawing)
- Goatee, moustache and hair near black and dense; hat a lighter sand tan; face, coat shape and build as approved.
- Grey under the hem in a stride was grazing sheen on the coat's outer cloth, not the lining: the cameo's sewn coat now takes little
  sheen (`rocketLooks.ts`). Ridge at the back of the hair: the knitted cap's rim, drawn in (`rocketbox-mcbibbims.mjs`).

## Errand
A poster (the flyer's own picture) goes up on the wall behind each spot and comes down at 10 a.m. Spots are picked so there is wall
behind and open pavement in front. A car bearing on him: he steps off its line first (`lookOut`).

## Play-through (`scripts/dev/mcbibbims-play.mjs`, hosted build, low, real F, G and W keys)
Greeted, flyer in the bag, errand offered and taken, three posters, $40; a fist and two car passes, never hurt; posters there at
9.9 and gone at 10.05; a second errand failed at 4 a.m.; host at the door at sunrise. No page errors. Pictures `mcbibbims4-*.jpg`.

## Weak or not looked at
- Software drawing only; medium, high, a phone and a real graphics card not looked at. Phones on the grid map never see him.
- The trousers still poke through the back of the coat at one point of the stride. Our own body ("Classic", phones) is a poor likeness.
- A car test passes on the pavement at up to about 35 km/h; faster cars and drivers that brake or turn are not tried.
- From reading the code (not tried): the "Mission passed" banner cannot show for any job, since `complete()` sets the HUD to idle and
  the HUD waits for complete. Not his; not changed.
