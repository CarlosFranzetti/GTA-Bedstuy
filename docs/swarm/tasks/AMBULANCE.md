# AMBULANCE: the volunteer ambulance and its station. Seat: Nadia Ferreira, 31 Dec

Status: built and seen in the running game (software box, low). Not committed, not played by hand, the siren not heard.
Tests: entities 1651 pass (5 skipped); game/npc 122 of 123; landmarks + realworld pass after the rename; tsc clean. The one failure is
`crowd.test.ts` (Coyotto's front has 3 meshes, 2 expected): that file was changed by another seat the same hour, not by this one.
Description: MEMORY.md, 31 Dec ~18:20 UTC ("THE AMBULANCE, in words"). The photos are not in the repository.

## What is where
- Vehicle: `VEHICLE_SPECS.ambulance` with `body: 'medic'`, 7.3 x 2.4 x 2.8 m, real size (the game's box truck is 7 x 2.44 x 3.3 and heavy types are not scaled by 0.95).
  Model `src/entities/models/carMedic.ts`; all lettering is one painted sheet on the plate mesh.
- World: `src/game/npc/ambulance.ts`, spot in `ambulanceSpot.ts` (x 246.45, z 227.6, nose south: Marcus Garvey is one-way southbound).
- Station: `src/world/landmarks/ambulanceHall.ts` (new kind `corps`), north-east corner of Marcus Garvey and Greene, lots 3016140001, 3016140079, 3016140080 (empty or game-built lots in MapPLUTO).
- Switch: `VITE_AMBULANCE=0` removes both. Hosted and native, real map only; nothing of it in the single file.
- Names, all invented: STOOPSIDE VOLUNTEER AMBULANCE CREW (not "Stuy Heights": the landmark name test ties it to the real Stuyvesant Heights), unit STS-5, plate STS 0005, "Since 1989", STOOP SIDE FIRST AID SCHOOL, the served places. Our own blue six-armed mark with a stoop inside.
- Small shared edits: `carModel.ts` (a custom body may dress its wheels; a second lamp set and unlit lens colour), `carBodies.ts` (the lightbar type), `Vehicle.ts`
  (our body's lamps only with the siren; ambulances flash red and white; a settled car wakes for its siren), `NpcLife.ts`, `loader.ts`, landmark `types/layer/landmarks`, `landmarks.test.ts` (kind list).

## For the ambulance jobs (SIDEJOBS)
- `traffic.npc?.ambulance?.driven` (player at the wheel), `.sirenOn`, `.car` (the IVehicle). The siren toggles on the horn key (G on a keyboard, HORN on touch).

## main.ts (lead): the siren's sound. In the `traffic.startNpc(...)` line's `then`, add
    if (n?.ambulance) n.ambulance.sound = () => audio.sfxHost;
Without it the lamps flash in silence (each horn press still gives the game's short built-in siren).

## Measured
- Ambulance geometry: under 6,000 triangles before wheels (unit test bound); 5 meshes (body, glass, trim and lamps, lettering sheet, wheels): no more draws than the game's other trucks. Far level is the game's proxy.
- Station: 3,256 triangles near, 2 draws; far 432 triangles, 1 draw.
- Whole frames at the corner, low: 166 to 300 draws, 541k to 630k triangles (the front view looking north is the 300; that is the street, not this work: removing the station and ambulance was not measured there).
- In game: parked at 246.45, 227.6; F takes it, G switches the siren and lamps on and off, drove 5 m south, no page errors. Traffic passes in the lane at x 243.3.
- Single file (`npx vite build`, not hosted): 10,969,565 bytes with everything on the tree; it has none of this seat's strings or chunk.
- Pictures: `docs/swarm/teams/sheets/ambulance-{side,rear,front,station}.jpg`. Re-take: `scripts/dev/ambulance-shoot.mjs <out> --dist <hosted build> --part day|night|drive`.

## Not done / weak
- No ambulance in traffic (the game's old small parody ambulance still drives there, unchanged).
- No opening doors (the player gets in at once); no damage dents checked; lettering decals do not bend with dents.
- Box-shaped: no rounded corners. The cab's windows show straight through at some angles.
- The siren has no distance fade (it only sounds while the player drives it).
