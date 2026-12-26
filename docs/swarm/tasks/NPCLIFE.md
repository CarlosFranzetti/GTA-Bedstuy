# NPCLIFE: street people with groups, tasks, sayings and memory

UPDATED 26 Dec 2026 by NPCMIND (`NPCMIND.md`): the switch, the dog (`dog.ts` is gone, see `props.ts`) and the `src/main.ts` lines below are replaced by the ones there.

STATUS (2 Dec, fresh seat continuing the 1 Dec seat that left code and no notes): the system is built and behind a switch.
Not wired into `src/main.ts` (lead's lines below). Not heard, not seen by the owner.

## The switch
`NPC_LIFE_ON` in `src/game/npc/index.ts` is false unless built with `VITE_NPCLIFE=1`. `NPC_LIFE_LOADABLE` also needs the hosted
build (`VITE_HOSTED=1`) or a vitest run. `TrafficSystem` imports `@/game/npc/loader` lazily behind that constant, so with the
switch off nothing of the system is in a build (index.ts is 12 lines) and `traffic.npc` stays null. Single file: unaffected.

## What exists (src/game/npc/)
- `types.ts`, `affiliations.ts`: 14 invented affiliations (resident, stoop, shop, rider, church, student, skater, dogwalker,
  driver, vendor, nightcrew, citywork, visitor, commuter). Seeded per person from the person's id. Minors only get student,
  skater, resident, dogwalker; `deliver` is never given to a minor. Objectives are weighted by hour.
- `places.ts`: doors and stoops from the map's own lots, tied to the sidewalk edge that passes them (off the walking line,
  in front of the door or stoop; not in a doorway).
- `NpcLife.ts`: one pass every 0.25 s over people within 70 m of the player. Objectives: waitAt, queue (front goes in, the
  rest shuffle forward), stoopGroup, cornerGroup (friends recruited, cap 3 or 4, ends by a clock), deliver, dogWalk (a small
  box dog, one draw call), phoneLook, wander. A person who is hit, frightened, fighting or down is dropped at once.
  Greetings between friendly groups, ambient lines (rain, late night, dog, delivering, waiting, passing the player),
  memory (bumped, hit, helped, chatted; fades with a 150 s half life; friends of a person who was hit or helped learn it),
  `alliesOf(ped, radius)` (same group, friendly groups, same gathering; never a minor for an adult), `talkTo(player, heading)`.
- `lines.ts`: 20 slots by affiliation, over 150 lines (count test). `BAKED_FALLBACK` lets 5 slots use existing recorded barks.
- `loader.ts`: builds the system with the real map's landmark names for "directions" and "rumour" answers.

## Done this seat
- `bumped` now speaks (adults only); `carOnSidewalk(pos)` and `loudRadio(pos)` entry points for main.ts (they use the slots
  that already had lines but no trigger).
- `alliesOf` is plugged into COMBAT3's `setAllyProvider` (`src/game/combat/brawl.ts`) when the system is built, removed on
  dispose. With the switch off the provider is null, so COMBAT3 gets no allies.
- Tests in `tests/unit/game/npc/`: `lines.test.ts` (150+ lines, fallback per slot, known keys, no slurs), `npclife-sim.test.ts`
  (afternoon and night runs on the grid world; talk, memory, allies; no minor in an adult storyline; per-tick cost).

## Voices
Every spoken line goes out as `pedBark` with the person's own `voiceFor(...)` pitch and rate and `sex`/`age`; the bark director
plays a recorded clip if it has one for that voice group or shows a text bubble. NO line here has recorded audio (nothing baked).
Recorded barks exist only for the five `BAKED_FALLBACK` slots (carOnSidewalk -> carClose, rain, passPlayer and greetFriend ->
greeting, seeFight -> knockedDown), used 30 percent of the time. Everything else is a text bubble or the browser voice.

