# AMBULANCE: the volunteer ambulance and its station. Seat: Nadia Ferreira, 31 Dec

Status: built and seen in the running game (software box, low). Not committed, not played by hand, the siren not heard.
Description: MEMORY.md, 31 Dec ~18:20 UTC ("THE AMBULANCE, in words"). The photos are not in the repository.

## What is where
- Vehicle: `VEHICLE_SPECS.ambulance` with `body: 'medic'`, 7.3 x 2.4 x 2.8 m, real size (the game's box truck is 7 x 2.44 x 3.3 and heavy types are not scaled by 0.95).
  Model `src/entities/models/carMedic.ts`; all lettering is one painted sheet on the plate mesh.
- World: `src/game/npc/ambulance.ts`, spot in `ambulanceSpot.ts` (x 246.45, z 227.6, nose south: Marcus Garvey is one-way southbound).
- Station: `src/world/landmarks/ambulanceHall.ts` (new kind `corps`), north-east corner of Marcus Garvey and Greene, lots 3016140001, 3016140079, 3016140080 (empty or game-built lots in MapPLUTO).
- Switch: `VITE_AMBULANCE=0` removes both. Hosted and native, real map only; nothing of it in the single file.
- Names, all invented: STUY HEIGHTS VOLUNTEER AMBULANCE CREW, unit SHV-5, plate SHV 0005, "Since 1989", STOOP SIDE FIRST AID SCHOOL, the served places. Our own blue six-armed mark with a stoop inside.
- Small shared edits: `carModel.ts` (a custom body may dress its wheels; a second lamp set and unlit lens colour), `carBodies.ts` (the lightbar type), `Vehicle.ts`
  (our body's lamps only with the siren; ambulances flash red and white; a settled car wakes for its siren), `NpcLife.ts`, `loader.ts`, landmark `types/layer/landmarks`, `landmarks.test.ts` (kind list).

## For the ambulance jobs (SIDEJOBS)
- `traffic.npc?.ambulance?.driven` (player at the wheel), `.sirenOn`, `.car` (the IVehicle). The siren toggles on the horn key (G on a keyboard, HORN on touch).

## main.ts (lead): the siren's sound. In the `traffic.startNpc(...)` line's `then`, add
    if (n?.ambulance) n.ambulance.sound = () => audio.sfxHost;
Without it the lamps flash in silence (each horn press still gives the game's short built-in siren).

## Measured
(filled in below)

## Not done / weak
- No ambulance in traffic (the game's old small parody ambulance still drives there, unchanged).
- No opening doors (the player gets in at once); no damage dents checked; lettering decals do not bend with dents.
- Box-shaped: no rounded corners. The cab's windows show straight through at some angles.
- The siren has no distance fade (it only sounds while the player drives it).
