# COYOTTOIN (seat Ines Calloway): Coyotto becomes a place you walk into (31 Dec 2026)

STATUS (31 Dec, about 19:00 UTC): BUILT AND SEEN in the running game (hosted dev build, real map, low and medium, software drawing,
stepped by hand). Not committed by this seat, not deployed, not seen by the owner. No phone, no real graphics card, nothing heard,
no gamepad, the desktop app not run. `src/main.ts` needs NO lines.

## Plan (files)
- `src/world/interiors/coyotto/config.ts`: three-free facts: ids, hours (15:00 to 04:00), the two app addresses, the floor plan.
- `src/world/interiors/coyotto/art.ts`: the room's one painted sheet (wood, floor, bottles, the neon coyote, the RA-NYC banner, the
  DISCOGS STREAM poster, the photobooth sign, tiles).
- `src/world/interiors/coyotto/room.ts`: the bar room on the shop kit (3 draws of static things): long bar that bends to the east wall
  at the far end, stools, decks ON the bar by the bend (two turntables and a mixer, no booth), three diner booths on the west wall,
  photobooth by the back, three bathroom doors in the back wall.
- `src/world/interiors/coyotto/wc.ts`: the large bathroom (`coyotto:wc`, three or four people) and the tiny single one (`coyotto:wc1`).
- `src/world/interiors/coyotto/photobooth.ts`: four frames of the player, a strip on screen for a few seconds, kept nowhere.
- `src/world/interiors/coyotto/install.ts`: puts the rooms on the door list. Called by `game/npc/crowd/crowd.ts` when the front goes
  up (it knows where the wall is). Switch: `VITE_COYOTTOIN=0` (and it needs `VITE_HOSTED=1`, `VITE_CROWD` on, the real map).
- `src/game/npc/coyottoInLines.ts`, `coyottoInFolk.ts` (bartender, the evening crowd inside, the bathroom people), `lalila.ts` (dogs).
- Small edits: `interiors/defs.ts` (three ids), `interiors/ambient.ts` (room music), `crowd/crowd.ts` (install, shutter, doorman's
  lines), `crowd/coyottoFront.ts` (a shutter, the neon painter exported).

## The owner's two apps (found in his public repositories, cloned read-only to /home/user/carlosfranzetti/)
- RA-NYC: `https://ra-nyc.vercel.app` (ra-nyc/README.md line 5, "Live at").
- Discogs Stream: `https://discogs-stream.vercel.app` (NOT in its README or vercel.json; it is in discogs-stream/docs/HISTORY.md and
  `.claude/skills/prod-check/SKILL.md`). Neither address was opened from here.
- Colours used: RA-NYC near-black `#08090A`, white block with black "RA", cyan `hsl(186 92% 52%)`; Discogs Stream dark blue-black
  `hsl(220 15% 8%)`, blue `hsl(200 90% 50%)`. Drawn by us; no logo file of theirs is used.

## Seen and measured so far (low tier, real map, software drawing, stepped by hand; 31 Dec about 17:40 UTC)
- Street door at 10:00: prompt "Closed. Coyotto opens 3 PM to 4 AM", no entry, shutter down. At 22:00: "F  Enter COYOTTO", shutter up.
- In by the door: room `coyotto`, nine of the crowd plus the bartender on realistic bodies, both dogs. No page errors.
- Low: 35 to 45 draws, 30k to 47k triangles in every view of the bar; big bathroom 29 draws, 18k to 20k triangles.
- Longest room update on the way in: 1.18 s (the step that builds the room behind the black screen; the box had a load of 9).
  The room's own geometry and light bake take 0.10 to 0.18 s in node; the rest is being looked for (medium run).
- The regular spins from the customers' side when asked (`spinning` = front), the bartender from behind (back); records turn then.
- Lalila: prompt "F  Pet Lalila", line with her name on screen, health +2, state petted then follow (1.7 m) then home, sitting.
- Photobooth: prompt, player locked for 4.5 s, four frames, strip on screen, gone after 6.5 s, nothing in localStorage.
- Banner and poster: the action key called `window.open` with the two addresses, `_blank`, `noopener,noreferrer` (stubbed in the script).
- Drink at the bar: $6. Big bathroom by its door: four people. Back to the bar, out to the street at (7.9, 147).
- Fixed after looking: Lalila's whole muzzle was white (now grey only round the nose, lips and chin); walls a little lighter;
  a bathroom light burnt out one raised arm; two of the bathroom people stood in the stall doors.

