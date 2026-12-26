# STORES3: six more shops, clothes to buy (seat STORES3, Rosa Ndlovu, 26 Dec)

Status: IN PROGRESS. Code being written; nothing run yet (release lock).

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

## Checked
- Nothing yet: waiting for the release lock. Tests written: `tests/unit/world/stores3.test.ts`.
