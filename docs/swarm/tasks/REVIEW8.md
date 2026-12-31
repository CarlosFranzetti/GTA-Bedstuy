# REVIEW8: the change since round 40 (7aa445fd..HEAD)

Seat REVIEW8, "Ines Okoro". 31 Dec 2026. Status: DONE, not committed by this seat. One main.ts edit for the lead (below).

## Fixed
1. Arcade: a game script that failed to load restarted the world but left the black screen over it (`interiors/arcade/room.ts`,
   `show`). Test `tests/unit/game/arcade/arcade-screen-fail.test.ts`, failed first.
2. Taco truck: past 4 a.m. it stays while looked at (by design) but still sold. Now says the grill is off
   (`tacoTruck.ts` `talk`). Test in `taco.test.ts`.
3. Taco prompt: `TacoTruck.prompt(pos)` -> `F  Taco $4` (F, not G: G is punch). Needs main.ts.
4. Arcade front: 6 to 7 meshes and textures -> one 1280x1024 sheet, 2 draws open, 3 shut (`interiors/arcade/front.ts`).
   Test in `arcade.test.ts`. Seen: open at night and shut in the morning, looks as before. Texture is about 2 MB larger.

## main.ts (lead): after the line `if (!player.inVehicle) { const ip = interiors.prompt(pos); ... }`
    if (!player.inVehicle && !prompt) { const tp = traffic.npc?.taco?.prompt(pos); if (tp) prompt = isTouch ? tp.replace(/^F  /, `${PROMPT_KEY}  `) : tp; }

## Leaks: none found
Twelve arcade visits (all three screens; Esc, and `abandon` with the screen up), low, software drawing. Before / after visit 1 /
after visit 12: documents 1 / 2 / 2, DOM nodes 2768 / 4944 / 4944, listeners 550 / 738 / 738, textures 445 / 447 / 447,
geometries 725 / 725 / 495 (culling), heap 196 / 198 / 198 MB, no iframe left, no page errors. The room is kept after visit 1,
as other rooms are. AudioContexts were not counted.

## Security (read and grep)
- No HTML from text, no eval or `new Function`, no new fetch. Only new outside address: `STAB_URL`, a constant, on a link the
  player clicks, `rel="noopener noreferrer"`. Electron hands it to the system browser (read, not run).
- aasssMASTER's five scripts are `<script src>` files in a same-origin blank iframe, NOT sandboxed: they could reach the page and
  its storage. They do not (no `parent`, `top`, `opener`, network). They are the owner's own; treat a new version as game code.
- Storage keys `aasssMaster.hi`, `aasssMaster.haptics`, `phoenix_hiscore` do not collide with `gta-bedstuy.*`. PHONYIX runs in
  the page itself, not the frame.

## Draws, low, 10 p.m., same build settings (software box; random people move it by a few dozen)
| view | frame before -> after | the piece: coyottoFront, truck, arcade front |
|---|---|---|
| Coyotto | 260 -> 261 | 2, 1, 0 |
| plumbing | 247 -> 244 | -, -, 6 -> 2 |
| south along Throop | 339 -> 336 | 2, 1, 6 -> 2 |
| taco | 254 -> 232 | -, 5, 0 |
Round 41's Coyotto pieces are NOT what puts that corner over 220: they are about 3 draws there, and it was 263 before them.
The rest is the street and people. The truck's "30k triangles" is mostly its cook and queue (van: 2.5k). Possible, not done:
no queue on the low tier; merge the truck's glow into its lit mesh and the front's two meshes (1 draw each).

## Open (not fixed)
- Walk away from PHONYIX mid-game and the next quarter resumes that game, under fire (`game/arcade/screen.ts`,
  `arcade/src/phonyix.ts:11`); the standalone page does the same on purpose. aasssMASTER starts fresh.
- Taco bought during a mission: money goes, the cook's line is not shown (`NpcLife.ts`, `connect`).
- The cook's and the friends' realistic bodies stay pinned once met (`tacoTruck.ts` `cookReady`).
- A quarter is lost if the room is left mid coin flight or the game fails to load.
- Opening the pause menu in the instant before a screen appears would leave sound on under the menu (`room.ts` `show`; not
  reproduced, the module is already loaded by then).
- A machine's screen is written into a new iframe at once; old Firefox could wipe it. Not tried in Firefox.
- Near copies: `loadScript` twice over (`arcade/src/main.ts`, `game/arcade/load.ts`); change-a-dollar is written twice
  (`game/arcade/config.ts` `payQuarter`, `interiors/arcade/room.ts` the `change` spot); `VITE_TACO` is read in `loader.ts`
  and again in `roadnet/realWorld.ts` with the truck's two spots typed by hand (they move if `TRUCK` does, silently).

## Looked at, nothing found
Keys into the city while a machine is up (iframe; Input clears on blur). Pad Start and B (no menu opening behind). Tab switch.
Load, Reset, New game during a room (`abandon` closes the screen). Closed hours and leaving. Crowd places against the new front's
railing, bike, board, tree and hydrant. Truck against lanes, crosswalk, cart round; cook cannot be hurt; heal is capped.

## Not checked
Nothing played by hand or heard. No phone, gamepad, real graphics card, Electron or Firefox. Car into truck: read only.