## Final numbers (two low runs, one and a half medium runs; whole frame)
| | bar room, all views | big bathroom |
|---|---|---|
| low | 35 to 45 draws, 30k to 46k triangles | 29 draws, 18k to 23k |
| medium | 43 to 52 draws, 45k to 76k triangles | not measured (see below) |
Budgets asked: medium under 110 draws and 160k, low under 90 and 100k: inside both, with nine of the crowd, the bartender, two dogs.
- The longest room update on the way in: 0.48 s (low), 0.55 and 0.70 s (medium), 1.18 s once on low with the box at load 9. It is the
  one step at full black that builds the room. Of it 0.36 to 0.52 s is the host's `onChange` (the room's record starting, the same
  call every room with music makes); the room's own build is about 0.1 to 0.2 s. No other step over 0.1 s.
- Medium: the first full run never booted (other seats' jobs had the memory: car files failed to allocate, 15 minute timeout); the
  second took 19 pictures and then the page crashed in the script's photobooth step (it drew 100 full frames in a row); a third run,
  photobooth only, was clean on medium: four frames, strip shown, 842 MB of heap. So the bathroom, the links and the walk back out
  were seen on low only.
- Sheets: `docs/swarm/teams/sheets/coyottoin-bar.jpg`, `-booths.jpg`, `-lalila.jpg`, `-back.jpg` (medium frames where they exist, low
  for the strip, bathroom, banner close-up and the game's own camera). Tool: `scripts/dev/coyottoin-shoot.mjs` (`--root` a frozen
  copy, `--only photo`).

## Weak points, seen or known
- People in rooms have no bodies in the world (as in the shops and the arcade): the player can walk through them and the dogs.
- The game's own camera at the bar ended up behind the bartender looking back at the player in one picture (`own-bar`): people are
  not camera blockers.
- The player's model stands in the photobooth, he does not sit; his own pose does not change between frames (the lens does the silliness).
- Lalila is a low-polygon dog of tubes: black, deep chest, folded ears, grey nose and chin, brown eyes, pale collar with a tag. The
  eyes are small; from across the room she reads as a black dog with a pale collar. Petting heals 2, once a visit.
- The single bathrooms are free about 2 times in 5 (changes every ten game minutes): going into the tiny room was tested by unit
  test only, not seen in a picture.
- Sitting in the booth (the `couch` spot), the doorman's new lines, a gamepad, touch: not tried in the running game.
- The Discogs Stream address is not in that repository's README or vercel.json (it is in its docs); neither address was opened.
- The pavement crowd and the people inside are the same names on different figures: both exist at once (one cannot see both).
- Walls are quite dark above the dado; his eye decides.

## Tests
- `tsc` clean. New: `tests/unit/world/coyottoin.test.ts` (9), `tests/unit/game/npc/coyottoin.test.ts` (7).
- Passed with them in one run: `game/npc/crowd.test.ts`, `world/coyotto2.test.ts`, `world/interiors.test.ts`, `world/club4.test.ts`,
  `game/arcade` (73 tests in all). `crowd.test.ts` pins the front at 2 meshes: the shutter is therefore added by `crowd.ts` only when
  the inside is installed (`addShutter`), not built into the front. That move was made AFTER the in-game runs: the shutter's flag was
  read in the game (down at 10:00, up at 22:00) with the earlier placing, and the shutter itself was never looked at in a picture.
- NOT RUN to the end: the whole `tests/unit/game/npc` folder (stopped by its 20 minute limit on the busy box, no result), the other
  `tests/unit/world` interior files, a hosted build, the single-file build's size, a build with `VITE_COYOTTOIN=0`.

## main.ts
None needed so far.

## Not done / not verified
Everything, until the lines below say otherwise.