## Lines for src/main.ts (lead only; NOT applied)
1. In the `KeyF` chain, after `missions.interact(fpos)`:
```ts
else if (!player.inVehicle && traffic.npc) { const t = traffic.npc.talkTo(fpos, player.body.heading); if (t) { hud.showToast(`${t.label}: ${t.lines.join(' ')}`); /* t.pointsAt may be sent to the map as a waypoint */ } else if (!away && ...) }
```
   Place it so it only runs when nobody else took the press and before the car-enter branch; simplest is to test `talkTo` first
   when on foot and nothing within `player.tryEnter` reach (the person must be within 2.6 m and in front).
2. When the player's car mounts a kerb: `traffic.npc?.carOnSidewalk(player.body.pos);`. When the player's car has its radio on
   and passes people: `traffic.npc?.loudRadio(player.body.pos);` (throttle to once a few seconds).
3. FIX FIRST on the real map: `rt ? undefined : makePed` in the `new TrafficSystem(...)` call (see FOUND).
4. Rain: `traffic.npc?.setRain(weather.state === 'rain')`.

## FOUND: on the real map NO pedestrian walks (also on the live site)
APPLIED by the lead on 24 Dec (`src/main.ts`, with the grid's lots withheld too, so NPCLIFE needs the real map's lots passed before it is switched on there).
`makePed` in `src/main.ts` builds each `Pedestrian` against `grid.sidewalks` (the grid map's 1,080 nodes) while `TrafficSystem` hands
it nodes of the real map's graph (35,795): `adjacency[start.id]` is undefined, `targetId` stays null and the person never moves.
Measured in the hosted build on `?map=real`: 0 of 35 pedestrians had a target and 0 moved 2 m in 600 steps. With
`rt ? undefined : makePed` in the `new TrafficSystem(...)` call (line 339) 35 of 35 have a target and 33 moved. Same line is in the live
commit `8c32323`, so the live real map has standing people. NOT applied (main.ts is the lead's, and it changes the real map's traffic
tests): the lead must decide. NPCLIFE needs it on the real map (nobody walks to a place otherwise).

## Fixes this seat made after the first draft
- People going to a place were only run within 70 m of the player, and places lie up to 90 m away: they froze. Now people with an
  objective are run out to 175 m and dropped beyond.
- A gathering's clock started at planning, so groups ended before anyone arrived. It now starts when the first member stands
  (`Gathering.started`); the search range for groups is 20 to 70 m.

## Numbers (measured)
- Per tick (every 0.25 s) with the system on: 0.09 to 0.23 ms average, 5 to 10 people in the radius, 19 to 21 people known
  (hosted real map, software browser; the sim on the grid world 0.08 ms). Off: no code in the build.
- Single-file build with the switch off: 10,984,817 bytes of 12,000,000 (current tree, other lanes' work included); no npc text in it.
  The lead's earlier figure was 10,966,768 before today's lanes; the delta is not from this lane (the lazy import is removed
  by the constant, grep finds none of its strings).
- Sim folder `tests/unit/sim` with `VITE_NPCLIFE=0` and `=1`: 270 passed, 2 failed both times, both `combat-scenario` (COMBAT3's lane: the
  gunshot test), not this lane. `tests/unit/game`: 651 passed off and on. `tests/unit/entities` with the switch on was
  cut off by a container restart and NOT re-run.
- Picture: `docs/swarm/teams/sheets/npclife-street.jpg` (left: a stoop group of two standing and talking; right: a walker with a dog).
  No queue was caught standing in the picture run (a queue formed, nobody had reached the front in time); not seen.
  The group and the dog were seeded by hand through the same planner (`scripts/dev/npclife-shoot.mjs`), the clock alone formed
  3 to 4 groups in 100 s but the pictures needed them near the camera. Scratch build used the one-line makePed fix above.


## Not done
- Objectives still short of the brief: none missing among the six; `phoneLook` and `wander` are the floor. Not checked on the
  real map end to end in a long run (the sim test uses the grid world; the real-map sims are in `tests/unit/sim` run with the switch on).
- The player-facing prompt "F Talk" in the HUD is not drawn.
- Children never get the interact exchange beyond a greeting; a teenager walking a dog is possible (dogwalker youth weight 1).
