# COYOTTOIN (seat Ines Calloway): Coyotto becomes a place you walk into (31 Dec 2026)

STATUS (31 Dec, later): ALL CODE WRITTEN, `tsc` clean, 16 new unit tests pass (`tests/unit/world/coyottoin.test.ts`, `tests/unit/game/npc/coyottoin.test.ts`).
In-game pictures: being taken (`scripts/dev/coyottoin-shoot.mjs`). Nothing committed by this seat, nothing deployed, not seen by the owner.
To continue if this seat stops: run the shoot script on a frozen copy (`--root`), look at the frames, fix what is wrong, measure low and medium.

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

## main.ts
None needed so far.

## Not done / not verified
Everything, until the lines below say otherwise.
