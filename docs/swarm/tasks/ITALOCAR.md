# ITALOCAR: the owner's own car (ITALO plates). Seat: Marta Quinlan, 31 Dec

His words: "i want this car with the ITALO Plates in the game." Description: MEMORY.md, 31 Dec about 17:20 UTC.

## Built
- One car, `VehicleSpec.body: 'italo'` (not a new VehicleType). Size 4.2 x 1.66 x 1.36 real, through `packSize`: 4.45 x 1.78 x 1.32 m.
- Body: the open model he voted up as "Eighties sedan" (Fairheaven LT '80, CC BY 4.0, `public/opencar/fairheaven80.bin`). The lead passed on the
  vote; a lofted body was built first and looked worse (flat slab nose and tail). Added in code (`src/entities/models/carItalo.ts`): dark
  bumpers, black tail panel, amber over red lamps with a clear strip, heater lines, boot lock, one tailpipe, plate ITALO front and rear,
  the invented maker's word VELLORA, a tape deck with a cassette half out, steel wheels, warm grey paint with a dull clear coat.
- Hook: `customCars` in `carModel.ts`; `CarLod.ts` gives it its own far model.
- World: `src/game/npc/friendsCar.ts` (friends' chunk only). Waits on Throop by Coyotto (z 145), at The Wax Museum while Los is in it, on
  Kosciuszko by the club on his nights. Moves and is made good only out of sight; stays where you leave it until the next day. Line on
  first entry per page load: "ITALO: Los Fiesta's ride. Bring it back in one piece."
- `VITE_FRIENDS=0` and the single file: no trace (`scripts/dev/cameo-check.mjs`, which now also looks for VELLORA). No `main.ts` lines.

## Numbers
- Near 11.5k triangles, 5 draws (our sedan 6.8k, 6 draws). Far and phone level 4.3k (sedan 3.7k).
- Single file 10,970,887 bytes (of 12,000,000) with the other seats' work in the tree.

## Pictures
`scripts/dev/italo-shoot.mjs` (needs a hosted build, `--dist`). The page sometimes crashes for memory when other seats run: use `--only`.

## Checks (31 Dec)
tsc clean. Car, parked and UI tests with italo.test.ts: 940 passed, 1 skipped. Whole `tests/unit/entities` passed earlier (before the move to the
open model). cameo-check: all eight ok. `tests/unit/game/npc`: 120 pass, 3 fail in friends4.test.ts and crowd.test.ts (other seats' work in
progress; those tests never make this car). Seen in the running game: each place, night lamps, door opening, driven 5 m with the line said.

## Weak / not verified
- In full sun the grey reads light (silver). The inside and cassette were not seen close. Loading a save made while sitting in it gives an
  ordinary old sedan (the save keeps only the type). The line is said again after a reload. Grid map: no car (no friends there).
- Never driven by hand; no phone or real graphics card.
