# ARCADEIN: the arcade as a place in the game (seat "Theo Lark", 31 Dec 2026)

Status: built, not committed, not deployed, not seen by the owner. main.ts lines below are NOT in yet.

## What is in
- **Where:** Throop Ave WEST side, front wall x = -10.7, door z = 138.2, on tax lot 3017910048 (PLUTO has it vacant; the city builds a
  house there). Next door to Dripp & Sons (COYOTTO2, lot 3017910049), up from and across from Coyotto. First claim was 049; moved.
- **Outside** (`src/world/interiors/arcade/front.ts`): painted ground floor, neon LOST QUARTER sign (SIGNS2 painter), window, door,
  flyer board, shutter when closed. Hours 12 noon to 2 AM. Real map, hosted and desktop builds only.
- **Inside** (`room.ts`, `content.ts`, `merge.ts`): the arcade page's own room, cabinets and art, imported from `arcade/src`, baked
  into few meshes; loaded on first entry. Three working cabinets, three dead ones, change machine.
- **Playing** (`src/game/arcade/screen.ts`): PHONYIX full height, aasssMASTER widescreen, STAB a card with Berk Doan and a link that
  opens only on a click. Games run in a same-origin blank iframe (keys reach them, not the city). Esc / Q / pad B or Start / button.
- **Money:** the wallet holds whole dollars, so a quarter is a `quarter` item: $1 changes into 4 (cash -$1 per four plays). Not
  "cash -$0.25". STAB's card is free. A short coin flight instead of the page's hand animation.
- **Page:** `arcade/src/room.ts` takes the arcade's name (default still LOST QUARTER), `art.ts` poster likewise. Page builds and its
  check passed (desktop).
- NAME: the brief says LOST QUARTER; the standalone page says LOST QUARTER. One constant in `src/game/arcade/config.ts`. Ask the owner.

## Switches
`VITE_ARCADE=0`: nothing installed. The single-file build carries none of it.

## main.ts (lead)
1. After `panels.register({ id: 'credits', ... })`:
   `panels.register({ id: 'arcade', isOpen: () => document.body.classList.contains('arcade-open'), close: () => window.dispatchEvent(new Event('arcade:close')) });`
2. In `new Interiors({ ... })`, beside `onWait`:
   `onPlay: (p) => { game.paused = p || document.hidden || menu.isOpen; gamepad.paused = p; audio.setPaused(p); if (!p) input.endFrame(); },`
3. The visibility listener near the end:
   `document.addEventListener('visibilitychange', () => { game.paused = document.hidden || menu.isOpen || document.body.classList.contains('arcade-open'); });`
Without 1 the pointer stays captured over the game and Esc is fine but the Walk away button is not reachable by mouse; without 2 the
city runs on behind the game (the player is held).

## Checks
`npx vitest run tests/unit/game/arcade` (5); interiors, arms, inside3, inside4, club, shops, school, waxshop tests passed. In-game
script used: scratch copy only (dev server, canvas hidden, main lines 1 and 2 put in through `__gtaDebug`).

## Measured (stepped by hand, software drawing)
- Room, low: 63 to 97 draws, 42k to 55k triangles (before baking the meshes: 325 to 467 draws). Medium, one view: 70 draws, 58k.
- Street in front, low: 154 to 260 draws, 325k to 390k triangles (the whole frame, not the front alone).
- Walk in, pay three machines, leave: cash 120 -> 119, quarters 2, pause menu never opened, no page errors.
- Single file 10,930,826 bytes (no arcade text in it). Hosted build with `VITE_ARCADE=0`: no arcade text, sprites or fonts.
- Pictures: `docs/swarm/teams/sheets/arcadein-outside.jpg`, `-room.jpg` (low), `-play.jpg` (medium).

## Not verified / weak
- No phone, no real graphics card, nothing heard, no gamepad. Touch play is the page's own pointer code, not tried in the game.
- Desktop (Electron) app not run: scripts and frame follow its content rules on paper only; whether STAB's link opens there is unknown.
- The player's model does not reach into the slot. The "ARCADE" line under the sign and the maker cards on the cabinets are too small
  to read from the street or across the room.
- aasssMASTER's own sound and PHONYIX's do not follow the game's volume settings.
