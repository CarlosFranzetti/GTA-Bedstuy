# COYOTTOIN (seat Ines Calloway): Coyotto becomes a place you walk into (31 Dec 2026)

STATUS (17:40 UTC): BUILDING. Nothing committed by this seat, nothing deployed, nothing seen yet. This file is kept current.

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

## main.ts
None needed so far.

## Not done / not verified
Everything, until the lines below say otherwise.
