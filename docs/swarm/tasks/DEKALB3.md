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
- Built (all behind `VITE_DEKALB3=0`): lane colours, arrows, shelter end panel "KALE AVE", fenced tree and two bins (`roadnet/lanePaint.ts`, its painter);
  `facadeKit/dekalbToday.ts` + `dekalbTodayArt.ts`: market block (tile `brickPurpleWhiteJoint`), Petiski (lot 3017760047) and grey house (046),
  grey block across (lots 3017810034/36), steel-balcony red block (029/30; claims 029 so its generic house does not stand inside).
  `landmarks7.ts`: DeKale's band white on black, green door frame (`buildDekalb.ts`), Petiski row drawn by a facade run.
- LOGO: the owner chose the ACORN. One function, `petiskiLogo()` in `dekalbTodayArt.ts`. Seen in pictures (small in the leaves' shade from the street).
- PETISKI'S DOOR: the room `shop:petiski` and its door stay on the list (its tests stand); the real map then shuts it for good with the
  line "Closed. The shutter is down. It is always down." (`shutPetiskiStreetDoor`, `petiski.ts`, called in `realWorld.ts`). LEAD: the room is now unreachable;
  keep, remove, or give it another way in? Not pressed F at it in the running game.
- FOUND, not mine to fix: `landmarks/batch.ts` `mergeSheet` drops a photo tile's tint (Kit colours are float3, it copies only 4 bytes), so every
  `photoTint` (DEKALB2/4's grocery too) is lost in the batched view. So the new fronts use untinted tiles.
- Test number changed: dekalb2.test.ts, canvas height 1152 -> 2048 (new cells under DEKALB2's on the same canvas). New: dekalb-today.test.ts.

## Measured (software render, `?map=real`, people and cars hidden, 12 views: 6 day, 6 night; switch off -> on)
- low: draws +0 to +1 (174 to 243 on), triangles +2k to +5k (428k to 595k). Several views were already over 220 draws before (night corner 236, night opposite 242).
- medium: draws +0 to +1 (279 to 367), triangles +8k to +13k (739k to 976k). No page errors. Phone tier not measured.
- Sheets: `docs/swarm/teams/sheets/dekalb3-{lanes,market,petiski,opposite}.jpg` (low).

## Not done / weak
- The fruit-and-vegetable painted corner wall and the pale block with strip windows are NOT built (which corner is not clear from words).
- The "new red-brick block with peach panels and a corner shop" was taken to be the long building at Throop, built by DEKALB2.
- The market has no DeKale walk-in change; goose lamps read as black boxes on low; the shutter's tags are neat loops; the grey house's brick shows.
- No walk in the running game, no medium or high pictures, no real graphics card or phone.

## The side door (31 Dec, seat PETISKIDOOR, Noor Castellan). The owner: "Add a side door"
- The door is the one at the RIGHT end of the shopfront, beside the shutter (where the black house door was drawn): now plain steel,
  with a hand-painted board ("PETISKI: USE SIDE DOOR. YES, THIS ONE."; capitals because the brush font has no lower case), a lamp and a
  bell push. Chosen because it is on the street front, already a real house entrance, and needs no alley the lot does not have.
- `shutPetiskiStreetDoor()` (petiski.ts, same name, realWorld.ts untouched) now moves `shop:petiski`'s door there; open at all hours as
  before; the room's Leave puts the player back at it. This answers the question to the lead above. The shutter stays down.
- The prompt's usual band (1.6 m each side) also reaches the right end of the shutter.
- Seen on low, hour 14 (`docs/swarm/teams/sheets/petiski-door.jpg`): prompt, walk up, room, Leave, back at the door; no page errors.
  Not seen: night (lamp glass and board light with the shop glass), medium/high (the door is recessed there), phone.
