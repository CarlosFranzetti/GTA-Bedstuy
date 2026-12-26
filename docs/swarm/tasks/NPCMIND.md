# NPCMIND: personalities you can see, and street jobs (26 Dec 2026)

STATUS: built, OFF by default (`NPC_LIFE_ON`, build flag `VITE_NPCLIFE=1`). A hosted build shows it on one page with `?npclife=1`. Nothing is recorded: lines are captions.
Builds on NPCLIFE (`NPCLIFE.md`: affiliations, gatherings, talk). Where the two disagree, this file is right.

## Files
- `src/game/npc/minds.ts`: seven temperaments (seeded by the person's id), weights, pace, 15 new sets of lines.
- `src/game/npc/props.ts`: bag, dog, phone, vendor's table, hat: ONE merged mesh, at most one draw call, none when empty. Replaces `dog.ts` (one draw per dog).
- `src/game/npc/dogShape.ts`: the dog: 3 builds, 6 coats, 8 walking poses, a lead from hand to collar.
- `src/game/npc/jobs.ts`: six street jobs as ordinary `MissionDef`s, added and removed at run time (`MissionSystem.addStreetJob`, `removeStreetJob`; `MissionDef.street`). Never in saves or the mission list.
- `src/game/npc/places.ts`: indexes the real map in slices (1,500 items a tick); lots that stream in later are picked up; bus stops.
- `src/game/TrafficSystem.ts`: `startNpc(lots)`. `src/entities/Pedestrian.ts`: pace, inside a shop, turn back, leave a group, carry.

## What people do
Errand (into a shop, out with a bag), bus stop, argument (made up or stormed off), film themselves, mind a table of goods, late for work, greet passers-by, shelter from rain, walk a dog,
queue, stoop and corner groups, deliver, say goodbye to a pair. Two stars: film you, turn back, tell you off. A person you hit remembers (attitude back to neutral after about 12 minutes; they
speak up about it for five), so do their friends; help is remembered too. Children and teenagers get none of the adult things and no job.

## Street jobs
Eggs on Top (carry a bag, no running), Not My Phone (find the owner), Hat Down (chase a hat), Stoop Court (judge a quarrel, one of them holds it against you), Basically There (a ride), Mind the
Table (sell five lamps). $0 to $70 and a reputation on the block. The first is offered about 25 s after the start, then 70 s apart; an offer stands 170 s; the giver waves within 26 m.

## Lines for `src/main.ts` (three, only the lead applies them)
1. After `const traffic = new TrafficSystem(...)`:
   `void traffic.startNpc(world.lots).then((n) => n?.connect(missions)); // NPCMIND: only with NPC_LIFE_ON or ?npclife=1`
2. After `missions.update(...)`, before `storyNotices.sync(...)`:
   `if (!cutscene.active) traffic.npc?.host(uiOpen() ? 0 : dt, { pos: mb.pos, inVehicle: player.inVehicle, hour: dayNight.timeOfDay, stars: wanted.stars, raining: weather.rain > 0.2, blocked: away }); // NPCMIND`
3. In the KeyF chain replace `else if (!away) { player.tryEnter(allVehicles()); poses.capture(player.body); }` with:
   `else if (!away && (player.tryEnter(allVehicles()) || player.isEntering || !traffic.npc?.talk(fpos, player.body.heading))) poses.capture(player.body); // NPCMIND`

## Measured
- 10 minutes on each of 3 real streets, no screen (`npcmind-sim.test.ts`, run BEFORE the bus stop fix, the new dog, the chat triangle, the keep-clear rule and both merges; not run since): groups 22, shelter 23, late 12,
  phone 12, errand 9, queue 7, jobs offered 7, told you off 6, argument 3, bus stop 3, vendor 2, delivery 2. Nobody stuck, on or off. System tick (4 a second) mean 0.105 to 0.205 ms.
  People within 70 m of the strolling player, on / off: 10 / 6.7, 6 / 4.8, 10.7 / 9.1. Phone tier: at most 6 people and 1 prop.
- In the browser (software drawing, busy box) the tick averaged 0.5 to 3.5 ms: too noisy to compare.
- The dog is 704 to 734 triangles, all props together at most one draw call (by construction).
- NOT MEASURED: draws, triangles and time per step on against off (`npcmind-shoot.mjs --cost 1 --life 1|0`): the box was held for a release check.
- Pictures `docs/swarm/teams/sheets/npcmind-1.jpg` (low tier, real map): dog walker, argument, vendor, filming, shopping bag, bus stop. The dog was made about 10 percent smaller after its picture. No picture yet of a stoop group or a job caption.

## On by default (only when the lead says so)
In `src/game/npc/index.ts` replace the `NPC_LIFE_ON` line with:
`const ENV = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;`
`export const NPC_LIFE_ON: boolean = ENV?.VITE_HOSTED === '1' && ENV?.VITE_NPCLIFE !== '0';`
`VITE_NPCLIFE=0` or `?npclife=0` turns it off again. Compiles (tsc); not built or run yet.

## Limits
- Nobody stands, sells or queues within 9 m of a door the player can use (`keepClear`, `loader.ts`).
- Tables are not solid. People vanish at a shop door and reappear; no door opens.
- `MissionSystem` lines and prompts only; nobody has heard or played any of it by hand.
- Tools: `scripts/dev/npcmind-shoot.mjs` (pictures), `tests/unit/game/npc/realstreet.ts` (the real streets without a screen), `npcmind-sim.test.ts` (the ten minute report), `npcmind-jobs.test.ts`.
