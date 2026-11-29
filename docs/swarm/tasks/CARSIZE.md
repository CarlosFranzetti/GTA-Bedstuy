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
