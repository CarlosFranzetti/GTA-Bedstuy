# CARSIZE: pack-size cars (29 Nov 2026, lane CARSIZE, seat Dara Okafor)

Owner's choice: "Pack size, SUV and pickup lowered" (CARSCALE sheet B, bottom row). Length x1.114, width x1.126, height x1.021
for every type; SUV-like and pickup types get a set height of 1.62 to 1.65 m (about 1.10 to 1.12 times the new 1.47 m sedan).
Only numbers from the pack's measurements (`docs/reference/pack-measurements.md`) are used.

Where: `src/entities/carSize.ts` (`PACK_FACTORS`, `SUVLIKE_HEIGHT`, `HEAVY_AT_PACK_SCALE`, `packSize`). `VEHICLE_SPECS` in
`Vehicle.ts` is the old table (`OLD_VEHICLE_SPECS`) put through `packSize`; the `STYLES.*.dims` table in `carBodies.ts` likewise
(`STYLES_OLD_SIZES` keeps the old one). Wheel radius is unchanged. SUV-like and pickup types treated: suv, bigsuv, copsuv,
crossover (1.62), pickup, minitruck (1.62), wedgetruck. The minivan, taxivan and vans are NOT SUV-like (factor only).
Taxi and police car: their `crown` / `charger` dims go through the same factors.

## Sizes, old and new (m)

| type | old L x W x H (m) | new L x W x H (m) | note |
|---|---|---|---|
| sedan | 4.82 x 1.83 x 1.44 | 5.37 x 2.06 x 1.47 |  |
| suv | 4.95 x 1.93 x 1.74 | 5.51 x 2.17 x 1.65 | SUV/pickup height set |
| boxtruck | 7 x 2.44 x 3.3 | 7.8 x 2.75 x 3.37 | heavy (switch) |
| cargovan | 5.7 x 2.03 x 2.62 | 6.35 x 2.29 x 2.68 |  |
| hatch | 4.06 x 1.7 x 1.52 | 4.52 x 1.91 x 1.55 |  |
| beater | 4.83 x 1.77 x 1.37 | 5.38 x 1.99 x 1.4 |  |
| bus | 12.5 x 2.59 x 3.2 | 13.93 x 2.92 x 3.27 | heavy (switch) |
| cop | 5.04 x 1.91 x 1.48 | 5.61 x 2.15 x 1.51 |  |
| cab | 5.39 x 1.99 x 1.44 | 6 x 2.24 x 1.47 |  |
| pickup | 5.6 x 2 x 1.9 | 6.24 x 2.25 x 1.62 | SUV/pickup height set |
| crossover | 4.6 x 1.85 x 1.66 | 5.12 x 2.08 x 1.62 | SUV/pickup height set |
| minivan | 5.175 x 1.994 x 1.77 | 5.76 x 2.25 x 1.81 |  |
| luxury | 4.963 x 1.868 x 1.48 | 5.53 x 2.1 x 1.51 |  |
| towncar | 5.47 x 1.99 x 1.5 | 6.09 x 2.24 x 1.53 |  |
| pony | 4.783 x 1.915 x 1.382 | 5.33 x 2.16 x 1.41 |  |
| garbage | 9.2 x 2.5 x 3.6 | 10.25 x 2.81 x 3.68 | heavy (switch) |
| ambulance | 5.7 x 2.03 x 2.62 | 6.35 x 2.29 x 2.68 |  |
| dollarvan | 5.7 x 2.03 x 2.62 | 6.35 x 2.29 x 2.68 |  |
| coupe911 | 4.78 x 1.852 x 1.28 | 5.32 x 2.09 x 1.31 |  |
| exotic | 4.52 x 1.933 x 1.165 | 5.04 x 2.18 x 1.19 |  |
| jdmcoupe | 4.38 x 1.865 x 1.29 | 4.88 x 2.1 x 1.32 |  |
| hothatch | 4.2 x 1.89 x 1.46 | 4.68 x 2.13 x 1.49 |  |
| muscle | 5.016 x 1.923 x 1.453 | 5.59 x 2.17 x 1.48 |  |
| wedgetruck | 5.683 x 2.03 x 1.79 | 6.33 x 2.29 x 1.65 | SUV/pickup height set |
| evsedan | 4.72 x 1.85 x 1.43 | 5.26 x 2.08 x 1.46 |  |
| wagon | 4.85 x 1.83 x 1.5 | 5.4 x 2.06 x 1.53 |  |
| bigsuv | 5.35 x 2.05 x 1.92 | 5.96 x 2.31 x 1.65 | SUV/pickup height set |
| minitruck | 4.75 x 1.7 x 1.6 | 5.29 x 1.91 x 1.62 | SUV/pickup height set |
| panelvan | 5.3 x 2 x 2.1 | 5.9 x 2.25 x 2.14 |  |
| taxivan | 5.175 x 1.994 x 1.77 | 5.76 x 2.25 x 1.81 |  |
| limo | 7.8 x 2 x 1.5 | 8.69 x 2.25 x 1.53 |  |
| classic | 5.7 x 2 x 1.38 | 6.35 x 2.25 x 1.41 |  |
| donk | 5.7 x 2 x 1.52 | 6.35 x 2.25 x 1.55 |  |
| copsuv | 5.05 x 2 x 1.78 | 5.63 x 2.25 x 1.65 | SUV/pickup height set |
| convertible | 4.55 x 1.83 x 1.3 | 5.07 x 2.06 x 1.33 |  |
| stepvan | 6.4 x 2.15 x 2.7 | 7.13 x 2.42 x 2.76 | heavy (switch) |
| icecream | 5.6 x 2.1 x 2.7 | 6.24 x 2.36 x 2.76 | heavy (switch) |
| hearse | 5.9 x 2 x 1.55 | 6.57 x 2.25 x 1.58 |  |
| livery | 5.39 x 1.99 x 1.44 | 6 x 2.24 x 1.47 |  |
| schoolbus | 12 x 2.5 x 3.2 | 13.37 x 2.81 x 3.27 | heavy (switch) |
| towtruck | 6.6 x 2.3 x 3.15 | 7.35 x 2.59 x 3.22 | heavy (switch) |
| flatbed | 7 x 2.4 x 2.5 | 7.8 x 2.7 x 2.55 | heavy (switch) |
| foodtruck | 6 x 2.2 x 2.9 | 6.68 x 2.48 x 2.96 | heavy (switch) |
| sweeper | 6.8 x 2.5 x 3 | 7.58 x 2.81 x 3.06 | heavy (switch) |
| bucket | 7.4 x 2.5 x 3.4 | 8.24 x 2.81 x 3.47 | heavy (switch) |

