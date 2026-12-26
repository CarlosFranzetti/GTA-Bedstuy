# LANES: DeKalb Avenue paint, Tompkins to Marcus Garvey (switch VITE_LANES=1, off)

Status: DONE behind the switch, seen in software renders at low (26 Dec); medium and high, a real GPU and a phone not looked at. Seat: Nadia Brooks.

## What
- `src/world/roadnet/lanePaint.ts` (geometry, bus stop), `src/textures/painters/lanePaint.ts` (atlas, own letter strokes),
  material `lanePaint` (MaterialLibrary, ground-detail chips, wet in rain), one line each in `types.ts`, `groundVariation.ts`,
  `Weather.ts`, a block in `realWorld.ts`. `main.ts` needs nothing.
- From the north kerb: red bus lane, white line, one travel lane, hatched buffer, green bike lane, yellow kerb line.
  BUS ONLY before each crossing, green bars and short white dashes through crossings and Throop, patches, pink marks.
  Bus stop (blue pole, invented line "K7", shelter) on the north walk past Throop, six small colliders.

## Game side
- Road data: DeKalb is `oneway=-1` there, i.e. westbound, as in the photos. Nothing reversed.
- Traffic is not touched: the lane graph already drives one lane down the middle, clear of both painted lanes (test).
  Turning cars cross the bus lane at corners. No bus drives on the real map (buses are made box trucks), so nothing uses it.
- DeKalb is class avenue: the game never parks cars on it, so nothing is parked in either lane.
- The player drives anywhere (paint has no colliders). The game has no cyclists.

## Check
`VITE_HOSTED=1 VITE_LANES=1 npx vite build --outDir <d>`, then
`scripts/swarm-render.sh node scripts/dev/lanes-shoot.mjs <out> --dist <d> --vw 960`.

## Measured
- Added geometry: paint 1,726 triangles (1 draw), bus stop 368 (1 draw, no cast shadow). One 1024 px atlas (512 on low).
- tsc clean. world 1323 passed, 6 skipped; sim (run with VITE_LANES=1) 272 passed, 7 skipped, 2 todo; textures 460 passed.
- Traffic flow was not compared: no traffic file reads the switch, so it is the same code either way.

## Weak
- The shared street shader chips the paint with 6 m grey blotches: the red reads heavily worn close up.
- Night and rain: red and green go very dark.
- The stop's place was not checked against DEKALB3's houses (facadeKit): look again after the two are merged.

Pictures: `docs/swarm/teams/sheets/lanes-before-after.jpg`, `lanes-details.jpg`.
