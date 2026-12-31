# ARCADE3: LOST QUARTER more interesting, outside and inside, and Lil Dee (seat "Rosa Quintero", 31 Dec 2026)

Status: DONE, not committed by this seat, not deployed, not seen by the owner. No main.ts lines. Owner's words: "I WANT SOMETHING A
BIT MORE INTERESTING FOR LAST QUARTER OUTSIDE AND INSIDE. some cig smoke inside maybe and a little dude that comes and talks shit
to you unless youre playing something".

## What is in
- Front (`interiors/arcade/front.ts`): neon name with a stuttering Q, projecting coin sign, chasing bulbs (some dead), a machine in
  the window with an attract screen, hand-lettered glass, Turbo Snail ride, gumball machine, sandwich board, bills and stickers,
  light on the pavement at night, painted shutter when shut.
- Room (`dressing.ts`, `booth.ts`): change booth with glass and an attendant, prize shelf, broken claw machine (OUT OF ORDER), pay
  phone, mop and wet sign, taped cables, worn carpet path, missing ceiling tile, duct, notices, coloured tube light, ashtray curl
  and haze (both off on the phone tier).
- Lil Dee (`dee.ts`): 28 lines, 4 comebacks (F), follows a few steps, silent while a game is up, "that's it?" after, quiet 75 s after
  a new best score (localStorage keys ending .hi, hiscore, highscore, best), silent when shut. Adult body `Male_Adult_17` at 0.9;
  attendant `Female_Adult_03`.
- Small edits: `room.ts` (loads the two, their colliders). Speaks through CLUB3's `RoomDeps.fx.say`. Test
  `tests/unit/game/arcade/arcade3.test.ts`; `arcade.test.ts` front draws now 4 and 4 (were 2 and 3).

## Measured (low, software drawing, stepped by hand)
- Front: 4 meshes drawn open at night or shut (3 by day), about 2.4k triangles; sheet 2048x1024.
- Room: +10 draws (111->121 door, 70->80 machine, 75->85 booth), +5.7k triangles (49.5k->55.1k, 35.4k->41.0k, 39.1k->44.7k).
- Pictures: `docs/swarm/teams/sheets/arcade3-outside.jpg`, `-inside.jpg`, `-dude.jpg`. No page errors.
- Shots: `node scripts/dev/arcade3-build.mjs <dist>` then `scripts/dev/arcade3-shoot.mjs` (the throwaway build puts `interiors` in
  `__gtaDebug`). The HUD's "F Enter HOME", map and tutorial card in the caption shots are stale: the frame loop is stopped.

## Weak / not verified
- No phone, real graphics card, Electron; nothing heard or played by hand. Medium and high not measured.
- The snail, gumball machine and sandwich board have no colliders (people walk through them).
- Captions use the house toast (2.6 s): short for the longer lines.
- A new best score in STAB (another site) or a laserdisc cannot be seen; the other games only if they store under those key names.
- Dee walks straight lines on the open floor, no pathfinding; the player can walk through him.
