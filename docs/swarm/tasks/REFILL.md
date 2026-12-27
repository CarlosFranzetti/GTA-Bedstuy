# REFILL (seat Ida Moreno, 27 Dec)

STATUS: fault fixed (commit 63186f05, can go out alone); company done, behind `PEDS_TOGETHER` (src/game/company.ts).
One test red: `npc/npcmind-jobs` "nobody under age is cast, and a job left alone is withdrawn" (see below).

## The fault
`TrafficSystem` never recycled or removed anybody walking in a group (`isFree` false for leader and followers). `formGroups` puts about
half the opening crowd in groups, so whoever the player left was gone for good; when the hour then lowered the target, the loners were
removed and only the far groups were left: nobody near, never refilled. Reproduced headless on the real map: n 18, near 0, all 18 far.
Fix: a group is one unit; it is recycled whole (and walks on together) and thinned follower first. Proof:
`tests/unit/game/crowd-refill.test.ts` (jump, fast drive, falling hour), 3 red before, 3 green after.
A player meets it by any way of moving: driving, the train, on foot, hospital, jail, a mission or a load that moves them.
Not by entering rooms (main.ts feeds the crowd the door position). Not by script points off the map (no pavement there).

Seen on the way, not fixed: `TrafficSystem.facing` is never set in the game (main passes `player.body.pos` itself, so the movement
reads 0), so the "appear behind the player at 28 to 62 m" half of `spawnAllowed` only works when a building is in the way.

## Company
`src/game/company.ts`: share by hour (0.22 morning, 0.3 day, 0.42 evening), who with whom. Neighbours: women together, men together
or with boys; a neighbour dealt alone is given company 3 times in 4; a child dealt alone gets a grown-up. `Pedestrian`: one pace,
beside, fall in behind where there is no room, stop together now and then, a nod on the way. No twin bodies in one company.
Headless, 12 seeds, 15:00, north of Myrtle: neighbours with another within 2 m 0.24 before, 0.68 after; three together in some.
Company share at 18:00 0.40, 19:00 0.40, 15:00 0.29 (old crowd: 0.54 at first, then all alone after any move).
`NpcLife`: a person leaves their company on an errand far less often (0.08, was 0.35).

## The red test
It passes alone and failed in file order (no job offered in 260 s): the earlier tests leave the crowd's draw history, and in this one
the cast person waits out long kerb signals or is in a chat until casting (80 s) gives up, three jobs running. Seeds and marks untouched.
First offers on 12 fresh streets (seeds 21..32): 49 to 150 s with company, 47 to 182 s without.

## Checks
tsc clean. game: 743 pass, 7 skipped, 1 fail (above). entities: 1,649 pass, 5 skipped. Fix commit alone: game 737 pass, 7 skipped.
Pictures: `docs/swarm/teams/sheets/refill-{pairs,men,women}.jpg` (low, software; `scripts/dev/company-ingame.mjs`).
