# DAMAGE: smooth bent-metal car damage (lane DAMAGE, 1 Dec 2026)

STATUS (updated as the lane goes): carDamage.ts written and wired into Vehicle; 12 tests green in
`tests/unit/entities/car-damage.test.ts`; sheets `docs/swarm/teams/sheets/damage-now.png` (before) and `damage-new.png` (after).
Tool: `SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/damage-sheet.mjs <out.png> [--types a,b] [--stages 0,0.15,..] [--hits front,side,rear] [--seeds n]`.

Owner's ask (1 Dec): "the car damage should be less polygon-like, make it like Vice." Style reference only.

## Why the old damage looked polygon-like (seen in damage-now.png)
- Every vertex of the body got its OWN random push (a hash of its position, up to +-16 cm in all three axes), so neighbours
  moved in unrelated directions: shards, not dents.
- Body meshes are non-indexed triangle soups (about 2,300 triangles for a 5 m sedan, 0.3 to 0.5 m triangles) and normals were
  recomputed per face, so each shard shaded flat.
- The same noise everywhere on the car (weight floor 0.35 everywhere): no impact point, a front hit and a side hit looked alike,
  the cabin and glass-line crumpled too.
- The whole car's paint darkened by a flat 0.55 at half health.

## What it does now (src/entities/models/carDamage.ts, hook in carModel.ts, wiring in Vehicle.ts)
See the header of carDamage.ts. Short: impacts recorded per car (car-local point, push direction, share of health) -> ONE smooth
displacement field (crater, rim bulge, crease waves, buckle, pinch, bumper sag), cabin/wheels/interior masked out, normals through the
field Jacobian, one-off midpoint subdivision near a hit (full tier only), vertex-colour scuffing, dead lamps, crack ribbons merged
into the trim mesh. Driving feel untouched (the file reads the contact, never writes physics).

## 15 Dec pass (fresh seat)
- Fixed the red typecheck (carDamage.ts line 542: `im.c.e`, the lamp test read a field of the prepared impact).
- Side dents stop before the unmoving cabin wall (`displaceAt`, `gx` clamp; test added); crease waves softened (0.16 to 0.11, 15 to 11 rad/m)
  and shading normals eased 40 percent back to the clean normal; glass-box mask margin under the sill 0.06 to 0.2.
- `Vehicle.updateDents`: health set from outside with no recorded hit (scripted wreck, loaded save) gets a stand-in nose dent at 0.3 and up,
  so old behaviour holds. `vehicle.test.ts` pin changed: moved-values threshold 0.3 to 0.1 (a local dent moves 4,513 of 20,466 values, not the whole hull).
- DOORS: `carDoors.ts` already knows a dented body: when damage has replaced the body geometry the doors stay SHUT (no cut possible), and a door that
  opens before the first hit is repainted with the body's paint. Damaged doors therefore move with the body panel as part of it (rigid, shut).
- Sheet tool got `DMG_HIDE=trim|glass`, `DMG_LITE=1`, `DMG_FLAT=1` env switches (debug).
- KNOWN FAULT, not fixed: on a flank hit at light and middle damage (sedan, SUV, panel van) a hard-edged BLACK WEDGE shows under the A pillar
  end of the door. Hiding the `trim` mesh removes it, so it is a trim triangle; it also shows with no subdivision (lite) and with all normals sane,
  no flipped winding, no dark vertex colour. Tried and ruled out: cabin-wall clamp, sill mask margin, sinking trim 1.7x, lifting trim, letting the
  outer cabin kit move. Next: print the trim triangles whose centroid is at x 0.85..1.0, y 0.8..1.1, z -1.0..-0.4 before and after `apply` and find
  which kind it is.
- Not done: smoke and fire are not in this file (the game's own effects own them); no paint-darkening tied to the burning stage beyond the wreck tint;
  mid and far levels use the lite path only (no dent); no phone/low triangle numbers beyond the tests' cap check.

## DAMAGE2 (15 Dec, follow-up seat): the black torn patches on side hits, FIXED
- CAUSE (shown by hide-one-mesh sheets and a probe): hiding `trim` removed the patches (taxi, SUV at 0.35: clean). A probe of the trim triangles
  near x 0.7..1.05, y 0.6..1.2, z -1.2..-0.2 found no trim triangle outside the skin, so it was not trim poking through. It was z-fighting: the
  "stop before the cabin wall" clamp in `displaceAt` (the previous seat's) pushed every vertex with |x| > glass edge to the SAME plane x = glass x1 * 0.97 + 0.09.
  Body paint, the dark door seams, sills and handles (trim) all collapsed onto one plane, so the dark trim and the paint fought for each pixel and showed as
  ragged black patches. Front and rear hits are not clamped (they are not near the cabin wall), which is why they looked right.
  Not the cause: the door cards (`kind` cabin, mask 0, never move), decals, glass, normals, winding.
- FIX (`displaceAt`, carDamage.ts): the clamp is gone. Inward travel of any vertex outside the cabin wall is now SCALED (x 0.3 at the full effect: y above 0.28..0.45,
  |x| beyond the glass edge) by a smooth factor, the same for every layer. A scale keeps the order and the gaps between paint and trim, so nothing lands on a shared plane. First
  try (compress past a per-vertex "room") moved trim further than the paint under it and still left a patch at health 1.0: a uniform scale does not.
- RESULT, seen in `docs/swarm/teams/sheets/damage-new.png` (sedan, taxi, SUV, panel van, front/side/rear, 0 to 1): no black patch on any side hit.
  Honest note: flank dents are now shallow (about 0.12 m at most on the door, deeper only where the body is not near the cabin wall); the side hits read as a
  scuffed, slightly creased door with cracked glass, not a deep crater. A deeper side crush would need the cabin wall and its door cards to move too (not done).
- Tests: car-damage, vehicle, car-doors 76 green; `npx tsc --noEmit` clean. The two temporary probe tests were deleted. `carDoors.ts` was not touched.
- Smoke and fire: NOT in the game. `grep` for smoke/flame/burning/wreck finds only: `damageStage()` names ('smoking', 'burning') in carDamage.ts (a label, no effect),
  the wreck paint tint and bonnet lift in `Vehicle.updateDamageVisual` (above `DAMAGE_VISUAL`), dead lamps and cracks. No particles, no fire, no explosion. Not built (brief).
