# STOPS6 (seat Nadia), 25 Dec 2026: what is in the live script heap, and the garbage per frame

Status, start: READING. Nothing changed in `src/` yet. This file is kept current; the status line is the truth.
Brief: (1) say what is in the ~250 MB live script heap on the real map at medium (after boot, after the drive), by constructor and
by holder, and whether anything grows (a leak); (2) shrink the largest holders that can go with no visible or behavioural change;
(3) then the largest sources of the ~4 MB of short-lived objects a frame, only where results stay identical (seeded sims equal).
Nothing here is measured on a real graphics card; the probe stubs the drawing. Milliseconds are this box's: read ratios.

## Plan
- Tool: `scripts/dev/heap-holders.mjs` (boot, hide canvas, drive as picfix-stream does, sampling heap profile of LIVE objects by
  allocation stack after boot and after the drive; a full snapshot summed by constructor if the page survives it).
- Then fixes in order of gain per risk, each with a before/after on the same drive (`picfix-stream.mjs --nodraw --gctrace`).

## Item 1: what is in the live heap (measured 02:35 to 03:00 UTC, real map, medium, `warm=0`, drawing stubbed after boot)
Tools: `scripts/dev/heap-holders.mjs` (sampling profile of live objects by allocating function; `--snap` writes full snapshots),
`scripts/dev/heap-snapshot-sum.mjs` (sums a snapshot of any size by kind and by holder; `--under <path end>` opens one holder).
Files: `docs/swarm/tasks/stops6/live-before.json` (boot, drive, what grew), `snapshot-boot.json` (the boot snapshot summed).
The page DIED when a second snapshot was asked after the drive (789 MB file each): the drive figures come from the sampling profile.
- After boot: script heap 240 MB in 10.7 million objects; typed-array stores OUTSIDE the heap 955 MB (not GPU memory: CPU copies).
- BY KIND (MB): number lists (`(object elements)`: matrices' 16 and 9 numbers, point lists) 49.7; plain objects 44.3 (1.63 million);
  boxed numbers 33.5 (3.03 million: every non-integer field of an object is its own 12-byte object); property tables of big
  objects 24.0 (6,788: every three.js material is one); compiled code 22.9; strings 12.4 + 13.0 outside; arrays 10.4;
  Vector3 3.7 (159,832), Matrix3 2.2 (145,148), Matrix4 1.7 (108,479), Mesh 3.0 (19,541), Group 1.6 (12,059).
- BY HOLDER (MB of script heap first reached through it; typed-array MB beside it):
  1. `traffic.vehicles`: 60.0 (+298): 992 cars, ALL of the map's parked cars built whole at boot. About 60 kB of objects a car
     (20 to 25 scene nodes) and 292 kB of its own `details` geometry (trim, cabin, lamps: one per look and cabin kit, see the leak).
  2. three.js' per-material uniform copies (`cloneUniforms`, made by the boot `renderer.compile(scene)` for every material, also
     of cars 2 km away): 42 MB by the allocation profile. About 4,500 materials: 3 a car of its own + 1,573 car paints.
  3. the car paint cache (`carSkin.ts` `sets.mats`): 21.5 (+59 of textures): 1,573 `SkinCarPaint`, 13.7 kB each.
  4. `RenderProxies` (AO and shadow proxies): 21.2 (+283): 10,762 meshes.
  5. lane graph 15.6 + `traffic.laneNodes` 11.1 + sidewalk graph 7.2 + walk cache 4.6 = 38.5: plain objects with x, z fields.
  6. physics 12.6 (statics 7.4); chunk meshes 8.3; lots 7.1; `derived` 6.1; the forge's job 5.2; the map screen 4.1.
- DURING THE DRIVE (741 m, 2,224 frames): heap 240.5 -> 255.0 MB (+14.5), typed arrays 955 -> 1,133 MB (+178). The heap growth is
  new ground streamed in (furniture 4.3, physics statics 4.2, lots, blocks) plus cars: paints +1.1 MB.
- A LEAK, found in code: `detailsCache` in `carModel.ts` keeps one `details` geometry (about 290 kB of typed arrays on medium,
  and its GPU buffers once drawn) for every (body, look, cabin kit) ever built, for ever: nothing evicts or disposes it. The kit
  alone has thousands of combinations, so nearly every car spawned in play adds one. STOPS5 counted 34 MB of arrays made by
  `detailsGeo` in this one 37-second drive. The paint cache (3) grows the same way, more slowly.