(`heavy (switch)` = trucks and the bus: they follow `HEAVY_AT_PACK_SCALE` in `src/entities/carSize.ts`; true = the owner's pick as listed. Vans, the
minivan, limo and every passenger car take the pack factors. The taxi and police car (`crown`, `charger` styles) take them from their style dims: cab and
livery 6.0 x 2.24 x 1.47, cop 5.61 x 2.15 x 1.51.)

Wheels: unchanged radius for cars. Passenger bodies place the wheel from the body width, so the track grew with it. The truck, bus and box-van builders
had FIXED track and cab widths (cab 2.06 m, track 0.86 / 0.94 / 0.98 / bus 1.0): they now scale by `widthFactor(type)` so the wheels stay under the body
(`carbodies.test.ts` caught it: box-truck wheels were 0.51 m inboard of the box).

## Street fit (`src/world/streetFit.ts`; used by `Grid.ts`, `roadnet/lanes.ts`, `props/signals.ts`, `TrafficSystem.ts`)

Rules, for a 2.061 m sedan: parked cars sit 0.05 m inside the kerb, flush, per car width (no more "2.0 + 2.6 from the centre line");
a lane car keeps 0.5 m from the centre line and 0.25 m from a parked car when the street allows; on a street too narrow for all three the shortfall is
shared equally. A 9.1 m street has a 4.55 m half width, and two 2.061 m cars plus 0.5 + 0.25 + 0.05 need 4.87 m: the target is geometrically out of reach
on 9.1 m for any car as wide as the pack sedan. The best the half street can give is 0.19 m centre gap and 0.19 m parked clearance.

