# BODY5 (24 Dec): trousers, waists, shoulders, neck and leg length, face colour. Seat: Noor. Status: done (partial items below).

## Done
- Trousers (`pedLegs.ts`): each cut has a line (`CUTS`: seat, thigh, knee, calf, hem): jeans, slim, baggy/wide, flare, crop, trousers, straight, cargo, joggers, leggings. Calf curve, thigh follows the person's own leg. Same triangles.
- Women's waists (`womanWaist` in `pedMesh.ts`): adults and elders, by garment and body type. Waist/hip measured on dressed tees: avg .83, pear .78, soft .85, heavy .87, obese .92.
- Men's waistband flare reduced (dead seat-row code removed); shoulder slopes about 2 cm; neck radius from `neckCm` (`pedFrame.ts`).
- Faces: the pale/pink bands under the eyes and at the mouth were the mid level's few big triangles under each eye catching the sun (shading normals), not holes. `softFaceNormals` (mid and far) turns them to a smooth head shape. Also pink lid rim, pale highlights, shade, blush and warmth now follow the person's own skin (`pedPaintShared.ts`, `pedPaintFace.ts`).
- `pedround4.test.ts`: the two old straight-taper limits replaced by per-cut limits (lead's decision, said in the test); second difference limit .006 to .015; flare may have hem wider than knee and hem gap > .015.
- `scripts/dev/base-sheet.html`: `bots`, `tops`, `sunaz`, `magenta` params. `scripts/dev/body5-shoot.sh`: twelve-adult sheet.

## Not done
- `legK` not applied (leg joint heights; feet would slide with the walk clips).
- Waistband corner: still about 1 cm on the broadest man. Hands poke into hips of wide women (older than this round). Ragged hip sides on the pear woman at close level. Pale paint band across hips on striped sweats.
- Game close-ups of dark faces under a low sun not repeated in the running game.

## Sheets (`docs/swarm/teams/sheets/`)
body5-front/back/side.png, body5-mid-*.png (before over after), body5-faces-before/after.png (hi and mid, sun at 75 and 160 degrees), body5-ingame.png (grid, low, 13:00).
