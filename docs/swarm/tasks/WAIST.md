# WAIST (Ilse Brandt), round 19: pale slit at the front waist

Status: fixed; entities and textures tests running (results below when done). Not deployed, not seen in the running game.

## Cause (measured, not the paint and not an underlayer: it is see-through)
1. The trousers' seat panel (`pedSeat.ts`) ends on the cut edge of the body but its rows were weighted to the hips only; the body above is shared between hips and torso. Walking and running, the torso leans and twists and the two part (the slit).
2. Long coats and skirts: `noFoot` (pedMesh) cut the trunk away up to waist + 5.2 cm, above the top of the coat (waist + 5 cm). Open even in the bind pose.
3. The hem band of jackets, hoodies, cardigans was weighted to the chest only.

## Fix (no new geometry or draws)
- `edgeSkin` in `pedSeat.ts`: the panel's upper rows take the body edge's own weights; top row tucked 7 mm up, 3 mm in.
- `seamSkin` / `seamTop` in `pedMesh.ts` (uses `followSkin`): hem band and the top 10 cm of skirts and coats move with the skin.
- `noFoot` coverTop: waist + 5.2 cm to waist + 1.2 cm.

## Measured (scripts/dev/waist-sheet.mjs: 64 street people, walk and run, 4 phases, 3 yaws, arms hidden; see-through pixels, 2.5 mm each)
- close level: 125,864 before, 9,911 after (-92%). Mid level: 124,378 before, 11,203 after (-91%). The rest, looked at on the six worst, is bag cords, strap gaps and band corners.
- Sheet (walking, front/side/back, before and after): `docs/swarm/teams/sheets/waist-1.jpg`.
- Test: `tests/unit/entities/waist-closed.test.ts` (rays into the belly): old code 3 of 4 people red.

## Not fixed
- The small lighter fold at the trouser fork: it is lit cloth, not a hole, and this change does not touch it.
- Older, found on the way: NaN positions in the FAR level of some women (harness people 17, a dress, and 35, a tracksuit with no hat); it was there before this change.
