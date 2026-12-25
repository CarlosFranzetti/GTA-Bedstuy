# FACES6 (Mirela Voss), round 23: faces from the CC0 skin pictures

Status: BUILT, tests green (textures 441, entities 1,342 passed and 4 skipped, tsc clean), not deployed. Seen only in pictures rendered in software on this box.
Worktree `.claude/worktrees/agent-a0bd94a2935c55550` (branch `worktree-agent-a0bd94a2935c55550`).

## What it is
- `scripts/face-bake.mjs <makehuman_system_assets.zip> [--debug dir]` (about 25 s): reads the 20 skin pictures out of the zip as bytes, resamples ONLY the
  head (our head tile, 256 px, through the full base mesh of the reference shape `mx_x`), and writes a detail layer per skin: log2 of the ratio to the
  skin's own median colour (cheeks and forehead), 128 = no change. In the layer: eye opening and lash lines filled in, eyebrows filled in, the picture's
  hair replaced by plain skin, lips eased (gloss and colour), fine lines round the eyes and between the brows softened, hue shifts of dark pictures
  scaled back (few levels in the blue channel), contrast brought toward one level for all skins.
  Output `src/assets/faces/`: `faces.jpg` (5 x 4 tiles of 256, about 68 kB), `faces-lite.jpg` (128 a tile, about 18 kB, the single file takes this one
  through a rule in `vite.config.ts`), `faces.json` (sources, and a 33 x 33 warp per body shape: the shapes' unwraps differ by 2 to 8 texels on the face).
- `src/textures/painters/pedFaceBake.ts`: loader (`loadFaceBake`, awaited by `loadPeople`, decode by `createImageBitmap`, never rejects), `pickFace`
  (two pictures per person by sex, age, group and skin lightness, seeded by the id; mirrored for half the people; the second picture owns the top or the
  lower half of the face more), `sampleFace` (warp, mirror, bilinear, geometric mix).
- `pedPaintFace.ts`: on head tile and eye patch texels the skin is the person's colour times the layer; the painted mottle, cheek, socket, nose, fold,
  forehead line, crow's foot, chin and ear layers are skipped there; kept: eyes (own geometry), brows, lips (painted shape and colour over 22% of the
  picture's), beards, hairline, hats, glasses, masks, freckles. The neck and nape texels are painted as before. Without the layer: the old painter, byte for byte.
- Eye patch texels find their spot of the head tile through a 2 mm grid over the front of the face (`frontMap` in `pedSkinPaint.ts`).

## How to rebuild / look
- `node scripts/face-bake.mjs /path/to/makehuman_system_assets.zip --debug /tmp/x` (debug: `heads-raw.jpg` is the head resample in plain colour: never commit it).
- Sheets: `SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/faces6-sheet.mjs <out> "name=light=shade&yaw=0.65" "old=light=shade&bake=0"`.
- Tests: `tests/unit/textures/face-bake.test.ts`.

## Measured (25 Dec)
- Paint of a new look at 512, median of 30 people, three alternating runs in node: painted 587 / 467 / 465 ms, with the pictures 349 / 320 / 302 ms (the skipped noise layers cost more than the lookups).
- Hosted download: +66,897 bytes (`faces.jpg`) + 74,582 (`faces.json` chunk), loaded once with the people. Single file 11,207,062 -> 11,310,658 bytes (+103,596).
- Game, hosted build, low, real map: 465k triangles, 223 draws, 35 people, no page errors, no NaN. No new draw calls, textures or triangles per person.
- No byte fixture rewritten: every existing test runs without the layer, where the painter's output is unchanged (a test in `face-bake.test.ts` pins that).

## Pictures
- `docs/swarm/teams/sheets/faces6-proof.jpg`: six people, before above, after below (1.6 x zoom). An earlier state: lips and brow lines were tamed further after it.
- `faces6-1.jpg`: the 24 of faces5-1, before left, after right; front, three-quarter, side; shade and sun.
- `faces6-2.jpg`: eight people in the running game, low (top two rows) and medium (bottom two; the page survived: 868k triangles, 373 draws, no errors). Weak evidence: two face the camera, and on medium the depth of field blurs them.

## What I see in them (my own judgement)
- Better: skin reads as skin (nose planes, nostrils, the fold to the mouth, cheeks, real ears from the side); elders carry real folds; deep skin keeps
  form without going red or grey; no seam at the jaw or collar seen from the front or the side.
- Still weak: several light-skinned mouths read as a small pout (the base mesh's mouth is small and full; the side views show the lips stand out in
  the geometry itself); at 1.2 m the gain over round 21 is moderate, not dramatic; eyes still read pale from three-quarter in sun (FACES5's note);
  hair caps, hat fit and beard shells are untouched and are now the loudest "made in code" cue; people still differ more by skin, hair and hat than by face shape.

## Not done
- The CC0 brow pictures and hair pictures were not tried (the pictures' own brows are removed; ours are painted on top as before).
- Head structure (brow, cheekbone, jaw, chin in `pedHead.ts`) was not touched: no budget left after the layer.
- The neck tile and the hands get no picture detail (they stay the person's plain painted skin, which is why there is no seam).
- Not verified: a real graphics card, a real phone, the phone tier in the game, the single file in a browser
  (only built and measured), whether the layer was active inside the game page (inferred: the same `loadPeople` path gave `bake true` on the sheet page).
- If a deploying build must not grow: `faceBakeDebug.on = false` or not calling `loadFaceBake` brings the old faces back.
