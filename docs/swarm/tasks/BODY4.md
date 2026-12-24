# BODY4 (24 Dec): shoulders, waist and hips by person

Owner: "the bodies have the same width shoulders and hips". Seat: Imani (BODY4).

## Cause (from the code)
`bodyTypeOf`'s shoulder, waist and hip factors are only used by the old deformers (off since 23 Nov); `shoulderK` was drawn and never
applied. Width came only from the sex shape and the muscle by weight grid. Trousers are tubes sized from the thigh, not the hip.

## Done
- `src/entities/models/pedFrame.ts` (new): per person shoulder, waist, hip factors (from the seed; pear, apple, straight, broad);
  x only; arm joints move with the shoulder; leg joints unchanged. Kids none, teens nearly none. 13 percent of adults have a garment
  a size out (cloth ease only).
- `pedMesh.ts`: applied after `applyBuild`; joints in `gridJoint`; arm splay for wide hips; coat waist ring.
- `pedLegs.ts`: tube outer side follows the hips; narrow hips narrow the whole leg;
  tapered cuts narrow to 7 percent at the knee and 11.5 percent more to the hem (the limits pedround4 allows). Barely visible.
- `VITE_NO_FRAME=1` gives the old bodies for comparison sheets. Sheets: `docs/swarm/teams/sheets/body4-{front,back,side}.png`.

## Numbers
Probe on 16 men and 16 women of the fixed cast, bind pose, close level; table and checks in the report. Targets: CHECKED-ANSUR in
`docs/reference/anatomy-trunk.md` (bideltoid/hip about 1.48 men, 1.27 women).

## Next round, ranked
1. Trousers: a real hip-to-ankle taper and a shaped top (the waistband ends in two square corners on broad men). Needs the taper limits
   in pedround4 reconsidered (8 and 12.5 percent), which is the lead's call.
2. Women's tops hang as boxes: fit at the waist (a per-top waist pull, not only the body's).
3. Shoulder line: broad builds read as a padded square; slope the corner.
4. Coat, apron and skirt hems do not follow the frame below the hip.
5. `neckCm` and `legK` still not applied; side view unchanged; no look in the running game.
