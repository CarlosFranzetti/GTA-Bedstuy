# MCBIBBIMS3 (seat Noor Haddad): McBibbims in the street life system (26 Dec 2026)

STATUS: built and seen in the running game (low tier, software drawing). OFF by default. `VITE_MCBIBBIMS=1` builds it in (hosted / native,
real map, with street life on). Nothing is recorded: captions only.

## Files
- `src/game/npc/mcbibbims.ts` (director, lazy chunk), `mcbibbimsFlyer.ts` (flyer and sign, painted in code); the switch `MCBIBBIMS_ON` is in `loader.ts`.
- `Pedestrian.dodge` (null on everybody else): no blow, shot, brick, car or blast hurts him, he never flees, cowers, films or fights; he steps aside.
  Also: no lock-on or aim assist (`brawl.ts`, `Combat.ts`), no police witness, never recycled, never run or cast by the street life.
- `TrafficSystem.npcHost().cameo` adds and removes him; `NpcLife.host` runs him, `NpcLife.talk` gives the flyer.

## What he does
- 21:00 to 04:00 flyers: by WAX DELI, and by the club from midnight to 2. 04:00 to 10:00 host at the door. Not there 10:00 to 21:00.
- THE DOOR: the blank dark red door on the next building but one along from WAX DELI (7.05 m, measured on a rendered frame; if those
  fronts are rebuilt, look again). A front only: a painted AFTERLOFT sign, lit 04:00 to 10:00. No painted door was added.
- Flyer: first talk each night (or taking the errand). Errand "Doors at Four": offered 21:00 to 02:30, three flyers, $40, fails at 4.

## One line for `src/main.ts` (the lead's; without it everything works but the flyer is not kept as an item). Replace line 368 with
`void traffic.startNpc(world.lots).then((n) => n?.connect(missions, inventory)); // NPCMIND; MCBIBBIMS keeps the flyer in the bag`

## Checks
- `tests/unit/game/npc/mcbibbims.test.ts` 14; folders game 716, world 1314, entities 1573 passed (before the sign-only change; npc 33 after it). tsc clean.
- Hosted build without the switch: no mcbibbims chunk, no "Afterloft". Left in every build: the `cameo-mcbibbims` entry and its note in
  `rocketNamed.ts` and `public/rocket/*mcbibbims*` (the model seat's files).
- Pictures `docs/swarm/teams/sheets/mcbibbims3-*`. Tool `scripts/dev/mcbibbims-street.mjs`.

## Not verified / weak
- Not played by hand; the F prompts and the step aside were driven by tests, not seen moving in a picture. Medium, high and a phone not looked at.
- The errand's three places are open pavement (checked by collider in the page), but nobody has looked at them; no poster appears where one is put up.
- He can appear at his spot while you watch if you arrive by a jump in time or place.
- The flyer in his hand covers the hand. No screen lists the kept flyer.
