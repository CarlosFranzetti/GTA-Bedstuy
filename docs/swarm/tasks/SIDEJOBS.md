# SIDEJOBS: ambulance and taxi side jobs. Seat: Theo Marsh, 31 Dec

Status: design settled, writing code. (Update this line.)

Plan
- New: `src/game/sidejobs/` (config, lines, core state machines (pure), hud, system). Loaded by `npc/loader.ts` (hosted, lazy), run from `NpcLife.host`. No main.ts needed to play.
- Job key J (d-pad down in the car, or tap the prompt). J again ends the shift.
- Markers: `MissionSystem.setSideMarkers` (world column, minimap, map, goal arrow). `sideBusy` stops missions starting while a job runs.
- Saved totals and the level-5 perk: inventory items/flags (travel with the save slots, cleared by New game).
- Switch `VITE_SIDEJOBS=0`.
