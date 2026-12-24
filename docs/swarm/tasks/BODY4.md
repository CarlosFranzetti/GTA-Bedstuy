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
- `pedLegs.ts`: tube outer side follows the hips; waistband tucks in.
- `VITE_NO_FRAME=1` gives the old bodies for comparison sheets. Sheets: `docs/swarm/teams/sheets/body4-{front,back,side}.png`.

## Numbers
Probe on 16 men and 16 women of the fixed cast, bind pose, close level; table and checks in the report. Targets: CHECKED-ANSUR in
`docs/reference/anatomy-trunk.md` (bideltoid/hip about 1.48 men, 1.27 women).

## Not done
Trousers are still straight tubes (no knee or seat shaping); no change in side view; `neckCm`, `legK` still not applied; no in-game look.
