# CUTA: cutscene "Drop Off", version A "THE CHASE" (scene id `dropoff-a`), 1 Jan 2027
Film `docs/owner/dropoff-A.mp4` (68.4 s, 960x540, 12 a second, low, 22 voice files). Sheet `docs/swarm/teams/sheets/cuta-shots.jpg`.
Code `src/game/npc/dropSceneA.ts` (+ one line and one import in friends.ts); test `tests/unit/game/npc/drop-scene-a.test.ts`.
Seen in pictures only: nothing heard, not played by hand.

- Chase: his speed by stretch 2.8, 3.8-4.8, 5.4-6.4, 7.6-9.2 m/s; three rounds, then berk-18 over Los's shoulder.
- Weak: Los's "bent over" is only a small sag; a cart shot at the bolt is odd (cardboard box in front); a bin crosses round two;
  a passer-by runs alongside in round three; flat yard behind him there; Pedro's head shake is small.
- FAULT in the base scene (not edited): `PANT.lean` 0.92 tips a realistic body BACKWARDS; forward (negative) that far stretches
  the neck, because the head does not follow the torso. `DROP_SCENE`'s collapse camera is also anchor-relative ('look' mode).
- Do not read `DROP_SCENE` or extend `DropStage` at module load: friends.ts and friendsScene.ts import each other.
- To re-film some shots: delete their frames and run scene-video.mjs again with the same --frames.
