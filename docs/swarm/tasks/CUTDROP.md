# CUTDROP (seat Mira Castellan), 31 Dec 2026: the cutscene "Drop Off" and its video

STATUS: see "Status" at the bottom for the newest line. Not committed by this seat. Nothing heard, nothing played by hand.

## What it is
The owner's script of 31 Dec (MEMORY.md), word for word: Berk walks past Los Fiesta with the cart in front of the church, asks, bolts
the other way shouting; Los chases and gives up, bent over; the cart goes into Lost Quarter; black 1.2 s; the cart under the elevated
line; cut to Pedro, who shakes his head. Their own running gag: nothing explains the shout, no joke on either man.

## Files
- `src/game/npc/friendsScene.ts`: the scene as data (`DROP_SCENE`: 16 shots, lines, cameras, marks, anchors) and its stage (`DropStage`:
  the two cameo bodies and the cart; the pose `PANT`). In the friends' chunk, so `VITE_FRIENDS=0` and the single file have none of it.
- `src/game/npc/friends.ts`: `stageTake / stageTow / stageEnd / stageReady` (a scene takes the two over), and `installDropScene`.
- `src/game/cutscene/` additions (all optional, old scenes unchanged):
  - `extra.ts`: `addScene / removeScene` (scenes that come and go with other code). `voice.ts`: plays a line's file.
  - `types.ts`: `Scene.anchors / map / stage / voice`; `Shot.lines` (timed captions with a sound file, a gain and a gesture), `follow`
    (the lens goes with an actor), `fadeIn / fadeOut / black`, `hidePlayer`; `Track.cast: 'stage'`, `path` (marks with a speed each),
    `wait`, `faceWho`, `pose / poseAt`; a track with no `at` carries on from the last shot.
  - `Cutscenes.ts`: the above; `said` (every line with its time), `fade`, `caption`, `plan(id)`, `where(who)`, `headShake`.
  - `view.ts`, `cutscene.css`: `.cs-fade`, a black layer the scene sets every step.
- `scripts/dev/scene-video.mjs <sceneId> <out.mp4>`: films any scene (see its header). Voices: `public/voice/scenes/dropoff/`.
- Tests: `tests/unit/game/cutscene-stage.test.ts`, `tests/unit/game/npc/friends-scene.test.ts`.

## Places (real map; anchors in `DROP_ANCHORS`, out = east, south = south)
- church: St. Osric's on Gates Ave, front faces NORTH; pavement z 499.4 (kerb) to 503.6 (fence), clear; a cross street right at its east
  end, so he comes from the west and bolts back west (clear pavement to at least x -660, no trees).
- arcade: Lost Quarter's door (-10.7, 138.2), faces east; a snail ride south of the door, a gumball machine and a board north of it.
- el: Broadway's south-west pavement by the pillar at (467.7, -727.4); the street runs on a slant (0.72, 0.69); a park beside it.
- pedro: his HOME door (-8.36, -97.05) on west Throop.

## How to play it in the game
`__gtaDebug.cutscene.play('dropoff')` (hosted or native build, real map, medium or low or high; not the phone tier). With `?perf=0` add
`&cutscene=1`. It returns false until both bodies have loaded (it asks for them): call again a moment later.

## Lessons
- A free camera 40 to 60 m up looking down made the page grow to 10 GB (twice): keep probe cameras at street level.
- On low, buildings far from the PLAYER are plain boxes: the undrawn player is moved along with the action shot by shot.
- A film is made in parts on fresh pages (one page for all of it runs out of memory).
- STEPPING BY HAND CAN KILL THE PAGE (cost this seat an hour, five dead pages of 6 to 10 GB): with the game's loop stopped soon after
  boot, `step()` calls with pauses between them got slower every call (0.03 s to 10 s for three steps) while the page grew. What works:
  leave the game's own loop running until the moment the scene starts (no stepping while people and streets still load), then
  `stopLoop()`, and between batches of steps await `requestAnimationFrame` (with a short timeout), never a plain sleep.
  Measured: 14 calls of 3 steps with an animation frame each, 25 to 75 ms a call; the same with a 40 ms sleep instead, 110 ms rising to 10 s.
  The cause inside the game was not found.
- On a new game with `?cutscene=1` the opening can start after the script thinks the title is gone; `cutscene.abort()` before `play`.
- A scene must not start before the street life has run once (`Friends.stageReady` checks its clock).
- The owner changed the voices mid-task (second takes, same file names, los-05 and los-06 gone): lines were re-timed from ffprobe.

