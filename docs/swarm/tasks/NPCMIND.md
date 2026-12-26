# NPCMIND: personalities you can see, and street jobs (26 Dec 2026)

STATUS: built, OFF by default (`NPC_LIFE_ON`, build flag `VITE_NPCLIFE=1`). A hosted build shows it on one page with `?npclife=1`. Nothing is recorded: lines are captions.
Builds on NPCLIFE (`NPCLIFE.md`: affiliations, gatherings, talk). Where the two disagree, this file is right.

## Files
- `src/game/npc/minds.ts`: seven temperaments (seeded by the person's id), weights, pace, 15 new sets of lines.
- `src/game/npc/props.ts`: bag, dog, phone, vendor's table, hat: ONE merged mesh, at most one draw call, none when empty. Replaces `dog.ts` (one draw per dog).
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
MEASURED_HERE

## Limits
- Tables are not solid. People vanish at a shop door and reappear; no door opens.
- `MissionSystem` lines and prompts only; nobody has heard or played any of it by hand.
- Tools: `scripts/dev/npcmind-shoot.mjs` (pictures), `tests/unit/game/npc/realstreet.ts` (the real streets without a screen), `npcmind-sim.test.ts` (the ten minute report), `npcmind-jobs.test.ts`.
