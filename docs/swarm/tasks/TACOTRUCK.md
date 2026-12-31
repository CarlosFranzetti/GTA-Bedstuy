# TACOTRUCK (Marisol): a taco truck on Throop (31 Dec)

Status: in progress. Not committed.

- Name: ONE constant, `TACO_TRUCK_NAME` in `src/game/npc/tacoTruck.ts`, set to "TACO FOR" for now (his words came through cut off; he has been asked).
- Switch: `TACO_ON` in `src/game/npc/loader.ts` (hosted and native, real map; `VITE_TACO=0` off; not in the single file).
- Files: `src/game/npc/tacoTruck.ts` (model, hours, cook, queue, buying); small edits in `loader.ts`, `NpcLife.ts`; test `tests/unit/game/npc/taco.test.ts`; shots `scripts/dev/taco-shoot.mjs`.
- Spot: east kerb of Throop, north of Van Buren's intersection on the grid's +z side (x 4.8, z 183.5), facing the one-way traffic, clear of the crosswalk at z 176 to 179 and the hydrant at z 154.
  Not beside Coyotto's door: the kerb in front of Coyotto lies between the crosswalk and the hydrant, and the truck would hide the new facade.
- Own parody wrap: an invented soda, "SODA TROMPO" (a spinning top). No real brand, nothing from his photo is copied or in the repository.
