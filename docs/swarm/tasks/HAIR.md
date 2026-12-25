# HAIR (Corin Adeyemi), round 22: hair, hats, beards

Status: done, tests green, not deployed. Seen only in pictures on this box (software rendering).

## Changes
- Hats (`pedHeadwear.ts`): front edge raised from 0.62-0.66 of chin-to-crown (on the brows) to 0.73-0.76; lower at the back. Visors and brims now grow from the
  crown's own rim vertices (no second ray cast: the gaps and slivers), visors narrow to nothing at the ends, low crowns on flat cap and helmet, helmet straps closer.
- Hair edge (`pedHairPieces.ts`, `skinTint` in `pedPiecesKit.ts`): the rim's vertex colour is tinted towards the skin; one extra ring at the close level on short cuts
  so the fade is narrow. Painted single hairs below the line and sideburns on men and teen boys (`pedPaintFace.ts`).
- Per person (`hairlineShift` in `pedHairline.ts`, shared by shell and paint): forehead height, receding temples on some men, widow's peak, side sweep on some
  women's long styles; also fullness, where the drop starts and hem length.
- Beards: a thinner shell inside the painted beard, in the paint's colour, edge tinted.
- Fit: long and wavy get repeated `relax`; hem vertices above the chin keep 7 mm (was 2 mm).
- `spikes-looks.json` rewritten with `SPIKES_WRITE=1` (vertices and colours moved by design).
- Scripts: `faces5-sheet` prints the median build ms; `faces5-game.mjs` aims at the face, and no longer crashes on `splashGone` (the crash left its preview server running).

## Measured
- tsc clean; entities 1,342 passed, 4 skipped; textures 435 passed.
- Single file 11,207,062 -> 11,210,075 bytes (+3,013).
- New look, same box, alternating x3: median browser build 423/369/423 ms before, 425/412/409 after; 36 looks headless 3164/3109/2845 before, 2965/2984/3100 after.
- In game, low, same people: 469,748 -> 465,842 triangles (two separate runs; draw calls 249 and 233, scene contents differ; no new meshes or textures by design).
- Close level: up to 48 more triangles on a short cut. Allowances in the tests unchanged.

## Pictures
`docs/swarm/teams/sheets/hair-1.jpg` (24 people, front, three-quarter, side, back; before left, after right), `hair-2.jpg` (8 people in the running game at low,
same ids; taken just before the last small change to bun/puff edge strength).

## Still weak
- Short cuts are still caps in outline: faceted crown, a pointed top on a few. Seen from the side the line from forehead to nape is still fairly straight.
- Women's long hair from the side still has a near-straight front edge; the side sweep shows mostly from the front.
- On blond hair the faded edge reads as a paler band.
- Hijab and hood still show the ear as a bump. Iris (item 4) not started.
- Not checked: medium and high tiers, night, hair in motion, a real graphics card.

## Lead's check (25 Dec)
- Both sheets looked at: hats off the brows, beards one colour, flat cap and visor caps much better; no one worse from the front. New or still there: a dark slab stands off the back of two long-haired women (rows 2 and 3, back and side). Next seat: outlines of short cuts, those slabs, iris from an angle.
- My brief was wrong: it said nobody else was in src; TUTOR2 started later in src/ui/tutorial.
