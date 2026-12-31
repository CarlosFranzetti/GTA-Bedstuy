# SIDEJOBS: ambulance and taxi side jobs. Seat: Theo Marsh, 31 Dec

Status: built; one paramedic delivery and one taxi fare run in the running game (real map, software box, low, keys and jumps by script: the car was
teleported beside each target, not driven there). Grid map: one taxi fare, no pictures. Not played by hand, no phone, no gamepad, nothing heard.

## How it plays
- In an ambulance or a cab, **J** starts and ends a shift (d-pad down on a pad; on touch, tap the pill under the mission box).
- Paramedic: level N collects N patients, then delivers to the nearer of Wexcombe Medical Center and the volunteer station (grid: "the Throop Avenue
  clinic" at home). Clock grows per leg and tightens per level. Crashes and jolts wear the patient bar. Fail: clock, bar, 20 s out of the ambulance.
  Pay `50L + 10L^2`, times 0.5 to 1.2 by the bar. Finishing level 5 once: +20 max health for good.
- Taxi: hail at the kerb, stop within 9 m, a named place 150 to 650 m away. Meter 3 + 3 cents a metre; tip up with speed, down with crashes, jolts
  and red lights. Chain multiplier to x3. Ends on 15 s out of the cab or two fares ignored.
- Captions: 22 call lines, 24 partner lines, 13 passengers with 3 lines each plus bumps and reds.
- Totals and perk are inventory items/flags (`sj.*`, `sidejobs.medic5`): saved with the slots, cleared by New game.

## Where
`src/game/sidejobs/` (core = rules, system = world, world = kerbs and red lights, places, lines, hud). Loaded by `npc/loader.ts` (hosted, lazy;
`VITE_SIDEJOBS=0` leaves it out), run from `NpcLife.host`. Small edits: `MissionSystem` (setSideMarkers, announce; no mission offer is taken up during
a shift), `missions/types` (marker `side`), `MissionHud.updatePointer`, `combat/vitals` (`playerPerks`), `Pedestrian.lie`, `TrafficSystem.npcHost`.

## main.ts (lead): the totals in the Stats tab
In the menu's `info:` stats array, after `['Wanted level', String(wanted.stars)]` add
    , ...(traffic.npc?.sideJobs?.statRows() ?? [])

## Pictures and checks
`docs/swarm/teams/sheets/sidejobs-{medic,taxi}.jpg`; re-take with `scripts/dev/sidejobs-shoot.mjs` (`--part medic|taxi`; `--noframes` on the grid).

## Weak / not done
- J is not in the rebinding screen or the controls help.
- No doors or stretcher: people appear and vanish. A patient can lie half behind a bin.
- Mission ground rings sit at 0.12 m, under the pavement (0.15): on a pavement only the light column shows (older than this work).
- Captions were read from the page, not seen in a picture. Red lights: unit-tested; the junction table builds in game, no real red run was made.
- One headless browser crash from memory while driving on the grid with pictures on; with `--noframes` it ran clean.
