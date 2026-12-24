# BODY9 (Nadia Voss), 24 Dec 2026

Continues NAPE.md. "Seen" means harness pictures (scripts/dev/nape-sheet.mjs, close level) unless it says otherwise. Sheet, before and after: `docs/swarm/teams/sheets/body9-1.jpg`.

## Fixed
1. LONG HAIR (long, wavy, locs, box braids, ponytail). Cause: weights by height alone while the skin under it shares itself between head, chest and arms, so it sank into the jacket in every pose but bind;
   and its cells are coarser than the body. `followSkin` (weights of the skin beneath, head and chest only) and `clearUnder` (every body vertex must lie under the piece) in `pedPiecesKit.ts`, called from
   `buildHair` in `pedHairPieces.ts`. Long hair gathers more to the back, and its curtain has an inside face behind the neck (a piece stays within 380 triangles).
2. SCARVES: the same two helpers (`pedGear.ts`). Lapels, collar points, messenger strap: `followSkin`.
3. ARMHOLES (vest, apron, sleeveless): a soft edge over a texel or two in `pedPaintShade.ts`; it was a yes or no per texel. Slightly wavy still on the hi-vis vest seen close.
4. BACKPACK STRAPS: a new run round the shoulder, down the chest and under the arm to the pack.
5. MARKS BEHIND THE EARS. Cause: a few corners behind each ear sat on the wrong side of the head's skin map, so their triangles crossed the painted cheek. `healHeadUv` (`pedUvFix.ts`) at load; the glb
   files are untouched. The beard also ends at the ear (`beardPass`). Dark flecks on shoulder tops: the under-arm shade (`pedPaintCloth.ts`) no longer runs over the top.
6. MITTEN at the mid level: `mapMitten` in `pedHands.ts`, `Hands.also`; the same poses as the close hand, the same triangles. Works on phones and on the mid level of desktop.
7. TRACK TROUSERS (PICFIX 1b): the pale specks were the thin second line, thinner than a texel, broken into dashes. Now a texel and a half wide, on legs and sleeves.

## Measured
- Drift of a point near the body from the skin it lies by, 95th percentile over idle, walk, run, head left and right: 44 to 144 mm before, 5 to 13 mm now (`tests/unit/entities/body9-cover.test.ts`).
- In the game: medium, look wh-1: 336 to 354 draws, 0.82 million triangles; phone tier, pistol, bat, fists: 93 to 94 draws, 0.29 million triangles. No page errors.

## Still wrong (seen)
- Running: two specks of jacket in the hair of ea-puffer and sa-masked. wh-denim-open: her messenger strap shows through her hair (both lie on the back).
- Locs: a tip or two goes into the front of the shoulder (as before). Durag tails sink into the shirt in a run. Tote straps sink into the sleeve and show in pieces.
- Older than this seat: a small step beside the neck on some strong builds; gaps in the denim collar's front points.

## How to look
`SHEET=grip-sheet ... scripts/dev/grip-sheet.mjs <out> --query "lod=1&items=fists,pistol,bat" --views "side~pose=aim~zoom=1"` shows the mitten.

## Tests
- Entities whole: 1,299 passed, 2 red, then both repaired and re-run green with their files: (1) my own new test sampled too few points of wh-1's hair (radius 3 to 4.5 cm; the pass mark is unchanged);
  (2) `clothes-defects` caught the bake through `bakeSkin`, which the game no longer calls since STOPS2's slices: its stand-in now answers `bakeSkinSteps` too, the check itself is unchanged.
  Entities was not run whole again after that. Textures whole: 427 passed, on the final paint. cast-models, grip-hands, people-forge: green. tsc clean.
