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
