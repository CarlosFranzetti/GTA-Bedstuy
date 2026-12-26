# LANES: DeKalb Avenue paint, Tompkins to Marcus Garvey (switch VITE_LANES=1, off)

Status: built behind the switch, seen in software renders at low (26 Dec). Seat: Nadia Brooks.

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
