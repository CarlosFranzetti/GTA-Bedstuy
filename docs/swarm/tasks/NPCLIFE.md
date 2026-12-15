# NPCLIFE: street people with groups, tasks, sayings and memory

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
3. Rain: `traffic.npc?.setRain(weather.state === 'rain')`.

## Numbers
See the report in the lane's final message: sim per-tick cost, people updated, sim folder results off and on.

## Not done
- Objectives still short of the brief: none missing among the six; `phoneLook` and `wander` are the floor. Not checked on the
  real map end to end in a long run (the sim test uses the grid world; the real-map sims are in `tests/unit/sim` run with the switch on).
- The player-facing prompt "F Talk" in the HUD is not drawn.
- Children never get the interact exchange beyond a greeting; a teenager walking a dog is possible (dogwalker youth weight 1).
