# MENUS (24 Dec 2026): calmer menus, the title's "Controls" button

Seat: Rosa Quintero. Status: done on a standalone page. NOT looked at in the running game.

## What changed
- Settings: every group shows a short list and "More options" (`Menu.ts`, `buildGroups`, `moreRow`). Shown up front:
  Game: Hints, Blood, Credits (Quit in the desktop app). Controls: Classic camera, Invert up and down, Keys and buttons.
  Audio: Master, Radio and Music, Sound Effects, Engine sound, Engine volume. Graphics: Quality only. Map: the map switch.
  The group's reset is behind More, last. A group with nothing up front shows its rows directly (no More).
- One help line under the list, for the focused row. Side description panels, big page title, street line and most footer
  prompts removed. Panel left, game visible to the right, less blur. Arrows only on the focused row (all rows on touch).
  No hover highlight apart from the one focus.
- Plain labels (Quality, Auto quality, Screen, Render size, View distance, Smooth edges, Corner shading, Light glow, ...).
- Controls tab: controller settings behind one button; one help line.
- Save tab: dead Load / Export buttons hidden; arrows, Enter and pad now move over its buttons (they did nothing before).
- Title: Controls sits beside Credits under the lockup, its list opens upward. Portrait disclaimer centred.
- Touch help rows: the button's name no longer squeezes to nothing on a phone.
- `main.ts`: no change needed. PhoneHud, RadioUi, Credits, Loading.ts untouched.

## Counts, 1440x900, rows / words / buttons, before -> after
Game 9/88/20 -> 4/54/18; Controls group 4/67/20 -> 4/47/18; Audio 9/75/32 -> 6/49/18; Graphics 15/107/46 -> 2/38/18;
Map 9/98/16 -> 2/43/16; Controls tab 13/185/37 -> 14/113/39; Save 4/82/26 -> 4/63/18; Radio 3/70/13 -> 3/41/11.

## Proof
- Sheet `docs/swarm/teams/sheets/menus-1.jpg`. Tools: `scripts/dev/menus-sheet.html|.ts`, `menus-shoot.mjs`, `menus-walk.mjs`
  (SWARM_SMALL=1 through swarm-render).
- Walk: keyboard 69 rows, mouse 64, touch 69 upright and 69 sideways; no fails, no page errors. Pad: unit tests only.
- tests/unit/ui 488 passed, tsc clean.
- Tests edited for the new layout (they now open "More options" first): menu.test.ts (up/down walk, each graphics row, tier
  rows, gtaNative Window Mode, HD voices, the `show` helper), menu-audio.test.ts (five sliders). Two tests added.

## Not verified
The running game (real backdrop, pointer lock), a real phone, pad or iPhone safe areas; the radio screen and credits (not mine).
The map tab's own buttons were not reworked.
