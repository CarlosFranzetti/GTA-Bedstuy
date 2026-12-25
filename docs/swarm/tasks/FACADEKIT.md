# FACADEKIT: from a street picture to one data entry

Seat: Nadia Okafor, 25 Dec 2026, 23:45 to 00:20 UTC. Real map only (hosted and native builds; the single file never loads it).

## What exists

- `src/world/landmarks/facadeKit/record.ts`: the record type (`FacadeRecord`), `validateFacade(rec, lot)` (plain-sentence faults),
  `resolveFacade(rec, lot)` (fills everything not written from the lot's open-data facts). No imports.
- `src/world/landmarks/facadeKit/build.ts`: `buildFacadeLot` and `buildFacadeRun`, drawn with the landmarks Kit and the existing
  materials (brickRed, brickPainted, brownstone, limestone, cornice, stoop, metalDark, window, tarRoof, the flat material, sign and
  awning). No new material class. Three levels: phone = box, panes, cornice, sign; low = + flat heads and sills, awning, stoop;
  medium and high = + window reveals (jambs, proud sills, lintels, hoods), cornice brackets, stoop railings, fire escape, AC units,
  small roof items.
- `src/world/landmarks/facadeKit/runs.ts`: `FACADE_RUNS` (the lots of each run, left to right as seen from the street) and
  `FACADE_SITES` (one site row per run, joined to the landmarks table). The landmarks layer does the rest: the lots' generic
  buildings are dropped (`OWNED_BBLS`), the run streams by distance, its colliders are handed over, far away it is a silhouette.
- Hook: kind `'facade'` in `types.ts`, one line in `layer.ts` `BUILDERS`, one spread in `landmarks.ts`. No `src/main.ts` line.
- Test: `tests/unit/world/facadekit.test.ts` (9 tests). `landmarks.test.ts` got `'facade'` in its list of kinds (a list, not a mark).

## The form: what to read off a picture, in this order

Work one block face at a time, left to right as you face the buildings. Bays and lots are counted from the LEFT, floors from the
street floor = 0. Write only what differs from the defaults; leave the rest out. Colours are your own estimate by eye written as
#rrggbb (never sampled from the picture). The picture is never saved in the repository.

0. LOT. Find the lot in open data (MapPLUTO: address -> BBL, floors, frontage, depth, class, year; Building Footprints: roof
   height). Copy them into `lot: { bbl, fl, lf, bd, rf, cls, yr }`. The validator complains when you see floors more than one
   apart from `fl`: look again, or explain in `note`.
1. `floors` and `bays` (window columns across the front). Default: `fl`, and one bay per 2.1 m.
2. `storeyH` only if floors visibly differ (a tall shop floor: `[4.2, 3.1, 3.1]`); `baseH` if the door is up steps (steps x 0.19 m).
3. `wall: { mat, colour }`: brick, paintedBrick, brownstone, limestone, stucco, siding. `bands` for floors that differ
   (`{ from: 0, to: 0, mat: 'limestone' }`).
4. `windows` for all floors: `type` flat, arched, segmental, bay, blocked; `w`, `h` in metres (a door is about 2.1 m tall: use it
   as the ruler); `lintel` none, stone, hood, brick; `sill`. `windowsByFloor: { 2: {...} }` for a floor that differs; `skip: [bay]`
   for a missing window.
5. `cornice: { type, colour }`: none, plain, bracketed, corbel. `parapet` height if there is a wall above the roof line.
6. `door: { bay, colour }` and `stoop: { steps, railing }`. A lot with a shopfront has no stoop.
7. `fireEscape: { fromBay, toBay, fromFloor }`.
8. `shopfront: { sign, signBg, signFg, awning, gate, frame, doorBay }`. `sign` is an INVENTED parody name, never the real one
   (rule 4), 28 letters at most. `gate: true` for a rolled-down shutter.
9. `ac: [[floor, bay], ...]`, `wear: { soot, graffiti }` (0 to 1), `roof: ['tank', 'bulkhead', 'chimney', 'dish', 'vent']`.
10. `side: { left, right }`: party (default), blank, windows, mural: only for a flank you can see.
11. `note`: anything unclear in the picture, in one line.

Then: add the lots to a run in `runs.ts`, add the site row (see below), run
`npx vitest run tests/unit/world/facadekit.test.ts tests/unit/world/landmarks.test.ts --maxWorkers=1` and read the faults.

### Filled example (one lot)

```ts
{ lot: { bbl: '3017770011', fl: 4, lf: 8.8, bd: 25.9, rf: 14.7, cls: 'C1', yr: 1906 },
  rec: { bbl: '3017770011', note: 'top floor heads hidden by a tree',
    bays: 4, wall: { mat: 'brick', colour: '#7a3b30' },
    windows: { lintel: 'stone' }, windowsByFloor: { 3: { type: 'arched', lintel: 'hood' } },
    cornice: { type: 'bracketed', colour: '#3a2b24' },
    door: { bay: 3 }, stoop: { steps: 4, railing: true }, baseH: 0.8,
    fireEscape: { fromBay: 1, toBay: 2 }, ac: [[1, 0], [2, 3]],
    wear: { soot: 0.3, graffiti: 0.4 }, roof: ['chimney'] } },
```

### The site row of a run

`site` is the frame of the run in world metres: `(ax, az)` is the RIGHT end of the frontage as seen from the street, `(fx, fz)`
runs along the front toward the left end, `(nx, nz)` points into the lot, `w` is the summed frontage, `d` the lot depth, `block`
the block index. Take them from the placed lots (their `poly`; the first edge is the frontage). The widths of the records must
add up to `w` within 8 percent; they are then scaled to fit. One run = one block face, or the part of it between two hero sites.
`landmarks.test.ts` checks the lots exist and the site lies inside its block.

## Proof run

`quillfeather-row`: lots 3017770012, -11, -10, -09 (block 381, north-facing side, about 160 m north of the start, x 56 to 93,
z -156). Chosen from the lot tiles (NYC Open Data); no hero treatment before. NO PICTURE WAS READ for them: the four records are a
guess from class and year (a 2017 elevator block, a 1906 walk-up, a 2004 three-family, a class M1 lot as a storefront church
"SECOND WIND TABERNACLE"), only to prove the line. Replace them when the owner sends that block.

## Measured

See the seat's report (numbers from `facadekit.test.ts` and from the running game) at the end of this file.

## Not done, known

- Records are per lot with a flat front: no L-shaped plans, no setbacks, no corner lot with two street fronts (use `side: windows`
  for the flank; a true second front needs a second run).
- 'stucco' and 'siding' are painted brick with a tint: the brick pattern still shows through.
- Graffiti is flat dull colour blocks, the shopfront is glass or a gate with a sign board: no painted lettering beyond the sign.
- The HUD names a run when the player stands on it (`areaAt`), because a test requires every landmark row to name its place; the
  map screen does not label runs. Lead's call whether ordinary runs should be silent on the HUD too.
- No tool yet prints a site frame and `lot` facts for a list of BBLs; I did it with a throwaway test (placeLotsDetailed on the
  tiles round the start). Worth a `scripts/dev/facadekit-lots.mjs` before a cheap seat enters 20 lots.
- Checklist by street for the owner's pictures: not started here.
