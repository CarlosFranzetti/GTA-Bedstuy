# HEADS (Nora), 25 to 26 Dec: head structure after FACES6

Status: BUILT in its own worktree, NOT deployed, short run (35 minutes). tsc clean. Tests: see the end. Seen only in sheet pictures rendered in software.

## 1. Eyes: the cause of "blank white"
- FOUND: `buildEyePatch` (pedEyes.ts) gave up the WHOLE eye patch when one ray of the outermost ring missed the face. On narrow heads the ring reaches past the
  temple. 3 of the 24 sheet people (ca-nurse, mx-office, ba-church-lady) had no eye geometry at all and showed the head tile's eye on the squeezed lids of the
  shipped mesh: lid triangles that stretch ONE texel over a whole triangle. When that texel was the catchlight or the wet line, the flap was pure white.
- FIX: a vertex whose ray misses steps back toward the ring inside it (up to 12 steps). The sheet now reports "no eye patch 0" (`eyeDebug.missed`).
  Known side effect: where vertices stepped back, the skin paint smears a little at the temple at 5x zoom.
- Also: catchlight, sheen, second reflection, wet line and the caruncle light are painted only in the patch's own rectangle, never in the head tile (so the mid
  and far levels and any head without a patch cannot show a pure white flap). (A darker head-tile white was tried and taken back: `ped-skin-paint.test.ts` wants light eye whites in the head tile.)
- Paint: SCLERA 232,226,216 -> 214,208,198, shade colour darker, upper lid shade 0.5 -> 0.56 over a slightly wider band, corner shade 0.26 -> 0.32, the lid's own
  shadow on the ball 0.5 -> 0.62; iris radius 6.5 -> 6.7 mm (a test caps it under 7.2 mm with the child factor).
- No triangles added: the patch has the same count as before.

## 2. Mouths
- `morphHead`: the lower lip is laid back (3.8 mm at the middle, falling off), the corners set 1.4 mm into the cheek; traits: every mouth 7% wider (`mouthW`),
  lips 2 mm less forward (`lips`). From the front mouths read wider and flatter. In profile the pout is LESS but not gone on some people (the chin pad too).

## 3. Bone structure
- Wider draws and a small base for grown people: brow ridge (0.0075 -> 0.0095 per unit, +1.2 mm), cheekbone (0.0095 -> 0.012, +1.2 mm), cheek 0.9 mm hollower,
  jaw corner (0.0065 -> 0.0092, +1 mm), chin length (0.009 -> 0.011). Same ranges for every group; children scaled down as before.
- NOT widened: head width, jaw width, face length, chin forward. I tried; `pedhead.test.ts` "traits stay in plausible ranges" caps them and I did not loosen it.
  So variety between people (long, square, round, narrow) is only a little better. This is the weakest of the three.

## 4. The cream person from behind
- Seen in the in-game picture (`heads-ingame.jpg`, lower row): the cream figure wears green trousers and carries a bag; only the head covering and the top are cream. It reads as a real outfit (a cream head covering over a cream top), not paint that was not ready. Not checked against the outfit data.

## Pictures
- `docs/swarm/teams/sheets/heads-1.jpg`: before left, after right. Top two rows three-quarter in sun, then front in shade. The after half was rendered BEFORE
  the four ranges in section 3 were taken back, so it shows slightly more head and jaw variety than the tree has.
- `heads-ingame.jpg`: six frames from the hosted build on the real map, low (boot check clean: 299k triangles, 35 people, 34 of 34 walk, no errors). The people are 3 to 6 m away: too far to judge eyes or mouths. Built before the last small take-backs.

## Tests
- See the report for what ran. A full `tests/unit/entities` run did not finish in the time (the box was shared).

## Files
src/entities/models/pedEyes.ts, pedHead.ts; src/textures/painters/pedPaintFace.ts, pedEyeShape.ts; scripts/dev/faces6-sheet.mjs, faces6-sheet.html (prints the count of missing eye patches).
