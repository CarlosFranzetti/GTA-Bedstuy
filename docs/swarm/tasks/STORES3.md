# STORES3: six more shops, clothes to buy (seat STORES3, Rosa Ndlovu, 26 Dec)

Status: DONE on the seat's branch, 26 Dec. Not merged, not deployed.

## Plan
- Six shops on fronts the city data lists as retail on DeKalb, none on THROOP1 or KOSCEAST lots.
- The one interface to the people model: `src/core/PlayerStyle.ts` (`Worn`: slot -> catalogue id) and
  `src/entities/models/styleSpec.ts` (`Worn` -> the figure). The realistic models replace only the second file.

## Names, web-searched 26 Dec (instant web search; an empty result is not proof that no such business exists)
| Lot | Was | Now | Search result |
|---|---|---|---|
| 3017827502 (862) | Space For Lease | Hype Tax (streetwear) | no business of that name; "no hype tax" is a slogan another online seller uses |
| 3017750045 (761) | Rent Me Maybe | Dead Man's Cardigan (thrift) | nothing but the phrase in a novel |
| 3017770039 (913) | Gone Fishin Forever | Crease Anxiety (sneakers) | only the phrase in a video caption |
| 3017820030 (882) | Stoop Scoop Bodega (a guess) | Wrong Size Screws (hardware) | nothing |
| 3017770061 (861) | Fade to Broke Barbers | kept | nothing |
| 3017770045 (901) | Diaz & Confused | Two Percent Battery (phones) | no business of that name; renamed to drop the real owner's surname |

## Built (code written; see "Checked" for what has run)
- `src/core/PlayerStyle.ts` (the interface), `src/game/style/catalogue.ts` (items, prices), `src/game/style/desk.ts` (try, pay,
  save in inventory flags `style.own.*`, `style.wear.*`, so saves and new games need no new field and no `main.ts` line).
- `src/entities/models/styleSpec.ts` (turns `Worn` into a registered person look). `Player.restyle` swaps the figure.
  `pedMesh.forgetLook` frees a look that is no longer worn.
- `src/world/interiors/shops/retail.ts`: the six rooms, one builder. The mirror is a fixed lens (`roomCam.mirror`), not a reflection.
- Fronts renamed in `landmarks7.ts`; new window displays in `buildDekalb.ts`; doors in `install.ts`.
- Not wired to anything: the flashlight, charger, case and earbuds are only counted in the inventory.

## Checked (26 Dec)
- `tsc --noEmit` clean. Folders green: core 280, game 688 (7 skipped), ui 521, world 1229 (6 skipped), entities 1354 (4 skipped).
  Not run: audio, render, textures, sim, physics, radio, transit, mods, assets. Last small edits re-ran stores3 + dekalb (18).
- In the hosted build, real map, stepped by hand, canvas hidden (`scripts/dev/stores3-shoot.mjs`): all six entered by F at the
  door; try on, mirror, pay and leave worked; clothes stay on in the street. Pictures `docs/swarm/teams/sheets/stores3-*.jpg`
  (clothes shops and sneaker at medium, hardware, barber and phone at low). Two shoot runs at medium died with the page
  ("Target crashed") on a loaded box; they finished at low.
- Rooms: medium 22k to 74k triangles, 32 to 36 draws; low 23k to 66k, 25 to 28; phone (Hype Tax only) 11k to 54k, 14 to 18.
- A try-on stops the game 316 to 391 ms (three presses, phone tier, software rendering): the look is baked in one go.
- Single file: 11,331,803 bytes against 11,323,753 for the branch without this work at the time (+8,050), before the last two
  small edits.
- Not verified: a real phone or graphics card, hands on keys, save and reload in the running game (unit test only), anything
  by ear. The people models: the player is still the generated one (`?rocket=1` touches pedestrians only).
- The uprights on the middle stands were added after the pictures were taken: not seen.

## Open
- Spread the try-on bake over frames (`pedMesh.lookSteps` already pauses).
- The flashlight, charger, case and earbuds do nothing yet.
- Hype Tax and Crease Anxiety have no blade sign (the DeKalb sign atlas has no room).
