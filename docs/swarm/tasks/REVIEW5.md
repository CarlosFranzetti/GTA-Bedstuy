# REVIEW5: the change from 2d5a4961 to 9ceff372 (all of it is on origin/master)

Seat REVIEW5, Nadia Okonkwo. 26 Dec 2026. Status: DONE. Reading only, no source changed. Nothing run in the game.

## Findings, most serious first
1. NEW GAME KEEPS THE OLD MISSION PROGRESS (regression from `c8ce5325`, live). `src/main.ts` ~980-990.
   New game used to reload the page (the new random look differed); now a player who is already Pedro gets `pendingLook = null`,
   so no reload. `newGame` only calls `clearMissionData()` and `missions.story.reset()`: `missions` keeps completed jobs, its cash
   and any running job in memory (`restore` is only called at boot and by a save load), and the next autosave writes them into the
   new game. The opening cutscene also does not play (`openingDue`, line 538, is read at boot only) and turns up at a later reload.
   Steps: finish one job, menu, New game: the job still shows done and is not offered again.
   Confidence: high. A scratch test of the same calls on `MissionSystem` kept `completed: ['a']`; not tried in the running game.
   Fix: in `newGame`, `pendingLook = { ...PEDRO_LOOK };` always (the old reload), and before `clearMissionData()`
   `missions.restore({ v: 1, completed: [], cash: 0 });` (the reload's own autosave otherwise still holds the old jobs).
2. PHOTO TILES ARE SHIPPED BUT NOTHING USES THEM. `photoWall` / `photoGround` / `photoSlot` have no caller in `src/`.
   `lotTone.ts:13,519` imports `photoUniforms`, so the hosted build emits 30 JPEGs (1,485,910 bytes, never fetched; native
   downloads include them) and every facade sheet shader carries two more array samplers and a branch. High (grep); cost not
   measured. Fix if not wired soon: take the `photoTiles` import and shader branch out of `lotTone.ts`.
3. HALF OF `AoProxy.ts` IS DEAD. `Pipeline.ts:660` always gives GTAO its G-buffer, so `attachToPipeline` always returns false and
   `aoActive` stays false. Unused: the `ao` scene and its per-cell meshes, its `onBeforeRender` reach test, the people copies
   (`mirrorPerson`, `mirrorGroup`), `attachToPipeline` and `main.ts:552,586`. High. Fix: delete; keep the shadow half.
4. THE CAMEO'S BODY IS PINNED FOR THE SESSION after the first approach (realistic people on): `rocketStock.ts:99` `want` pins, so it
   is never rotated out nor shrunk, and `cameoOutfit.ts` adds a full-size night canvas (1024 x 1792 on the full set, about 7 MB
   plus about 10 MB on the card with mipmaps: arithmetic, not measured). Memory budget only, not a leak. High by reading.
   Fix: let `want` for a cameo be released when he is removed. If it is ever unpinned, `freeTemplate` must also dispose the night
   texture (today it only disposes the day one).

## Looked at and refuted, or nothing found
- Old saves keep their stranger; `cast` / `outfit` survive `cleanLook`; load of another look still reloads.
- Flyer errand, hours, protection (hit, shot, car, police, lock-on, crowd removal), dispose of sign, posters, prop hands.
- `SceneDepthPass`: targets and depth textures are disposed and rebuilt on quality change (read against three 0.186).
- Trains hidden indoors are restored by every exit path (`use(null)`).
- Cameo glb and pictures carry no Exif or personal metadata; no new HTML from outside text, no new outside request, no email,
  phone or house number in the added lines of `src`, `vite.config.ts`, the bake scripts or `cameo/`.

## Read
The `src` diff (all but the two new shops' room files), `vite.config.ts`, `cameo/README.md` and index files, the diffs of
`rocketbox-bake.mjs` and `rocketbox-paint.mjs`. NOT read in full: `rocketbox-mcbibbims.mjs` (only head and a search),
`retailRooms*.ts` diffs, the photo JPEGs as pictures, the tests. Not verified: anything on screen, any timing.
