# TACOTRUCK (Marisol): a taco truck on Throop (31 Dec)

Status: done, seen in the running game (31 Dec). Not committed, not played by hand, not heard. Needs one main.ts change for the health (below).

- Name: ONE constant, `TACO_TRUCK_NAME` in `src/game/npc/tacoTruck.ts`, set to "TACO FOR" for now (his words came through cut off; he has been asked).
- Switch: `TACO_ON` in `src/game/npc/loader.ts` (hosted and native, real map; `VITE_TACO=0` off; not in the single file).
- Files: `src/game/npc/tacoTruck.ts` (model, hours, cook, queue, buying); small edits in `loader.ts`, `NpcLife.ts`; test `tests/unit/game/npc/taco.test.ts`; shots `scripts/dev/taco-shoot.mjs`.
- Spot: east kerb of Throop, over the Van Buren corner from Coyotto's block, x 4.8, z 192.4 (nose at 189.2, facing the one-way traffic). Clear of the crosswalk (ends z 179), the hydrant (z 183.6, found in the game), the signal and the lane at x 1.5.
  Not beside Coyotto's door: that kerb has the crosswalk and hydrant, and the truck would hide the new front.
- Own parody wrap: an invented soda, "SODA TROMPO" (a spinning top). No real brand; nothing from his photo is in the repository.
- Out 18 to 4. Cook inside (never hurt); some nights two or three wait (they are ordinary people). Action key (F) at the window: $4, +20 health (main.ts line), phones get the cook only.
- `realWorld.ts`: no street trash at the window.

## main.ts (lead), replacing the `traffic.startNpc(...)` line
    void traffic.startNpc(world.lots).then((n) => { n?.connect(missions, inventory); if (n?.taco) n.taco.onEat = (h) => vitals.heal(h); }); // NPCMIND; MCBIBBIMS keeps the flyer in the bag; TACOTRUCK heals

## Measured (software box; same frame with and without truck and people)
- Truck: 2,534 triangles, 4 meshes. Chunk 13.7 kB (hosted only).
- low: night view 213 / 543,590 against 202 / 513,752 (draws / triangles); side 249 / 660,110 against 226 / 635,200; from the road 211 / 626,331 against 200 / 601,893.
- medium: 299 / 971,905 against 288 / 923,223; side 346 / 1,040,011 against 335 / 991,329; road 300 / 961,182 against 289 / 921,670.
- In game: one sale took $120 to $116; the player's car passed at x 1.5 while the truck stood; gone at 13:00; no page errors. `VITE_TACO=0` build: no name, no chunk, no trash exception.
- Pictures: `docs/swarm/teams/sheets/taco-{night,side,day-empty}.jpg`. Re-take: `scripts/dev/taco-shoot.mjs` (`--dist` a hosted build).
- Tests: `tests/unit/game/npc` 88 pass (before the move of the truck), `taco.test.ts` again after it; tsc clean.

## Weak points
- No AI traffic came by that stretch in 5 game minutes (player at z 170), so the car seen passing is the player's.
- No on-screen prompt at the window; captions only after pressing.
- The walls are not asked when deciding whether the player can see it arrive or leave.
- Flat, boxy van (no rounded corners); the LEDs read pale green; a street tree stands in front of the menu from up the pavement.
- The queue does not move up or change during a night.
