# OPENCAR (Marta Okafor), 25 to 26 Dec 2026: one open-licence car, the Fairheaven LT '80, behind `?opencars=1`

Hard stop 00:30 UTC on 26 Dec; forty minutes of work. Committed in the seat's worktree, not pushed.
Source: "80s Generic midsize sedan - Low poly model" (the author's Fairheaven LT '80) by Daniel Zhabotinsky, CC BY 4.0
(`docs/swarm/tasks/HUNTCARS.md`; credit rows in `docs/CREDITS.md`, Models, and `src/ui/creditsData.ts`, THANKS).

## What is built
- `scripts/opencar-bake.mjs <source.glb>` writes `public/opencar/fairheaven80.bin`, 236,696 bytes. GEOMETRY ONLY: no texture, no texture
  coordinate, no plate, no badge is read into the output. Dropped too: engine bay, suspension, inner door, hood and trunk panels, gear knob.
  Buckets: paint (5,040 triangles), glass (120), head lamps (130), tail lamps (74), details = chrome, black trim and cabin by vertex colour
  (4,557 after reduction to 42 percent), one wheel (598, drawn four times). Close 12,313 triangles; mid 4,150 (meshoptimizer).
  Format: u32 header length, JSON header, int16 positions (0.5 mm), int8 normals, uint8 colours, uint16 indices.
- `src/entities/models/openCar.ts`: the gate. `?opencars=1`, hosted and native only (`import.meta.env.VITE_HOSTED`); the builder
  (`openCarBuild.ts`, a 3 kB chunk of its own) and the mesh are fetched on the first sedan built. Cars made before the mesh arrives are ours.
- `src/entities/models/carModel.ts`, `buildCarModel`: a near model of type `sedan`, style `sedan`, at car level `full` (medium and high;
  phone and low build `lite` and never take it) is the open mesh. The far level (`farSource`) stays our own sedan, as asked.
- Fit: width scaled to `spec.width`, length to `spec.length`, and z mapped in three pieces so the mesh's axles land on OUR sedan's axles
  (`zMap`); wheels scaled with the length factor. Our paint colour (`materials.carPaint(spec.color)`: plain paint, NOT the painted skin sheet
  with its stripes, rust and dirt, which is laid out for our own bodies), our glass material, our lamp materials (so head and brake lights
  work as ours do), wheels under the same `steerPivot` / `wheel` pivots as ours.
- A `THREE.LOD` inside the car swaps close for mid at 28 m (`OPEN_MID_AT`).
- Dents: the existing dent system works on the painted body (test and `opencar-2-dents.jpg`). Bumpers, grille, chrome and lamp lenses are
  not in it, so after a hard frontal hit the bumper stays where it was in front of a crushed nose. Glass cracks: not checked.

## Numbers (showcase page, one car, ground removed)
| | triangles | draw calls | file |
|---|---|---|---|
| our sedan, near | 6,802 | 6 | none (built in code) |
| open sedan, close | 12,313 | 9 | 236,696 bytes, fetched |
| open sedan, mid (28 m on) | 4,150 | 9 | same file |
Single-file build with this work: see the report (no builder code in it; the gate's few lines only).

## Pictures
- `docs/swarm/teams/sheets/opencar-1.jpg`: ours above, open below, front three-quarter, side, rear, day and night (showcase page, same paint colour).
- `docs/swarm/teams/sheets/opencar-2-dents.jpg`: both after the same two hits.
- Tools: `scripts/dev/opencar-sheet.mjs` (`--color`, `--level mid`, `--dent 0.7`), `scripts/dev/opencar-shoot.mjs` (street pictures from a hosted build).

## In the running game (hosted build, `?opencars=1&q=medium&map=real`, canvas hidden, 26 Dec 00:16 UTC)
- `docs/swarm/teams/sheets/opencar-street-1.jpg`, `opencar-street-2.jpg`: 2 of the 5 sedans in the scene were the open mesh (the other
  three were built before the file arrived). No page errors. Frames 400,010 triangles / 264 draws and 387,662 / 241.
- Seen: the car stands on its wheels on the road at the right size, takes two different paint colours, has a shadow in the first picture.
  Its glass is near-opaque black (our glass material on a mesh with no texture coordinates: the cabin does not show through), the chrome
  bumpers read as flat pale grey, the wheels as plain discs. Not seen: it moving, its lamps at night in the game, a crash in the game.
- Single-file build with this work in the tree: 11,315,275 bytes, no builder code in it.

## Seen in the pictures
- The open car reads as a real late-70s three-box sedan: formal roof, separate chrome bumpers, quad lamps, proper wheel arches, a cabin with
  seats behind real window openings. Ours beside it is a wedge with painted-on detail. Shape: clearly better.
- Worse than ours: flat plain paint (no stripes, wear or dirt), wheels are a plain disc (their spokes were a texture), no plates, grille is a
  flat dark panel, chrome is flat grey by vertex colour.
- The mid level is rough: the grille and bumper collapse and the wheels go jagged. Hidden by distance only; needs a hand-tuned reduction.

## Not done, not verified
- Doors do not open on this car (`doors` is undefined): the door meshes are in the source, separate, and could be hinged.
- No hood pivot, no light bar, no hubcap loss, no lowered stance, no "worn car" looks (WEAR2) on it.
- Drivers: nothing done; `group.userData.cabin` still carries our sedan's seat places, which may not match this cabin.
- Shadow: nothing special done; it goes through `applyCarShadowFlags` like any car. Not looked at.
- `tests/unit/entities` whole folder: see the report.
