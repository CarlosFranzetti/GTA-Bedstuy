# SIGNS3: different letters on the shop signs (seat SIGNS3, "Nadia Ferreira", 26 Dec)

Status: built on the seat's branch, not merged, not deployed, nothing seen by the owner.

## Done
- Lettering: seven OFL fonts (45,052 bytes, `public/fonts/signs/`, CREDITS rows) plus our own neon tubes, stencil cuts and dot
  matrix. Loader `src/textures/painters/signFonts.ts`; storefront sheets repaint when the fonts arrive. No sign uses Anton by name.
- Layouts: to one side with a joke telephone line, two lines, arched, slanted, huge word over a small name.
- Painted boards: no outline stroke, wider spacing, shade inside the gap.
- King II Bodega Queens Organic: big KING II over the rest. The plank deli: two lines, taller board (1.15 m).
- DeKalb rivals: now lots 3017820024, -023, -022 (I, II, III from the walk across), wall to wall.
- Awnings on about half the shops (test: 38 to 62 percent); the flap is lettered in the sign faces.
- The Wax Museum's front went to seat WAXSHOP: size and lamps left as SIGNS2 had them. Only its lettering face changes
  (the gold kind now paints in Cinzel instead of Anton).

## Weak
- Single file has none of the fonts: falls back to Anton, Barlow or system faces (not looked at).
- Small print is soft at street distance; letter-board odd letters can read as blocks from far off.
- Where a shop has both a board and a lettered awning, the name shows twice.
- The DeKalb banner (Deli A Fresh Nee II) is the smallest of the three rivals to read.
- Some street poles stand before signs. No real graphics card, no real phone.
