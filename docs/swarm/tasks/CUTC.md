# CUTC (seat Noor Halvorsen), 1 Jan 2027: "Drop Off", version C, "fast cuts"

STATUS: DONE. Film 67.1 s, 960x540, 12 pictures a second, low; seen only as still pictures. Nothing heard, nothing played by hand.

- Scene `dropoff-c` in `src/game/npc/dropSceneC.ts` (base stage, anchors and marks); one line in `friends.ts`. Play: `__gtaDebug.cutscene.play('dropoff-c')`.
- Every shout its own cut, nearer each time; Los's still face between; wheels; a passer-by; silence after the big one; smash to black.
- Berk's speed by round: 3.4, 4.9, 6.6 m/s.
- Film `docs/owner/dropoff-C.mp4`, sheet `docs/swarm/teams/sheets/cutc-shots.jpg`.

## Found while filming
- The base pant pose leans a realistic body BACKWARDS and stretches the neck (torso and head are sibling bones). Fixed for `dropoff-c`
  only (`StageC` in `dropSceneC.ts`); `DROP_SCENE` and any version using `DropStage`'s pose still have it.
- Base shots `sure` (lens inside something), `collapse` (Los out of frame: `follow` needs 'both'), `far-off` (Los out of frame) and
  `arcade` (he does not reach the door in time) are overridden here.
- `friends.ts` and `friendsScene.ts` import each other: a scene file must not read `DROP_SCENE` at top level.
- `friends-scene.test.ts` was not re-run by this seat.
- Disk was nearly full (about 600 MB free) on 1 Jan 04:00; part 4 crashed out of memory several times before it filmed.

## Weak
- Far-off shot: Berk is hard or impossible to see past the trees; only his voice and Los's back carry it.
- No mouths move. The passer-by is seen but her head turn is slight.
- Side of the pavement east of the church reads as bare flat ground in the `away` shot.
