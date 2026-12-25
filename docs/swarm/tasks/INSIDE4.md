# INSIDE4: DeKale Market and Petiski Brasiski inside, and the player sits (Tomas Reyl, 25 Dec)

Status: done and played in the hosted build (`?map=real`, medium and phone). No `src/main.ts` change needed.

## What is there
- `shops/dekale.ts` (room at 3600, 3640; 11 x 13 m): produce islands of crates, bulk bins, kombucha wall, cheese and juice counter,
  till with cashier. Food: green juice $13, cheese board $16, kombucha $9. Talk: cashier, cheesemonger, shopper (three lines each).
- `shops/petiski.ts` (3600, 3720; 5.6 x 8.6 m): tiled walls, counter with heated case, four stools (two regulars sitting; on the phone tier one, and DeKale has no shopper),
  TV with invented clubs and a moving ball, plants, bunting. Food: pao de queijo $4, coxinha $5, guarana $3. Talk: Dona Cida, Nando, Bia.
- Sitting: `core/PlayerSeat.ts`, `entities/models/sitPose.ts` (moved out of ShopKit), `seat` on a spot (home couch, roof chair).
  `Player.updateSeat` only moves the figure inside `object3D`; the body, colliders, camera and saves do not change. F, a move key, a
  swing, leaving, or being moved 2.5 m or more gets him up. No other seats use it yet (church pews, the club couch).

## Measured
- Rooms' own meshes: DeKale 7.8k triangles, 3 draws; Petiski 3.2k, 4 draws (people aside).
- Whole frame: medium 34 to 39 draws (39k to 87k triangles), phone 14 to 19 draws (14k to 66k).
- Walk from the sidewalk to each door: found (flood over the colliders). Every spot reachable from the spawn (test).
- Single file 11,201,174 bytes (+1,423 on 11,199,751); the rooms' text is not in it. tsc clean.
- Tests, one worker: core 278, game 687, world 1200, entities 1337 passed (the usual skips).
- Pictures: `docs/swarm/teams/sheets/inside4-1.jpg`. Tool: `scripts/dev/inside4-shoot.mjs` (`--only dekale|petiski|seats`).

## Not verified
Hands on keys, a gamepad or touch, a real phone, high tier, night, anything heard. The blob shadow stays where the body is while
he sits (not visible as a fault in the pictures). Sim folder: only tutorial-sim and police-scenario were run.

## Lead's check (25 Dec)
- Sheet looked at, `Player.updateSeat` read line by line: only the drawn figure moves; body, camera and saves stay where they were.
- Played in the built game, medium (`scripts/dev/seat-check.mjs`): F sits and F stands up; a knock-down, a teleport to the street and leaving by the door each
  bring the figure back to its feet with no offset left, and it walks normally after. The swing key does nothing while seated (no fighting indoors). No page errors.
