# ROOMS2: WAX DELI and the home room, and people who sit (Nadia Ferro, 25 Dec)

Status: DONE (seat). No `src/main.ts` change needed.

## What is there
- WAX DELI (`shops/deli.ts`): deli front (cold case with the cat, coffee and rolls, drinks cooler, lucky-number posters), a
  waist-high shelf with a bead curtain, the record room (six crates with dividers, 18 sleeves on rails, worn rug, two lamps),
  counter with Odette, listening post with two decks and headphones. Sleeve titles: the game's own records plus four invented.
- Home (`shops/home.ts`): decks over record crates, speakers, record shelf, couch, unmade bed, kitchenette and fridge,
  radiator, plants, laundry on a chair, posters, door wall. The window is its own mesh and follows the hour (day, dusk,
  night with lit windows across the street); the room's light tints with it. No name, number or address.
- Both use `ShopKit` and have a room camera; both work on the grid map and are in the single file. Same sizes, origins,
  spot ids, places and reaches (pinned in `tests/unit/world/rooms2-interiors.test.ts`, with a walk-to-every-spot test).
- `ShopKit.sit(rng, x, z, heading, seatY, asleep)`: a held sit pose, set once. Three in the church pews (two on phone), the
  sleeper in the laundry, the man waiting in the takeout. No skirts or long coats on sitters.
- Laundry light: pools under the tubes, shade between, warm spill off the dryers.
- The PLAYER does not sit: the rooms have no handle on his animation, and a held pose needs a way out when he moves. Left.

## Measured (hosted build, headless)
- Whole frame, medium: deli 34 to 38 draws, 37k to 84k triangles (before: up to 62 draws, 84k); home 32 to 40 draws,
  27k to 78k (before: up to 59). Phone: deli 14 to 18 draws, 17k to 64k; home 13 to 26, 13k to 61k. Most triangles are
  people; each room's own meshes are under 12k (test).
- First entry of the deli builds the room behind the black screen: 0.56 to 1.14 s here (before 1.7 s). Some F presses show a
  0.26 to 0.6 s frame afterwards on medium, in the build before this work too (couch, window, decks); cause not looked into.
- Single file 11,199,751 bytes (+34.8 kB on 11,164,923).
- Tests (`--maxWorkers=1`): core 278, ui 498, world 1192 (6 skipped), game 687 (7 skipped), entities 1337 (4 skipped);
  the cat was reshaped after those runs, then tsc and the three interior test files again (23). `tsc` clean.

## Played with F (real map, medium and phone)
Deli: enter, bins (bought a $14 record), counter, owner, listen, leave. Home: enter, decks (DJ screen opens and closes),
couch, window, leave. Grid map (medium): the same, both rooms. Laundry, takeout, church replayed with `inside3-shoot.mjs`.
Tool: `scripts/dev/rooms2-shoot.mjs <out> --dist <hostedDist> [--q phone] [--map grid]`. Sheet: `docs/swarm/teams/sheets/rooms2-1.jpg`.

## Not verified
Anything heard; hands on keys; a real phone or graphics card; low and high tiers; the single file opened and played; a
mission that runs through either room; boot check and release check.

## Lead's check (25 Dec)
- Sheet looked at, room code read, no `src/main.ts` change. The release check result is in MEMORY.md.
- THE LONG FRAMES ARE NOT THE GAME'S. Named with `scripts/dev/slow-steps.mjs`: `traffic.addPed`, 340 to 515 ms, nine times in 1,500 double steps. A newcomer
  with a look nobody has made yet was built whole, because `stopLoop()` also stops the people forge (`pedForge.ts`), which `src/main.ts` drives from the frame
  loop. With `peopleForge.enable(true); peopleForge.step(1.5)` once a frame, as in play: no step over 60 ms in the same run (9 looks made in slices, longest slice 59 ms).
  Any tool that calls `stopLoop()` and measures time must do the same.
