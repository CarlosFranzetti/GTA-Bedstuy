# FACES5 (Mirela Voss), round 21: faces that read as masks

Status: done, tests green, not deployed. Seen only in pictures on this box (software rendering).

## Causes found (layers switched off one at a time, `scripts/dev/faces5-sheet.mjs ... off=tex,ao,eyes,env,morph`)
1. Brows: the same solid near-black bar on nearly everyone.
2. Eyes: four painted shade layers stacked (socket, brow ridge, eye band, under-brow) plus a heavy lash line and crease: a dark band.
3. The two eye patches overlapped about 1.4 cm over the nose bridge and drew crossed creases under the eyes; decimated-mesh ledges at the close level.
4. A standing smirk on nearly everyone (mouth corners up 5.6 mm on average, painted lift, bright lower lip).
5. Blotchy cheeks (fixed red over every skin), deep skin crushed by the shade tint.

## Changes
- Brows rewritten, per person weight, density, arch, slant, length, gap (`pedPaintFace.ts`).
- Eye shading cut to about a third; nostrils, lid crease, lip highlight, mottle and blush lowered.
- Shade and highlight tints follow the person's own skin lightness (`pedPaintShared.ts`).
- Mouth corners 3.2 mm mean (`pedHead.ts`); painted lift only for grin and amused.
- Eye patches stop at the midline; triangles reaching it are kept (`pedEyes.ts`). This also closes a pin hole on the nose bridge that one of the sheet people had before.
- Close-level face and patch-rim normals turned 0.4 toward a smooth head (`pedMesh.ts`, `HI_SOFT`).
- Beards mixed with skin, strand by strand; near-black hair given some strand light.
- `tests/unit/entities/fixtures/spikes-looks.json` rewritten with `SPIKES_WRITE=1` (vertices and normals moved by design).

## Measured
- Paint of a new look at 512, median of 60 bakes, three alternating runs: before 440 / 479 / 476 ms, after 482 / 465 / 474 ms: no difference beyond noise.
- Single file 11,206,138 -> 11,207,062 bytes (+924).
- In game, low, real map: 469k triangles (before this seat's work a boot gave a similar figure); no page errors.
- tsc clean; entities 1,342 passed, 4 skipped; textures and eyes green after the last paint edits.
- No new draw calls or textures per person; triangle ceilings unchanged.

## Pictures
`docs/swarm/teams/sheets/faces5-1.jpg` (24 people, 1.2 m, shade and sun), `faces5-2.jpg` (8 people in the running game, 2.6 m, low).
The in-game row is weak evidence: only some of the eight face the camera (`scripts/dev/faces5-game.mjs`).

## Still weak
- Hair shells are flat caps with a ruled front edge; hats float a little. This is now the biggest mask and sameness cue.
- Beards are shells with jagged edges round the mouth.
- Seen from three-quarter, several eyes read pale with little iris (before too; the softer brows make it show more).
- People still differ mostly by skin, hair, hat and beard at 2.6 m; face shapes are close. Women's brows are faint on light skin.
- The harness night light is too bright to judge night.

## Lead's check (25 Dec)
- Sheet 1 looked at: brows, eye band and mouths are better on all 24; nobody got worse in the eyes. Beards are now two-toned where the painted moustache meets the dark shell, and the grey caps have a torn front edge: both go to the next seat, HAIR. Sheet 2 proves little: few faces, low setting.
