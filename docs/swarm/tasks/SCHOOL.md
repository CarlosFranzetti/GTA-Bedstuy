# SCHOOL: part of Sparrowhawk Elementary School can be walked into (Odette Marchetti, round 19, 25 Dec)

Status: built and played in the hosted build (`?map=real`, medium and phone). Not committed by this seat. No `src/main.ts` change needed.

## What is there
- `src/world/interiors/school/` (`install`, `lobby`, `gym`, `shell`, `atlas`, `lines`), installed from `roadnet/realWorld.ts` only.
- Door: the main street door on Kosciuszko, world (164.4, 11.8), facing north. Lobby at (3600, 3800), gym at (3600, 3880), `go` spots between.
- Lobby: security desk and log, trophy case, two bulletin boards (six drawings painted in code), 1959 water fountain, lockers, cubbies,
  lost and found, mop bucket, the custodian.
- Gym: stage with a half-painted set, one hoop, scoreboard with one bar stuck on, folding lunch tables, PTA bake sale (brownie $2,
  pound cake $3, coffee $1; all feed), bake sale parent, poll worker (not built on the phone tier), two privacy booths.
- Adults only (the builder takes `adult` and `old` looks only). No fighting indoors (main.ts already blocks combat in rooms).
- `shops/kit.ts`: `person()` takes an optional `want` filter, used so the custodian is not in a suit.

## Measured (software rendering; no frame rates)
- Rooms' own meshes, people aside: lobby 4.4k triangles, 3 draws; gym 4.1k, 3 draws.
- Whole frame: medium 32 to 38 draws (32k to 81k triangles); phone 13 to 18 draws (13k to 61k).
- Single file 11,206,021 bytes (+1,215 on 11,204,806, a shared tree with WAIST mid-work); the school's code and text are not in it.
- tsc clean at the end. Tests, one worker: world 1207, game 687, core 278 passed (the usual skips).
- Walk from across the sidewalk to the door: found (flood over the game's colliders). F in, every spot used, both ways, F out to (164.4, 9.9).
- Sheet: `docs/swarm/teams/sheets/school-1.jpg`. Tool: `scripts/dev/school-shoot.mjs`. Test: `tests/unit/world/school-interiors.test.ts`.

## Not verified
Hands on keys, gamepad or touch, a real phone, high tier, night, anything heard. After the last pictures the trophy plates were made
a little thinner and the scoreboard's "PERIOD" nudged: not photographed again. The room is open at any hour (the sign says weekend).
The street front has no new sign: the prompt is how a player finds it.

## Lead's check (25 Dec)
- Sheet looked at, all signs and lines read: no children in it and none of the jokes are about them. Goes out with WAIST in round 19.
