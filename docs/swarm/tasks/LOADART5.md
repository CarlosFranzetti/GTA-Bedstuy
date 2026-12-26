# LOADART5: more loading pictures, Lana again (Noor, 26 Dec 2026)

## Status
- Started. Branch merged. Working folder: scratchpad/loadart3 (renders in loadart3/la5/).
- Order: Lana (stronger, as Pedro), man on the red car, Margo at the decks, then Stavros, Odette, el corner.

## Done (26 Dec)
- Lana redone: chest up, `jacket.py` (a leather jacket cut from her own body mesh, so it follows the pose), pocket zips laid on by ray,
  `hair.py` (flyaways and locks), pores and small shine (`Person.pore`, `Person.shine` in `lib.py`), pink and teal rims, wet street.
- `redcar` (upright newly rendered from `b_night.py port=1`; landscape is the approved `loadart3-b.jpg`) and `margo` (`c_decks.py`).
- In `src/ui/paintedList.ts`; seen in the real loading screen (desktop, phone, wide): `sheets/loadart5-three-shapes.jpg`. UI tests 522 passed.
- Render: `python p2_lana.py out=x.png [port=1] s=24 pct=100 mask=1`, `paint.py` strength .42 night (Lana), .6 night (car), .45 warm (Margo), then `export.py`.
  Waits for release locks: `scratchpad/loadart3/la5/fin.sh script name pct samples`. A full render took 1.5 to 4 minutes on a quiet box.
- Sources: nothing new (Rocketbox, the CC BY cars, the CC0 surfaces already in `docs/CREDITS.md`); jacket, zips and hair are made by our code.

## Not done
- Stavros behind the counter (`Business_Male_07` per `rocketNamed.ts`, not downloaded), Odette, the elevated-train corner.
- Weak: Lana's jacket is smooth, its collar points stand like two tabs and it is plain below the chest; her fair locks are fine lines;
  Margo's eyes are lowered and heavily lined and her decks are dim under the text on a wide phone; the car man's hairline is the model's hard cap.
  Nobody has seen these on a real phone or screen. The owner has not seen them yet.
