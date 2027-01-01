# CUTB (seat Noa Vance), 1 Jan 2027: "Drop Off", version B, "deadpan"
- Film: `docs/owner/dropoff-B.mp4` (74.4 s, 960x540, 12 a second, low). Sheet: `docs/swarm/teams/sheets/cutb-shots.jpg`. Nothing heard, nothing played by hand.
- Scene `dropoff-b` in `src/game/npc/dropSceneB.ts` (base anchors and stage; black, el, pedro shots reused, arcade path shortened); one line in `friends.ts`.
- Play: `__gtaDebug.cutscene.play('dropoff-b')`. Test: `tests/unit/game/npc/friends-scene-b.test.ts`.
- One locked long lens (`AVENUE`) returned to four times; Los small in front, Berk further and faster (3.8, 5.4, 7.2 m/s).
- The base stage's 'pant' leans Los BACK and stretches his neck; B overrides it (`DropStageB`). The base scene and other versions may still have it.
- Filming: a fresh page that starts on the long lens has no trees for a few seconds (choose `--seg` so no part starts there). `scene-video.mjs`
  needed `--bypass-lock` on its vite (added) or a second film's server refuses to start. `pkill` on the script does not stop it: its retry carries on.
