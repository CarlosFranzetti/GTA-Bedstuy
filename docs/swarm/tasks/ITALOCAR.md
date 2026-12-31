# ITALOCAR: the owner's own car (ITALO plates). Seat: Marta Quinlan, 31 Dec

Status: in progress (code being written). His words: "i want this car with the ITALO Plates in the game." Description: MEMORY.md, 31 Dec ~17:20 UTC.

Plan:
- A spec flag `body: 'italo'` (not a new VehicleType). Model builder `src/entities/models/carItalo.ts` registers itself in `customCars` (carModel.ts).
- World logic `src/game/npc/friendsCar.ts`, loaded only with the friends chunk (so `VITE_FRIENDS=0` and the single file have no car).
- Size: 4.2 x 1.66 x 1.36 m real, through `packSize` like every other car.
- Maker word on the boot: VELLORA (invented). No logo. Plate: ITALO, blue band top, yellow band below, no words.
