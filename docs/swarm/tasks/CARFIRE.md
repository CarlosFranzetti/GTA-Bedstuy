# CARFIRE: smoke, fire and an explosion for wrecked cars (lane CARFIRE, 15 Dec 2026)

STATUS (kept current): started. Owner's choice 15 Dec: "Smoke, fire and an explosion."

Plan and files:
- `src/entities/vehicleFire.ts`: the rules (stages, fuse, blast by distance, caps per tier) and `CarFireSim` (no three.js).
- `src/render/fx/vehicleFireView.ts`: the drawing (one smoke mesh, one fire mesh, one debris mesh, one scorch mesh, one light).
- Small edits: `Vehicle.ts` (burnt shell, blast shove), `Events.ts` ('explosion' crime and event), `heat.ts`, AudioSystem + `src/audio/boom.ts`.
- main.ts lines: see the end of this file once written.