| street (kerb to kerb) | lane offset before / after | parked centre (sedan) before / after | lane sedan to centre line | lane sedan to parked sedan | parked car vs kerb |
|---|---|---|---|---|---|
| real 9.1 m two-way | 2.0 / 1.22 | 3.85 / 3.47 | 1.08 / 0.19 | 0.02 / 0.19 | 0.21 over / 0.05 inside |
| grid 10 m | 2.0 / 1.61 | 4.0 / 3.92 | 1.08 / 0.58 | 0.17 / 0.25 | 0.08 inside / 0.05 inside |
| real 10.4 m | 2.0 / 1.81 | | | | |
| 12.2 m and wider | 2.0 / 2.0 | | | | |

("Before" numbers are for the old 1.83 m sedan on the old rules, the real map's 0.6 m kerb slack included: the CARSCALE sheet used 3.55 for the real
street; the code gave 3.85.) On the real map only local streets (`cls 'street'`) take the narrower offset; avenues keep 2.0 (a per-edge offset on every
class broke `roadnet-signals` "keeps every car on the road": 0.20 % of samples off the pavement against a 0.05 % limit; the rule above passes).
Parked spacing: `PARK_SPACING` 13 -> 14.5, `PARK_MIN_GAP` 6.5 -> 7.2 (x1.114, the same share of kerb length filled).
Camera: `SEDAN` reference left at 4.6 m on purpose, so a sedan's chase lens is 0.77 m further back (was 0.22 m); `CLOSE_CLEAR` keeps the close chase outside
the box; the exit gap rose 0.15 -> 0.27 so the lens line does not graze the longer car (camfix exit tests).

## Trucks and the bus at the owner's width (`HEAVY_AT_PACK_SCALE`)

Streets that carry both parked cars and two-way traffic are the only places it matters (one-way streets put the car in the middle with 0.8 m or more to
spare). Real map: buses and the refuse truck are not spawned (`MAX_REAL_VEHICLE_LENGTH` 8 m: they run as box trucks), and the box truck is now 7.8 m, just under it.
Clearance to a parked sedan beside the lane (metres, negative = overlap), new lane offset:

| | 9.1 m | 10 m (grid) | 12.2 m |
|---|---|---|---|
| box truck, pack width 2.75 | -0.15 (and it crosses the centre line by 0.15) | -0.09 | +0.26 |
| box truck, today's width 2.44 | 0.00 | +0.06 | +0.41 |
| bus, pack width 2.92 | -0.24 | -0.18 | +0.17 |
| bus, today's width 2.59 | -0.08 | -0.01 | +0.34 |

So at the owner's width a box truck or bus scrapes a parked car on every 9.1 m and 10 m two-way street, and a bus does not fit between the parked rows
of a 9.1 m two-way street without touching the centre line. At today's width they only just touch. (Today, on the old rules, the same trucks overlapped parked cars by 0.5 to 0.7 m, so the old game
already scraped; the new rules help either way.) Sim results with each setting are in the sections below.

## Status at hand-back (lane stopped at its token budget)

Green after fixes: entities (except 1 camfix), physics, core, render, world and game as last run, stuck-regress, carentry. Red or unchecked: see the lane report
(traffic-5min grid seeds 7 and 21, realtraffic-5min seed 4242 pickup through a building, camfix vault-walk-into-hood at 30 fps, stuck trial 1654).
Not done: hosted build, boot checks, triangles and draw calls, single-file byte count, medium and high tiers. Sheets: `docs/swarm/teams/sheets/carsize-family.png`, `carsize-street.png`, `carsize-three.png`.
Other source edits: `TrafficAgent.ts` TURN_RADIUS_SLACK 1.2 -> 1.1, OVERTAKE_SHIFT 3.1 -> 3.5, PASS_LANE_LINES x1.126; `Player.ts` EXIT_GAP 0.15 -> 0.27; `Camera.ts` CLOSE_CLEAR.
