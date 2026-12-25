# DEKALB: the shops of DeKalb Avenue round Throop (24 Dec 2026)

Studio note: it names real places on purpose. The game shows invented names only. Real map only; the grid and single-file builds are untouched.

STATUS: built, landmark and dekalb tests green, tsc clean; in-game frames only partly checked (see "Look" at the end).
To continue: `scripts/dev/dekalb-shoot.mjs` (frames), then the contact sheet `docs/swarm/teams/sheets/dekalb-1.jpg`.

## Where they really are (open data)
- DeKalb centreline z = -82.4; building lines z = -93.1 (north, odd numbers) and -71.8 (south, even numbers); Throop x = 0.
- 825 DeKalb (north, west of Throop): "DeKalb Fresh Market" / "Green Way Markets", 11,000 sq ft (NY food store and liquor licences). This is the DeKalb
  market in the game's stretch. DeKalb Market Hall is in Downtown Brooklyn, outside the map.
- 844 DeKalb (south, east of Throop, directly north of the Kosciuszko block): "Bravo Fresh Market" / "Shop Fair", 6,000 sq ft, a 1-storey 150 x 100 ft lot.
- 833 DeKalb: "Petisco Brazuca" (restaurant inspections). 834 DeKalb: "Hand in Bush" (state cannabis licence), on the SW corner lot listed as 832.

## Sources
NYC: MapPLUTO 64uk-42ks, restaurant inspections 43nn-pn8j, business licences w7w3-xahh. NY State (data.ny.gov): food stores 9a8c-vfzj, liquor 9s3h-dpkz,
cannabis jskf-tt3q, appearance/barber y3u4-jbgh. No photograph and no map service was used; the owner's satellite picture was not needed for positions.

## Real trade and lot -> parody name
| No. DeKalb | Real (records) | In the game |
|---|---|---|
| 759 | Jhoan & Brother Deli (old licence) | Two Bros One Roll |
| 761 | retail lot, trade unknown | Rent Me Maybe |
| 765 | Rocco Pizza | The Crusty Rocko |
| 812 | garage lot (class G2), name unknown | Brake Down Auto |
| 825 | DeKalb Fresh Market | DeKale Market |
| 832 | Vin de Table (wine) | Swill & Testament Wines |
| 832 | restaurant, Sonbul Sohn LLC, cuisine unknown | Ten More Minutes Kitchen, a Chinese takeout (INSIDE3; was "Sohn of a Brunch"; the takeout is our choice, not a fact about the real business) |
| 834 | Hand in Bush (dispensary) | Handy Kush Tush |
| 833 | Petisco Brazuca | Petiski Brasiski |
| 835 | New Hardee (restaurant) | The Barely Hearty Grill |
| 836 | "836 Market" (temporary retail) | Corner the Market |
| 844 | Bravo Fresh Market / Shop Fair | Bravado Market |
| 851 | G. Blaze Corp (tobacco, surrendered) | Blaze It Bodega |
| 861 | retail lot, trade unknown | Fade to Broke Barbers (guess) |
| 862 | retail ground floor, trade unknown | Space For Lease |
| 874 | Universal Threading & Waxing | Brow & Behold |
| 882 | retail lot, trade unknown | Stoop Scoop Bodega (guess) |
| 884/886 | MAX Nail Salon; Domino's | Maximum Nailage; Doughmino's Pizza |
| 892 | Liam Deli Grocery | Liam, Not That One |
| 893 | 1-storey 7,500 sq ft store, trade unknown | Loads of Regret Laundry (guess) |
| 894 | El Caminante (restaurant) | El Caminante Cansado |
| 895/899 | Family Dollar | Family Hollar |
| 896 | catering establishment (liquor records) | Cater Tot Events |
| 901 | Electronica Diaz | Diaz & Confused |
| 902 | Natural Food Deli and Grill | Supernatural Deli |
| 905/907 | Mary's Coffee Shop; Nature's Alley | Mary Go Ground Coffee; Nature's Back Alley |
| 909 | Sajoma | Sajomama |
| 911 | Blossom's Soul Food | Soul Survivor Kitchen |
| 913 | retail lot, trade unknown | Gone Fishin Forever (shutter) |
None of the invented shop names was web-searched: a generic pun may exist somewhere.

## Built
- `src/world/landmarks/landmarks7.ts` (9 rows), `buildDekalb.ts`; one line each in `layer.ts` (avenue with look.style 'dekalb') and `landmarks.ts`.
  The table goes BEFORE LANDMARKS2 (`[...LANDMARKS_1, ...LANDMARKS7, ...]`) so the existing "last rows" test still holds.
- One canvas atlas (1024 x 2048; half on phone tier) holds every board, blade sign, window display and awning: one material, one draw per site; it lights at
  night from its own emissive copy, following the shared shop glass. No new image files (nothing added to the single-file build).
- The game packs generic buildings along a block face, not at surveyed x, so several fronts sit up to 18 m from the lot's surveyed centre (the gap the game
  leaves). The corner building also owns lots 3017810034/36/37, whose packed generic buildings stood in it.
- Row names on the map are "Bravado", "DeKale", "Hollar Row": `landmarks-names.test.ts` rejects the words "market" and "family". The boards in the world say
  "Bravado Market" and "DeKale Market". Adding "market" to that test's GENERIC list is the lead's call.

## Look
- `docs/swarm/teams/sheets/dekalb-1.jpg`: the shop rows alone, no city round them (`scripts/dev/dekalb-sheet.mjs`), day and night, 18,164 triangles.
  Lettering reads the right way round, awnings coloured, neighbours differ. Night in that sheet uses its own lights, not the game's.
- `docs/swarm/teams/sheets/dekalb-ingame-1.jpg`: in the game, low tier, Petiski day: 318 draws, 361,192 triangles for the whole frame.
- NOT done: other in-game views and all in-game night frames after the fixes (the page crashed for memory with many seats running),
  the long avenue view, a per-site draw count. First in-game frames (before the mirrored-lettering fix) were 286 to 321 draws, 359k to 455k triangles.
- The full `tests/unit/world` folder was not run; `dekalb` and `landmarks` files were (435 passed).
