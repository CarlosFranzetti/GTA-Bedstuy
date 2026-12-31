# DEKALB3 (seat: Hollis Marten): repair DEKALB2's buildings, then the market tower and the grocery corner

Behind `VITE_DEKALB2=1` (`DEKALB2_ON`), off for the lead. Seat started 26 Dec.

## Plan
A1 pink house (decks to the Throop face, slatted fence, tree) | A2 long building (redder brick, pane strip, shop windows) | A3 corner block (doors, balconies)
B4 north-west market tower | B5 south-west grocery corner | draws back in the low views.

## Log
- DEKALB2 merged. brickDeepRed re-made warmer and with more spread (tiles.json rgb 148,72,57, std 25).
- A done (commit 4ceb01ae): pink house decks face Throop, level-slat fence with a return and a scribble, bare tree; long building brighter brick, pane strip with
  curtains, things behind the shop glass; corner block doors, frosted panes, buckets, bench, solid balconies.
- B done: `facadeKit/dekalb3.ts`. Tower = floors OVER DeKale Market (`FrontSpec.from` 4.7 m; landmarks7 keeps the shop at one floor, door unchanged).
  Grocery corner: the real map cuts it into two Kosciuszko lots (3017860037 nearest Throop, 3017860035), both taken; a blue-grey front fills the rest of Throop.

## For SIGNS3 (when both are joined)
The grocery has bands `newnew` in `DEKALB2_SIGNS` (dekalb3-grocery, faces front = Throop, right = Kosciuszko; y 3.36 to 4.0 m, 0.64 m high, 0.19 m proud).
Move the deli's board here and remove the one a door west. Only with the switch on.

## Measured (low, software render, traffic and people hidden, new minus today, 16 views)
Draws -1 to +6, triangles +1k to +20k (totals 208 to 325 draws, 455k to 549k). Within the added budget. The "save 20 draws" job is NOT done.
Sheet: `docs/swarm/teams/sheets/dekalb3-1.jpg` (today left, switch on right, low). Medium: not budget-measured.

## Weak or not done
- Draws not merged; low views still stand above 240 (as today's do). Medium, high and phone budgets not measured; no walk in the running game.
- Grocery brick reads grey-brown, not red (tile `brickOldRed`); no goose lamps or posters on low; no sandwich board or iron yard gate.
- Tower: curtain colours in its windows are louder than a real new block; no orange-red neighbour (Petiski's lot keeps its own front); no bus shelter or blade signs.
- Long block: restaurant and wine windows read as flat tan panels on low; no sandwich board, stepped top only as two blocks on the south flank.
- Pink house is mostly in shade in the afternoon, and the wide tree is plain dark twigs.

---

# DEKALB3, second use of the name (31 Dec, seat: Nadia Ferreira): the owner's new photos

Switch: `VITE_DEKALB3=0` builds without all of it. Words: MEMORY.md, 31 Dec 17:20, "DEKALB AT THROOP".

## Plan (in this order)
1 lane colours, arrows, shelter end panel, tree fence | 2 Petiski house (shutter, `petiskiLogo()`) and the grey house | 3 market block | 4 opposite.

## Log