## HOW TO MAKE ANOTHER VERSION (for a new seat)
1. A scene is a `Scene` object (`src/game/cutscene/types.ts`): `id`, `map: 'real'`, `anchors` (world points; `out` = east, `south` = south,
   both in metres from the anchor), `voice` (folder under `public/`), `shots`. Copy `DROP_SCENE` in `src/game/npc/friendsScene.ts` under a
   NEW id (say `dropoff-b`) in a NEW file beside it, and register it as `installDropScene` does: `addScene({ ...scene, stage: new DropStage(f) })`
   (one more line in `Friends`' constructor next to `installDropScene(this)`; take it out again in `dispose`). Do not edit `DROP_SCENE` itself.
2. The stage gives two actors, `who: 'berk'` (always with the cart) and `who: 'los'`, on tracks with `cast: 'stage'`. A track with `at`
   puts the actor there (a cut); without `at` he carries on. `path: [[out, south, metres a second], ...]` is his way; `wait` delays it;
   `faceWho` turns him to the other; `pose: 'pant'` (Los only) bends him over once he stands. The player (Pedro) is `who: 'player'`;
   `hidePlayer: true` on a shot leaves him undrawn, but KEEP him within about 30 m of what is filmed or the buildings there are plain boxes.
3. Lines: `lines: [{ at, who, line, audio: 'berk-16.mp3', gain, hold, react: { who: 'berk', kind: 'shout' } }]`; `at` is seconds into the
   shot. A file must fit before the shot ends (lengths: `ffprobe`; the test `friends-scene.test.ts` shows the check). Files and what each
   says: `public/voice/scenes/dropoff/README.md` (berk-15..18 are the newest shouts).
4. Cameras: `from`/`to`/`look`/`lookTo` [out, up, south], `fov`, `seconds`; `follow: { who, mode: 'look' | 'both' }` measures them from the
   actor's feet instead; `fadeIn`, `fadeOut`, `black: true` (a hold).
5. Film it (nothing else heavy running; one film at a time on this box):
   `scripts/swarm-render.sh node scripts/dev/scene-video.mjs <id> <out.mp4> --q low --fps 12 --size 960x540 --seg 5 --frames <scratch dir> --sheet <sheet.jpg>`
   Add `--voice voice/scenes/dropoff` when the id is not `dropoff`. `--every 6` first for a quick look at the staging (no video is joined
   then; look at the pictures in the frames folder). `--only 2,3` films only those parts; `--join` joins what is in `--frames`.
   MEASURED at 24 a second and 1280x720 on low: about 10 s a picture (the steps between pictures cost as much as the drawing), so the
   60 s scene would take about 4 hours; at 12 a second and 960x540 expect roughly a quarter of that or less (NOT measured). Each part also
   boots a fresh page, about 3 minutes. A part whose page dies is begun again from its first missing picture, three times at most.
6. Seen working (1 Jan 00:05, pictures of the first 16 s, `prevA.jpg` in this seat's scratch folder): the church wide shot, Berk passing Los with the cart
   by the fence, Berk turning back and walking up, the two-shot with the caption "Hey man help me pull this cart?". NOT seen by anyone:
   everything from "Sure bro" on (the bolt, the chase cameras, the panting pose, the arcade door, the fade, the elevated line, Pedro's
   head shake). Expect to move marks there.

## Status
- 00:30 UTC 1 Jan: STOPPED on the lead's word (three other seats make versions). tsc clean; tests pass (numbers in the hand-back). NO video
  and NO contact sheet exist: `docs/owner/dropoff-cutscene.mp4` was never written. The scene plays in the game by
  `__gtaDebug.cutscene.play('dropoff')`; only its first four shots have been looked at. `scripts/dev/cameo-check.mjs` was NOT run.
  Not built: the scene as the opening of the drop-off bit in the world (hook: in `friendsDropOff.ts` `begin()`, when the player is within
  about 60 m of the church, call the game's `Cutscenes.play('dropoff')` through a host callback instead of the 'come' state; `Friends`
  has no handle on `Cutscenes` today, so it needs one line in main.ts). `public/voice/scenes/dropoff/` is copied into every hosted build,
  also with `VITE_FRIENDS=0` (files only; the check looks for other words and would pass).
