# FACES6 (Mirela Voss), round 23: faces from the CC0 skin pictures

Status: BUILT, tests being run, not deployed. Seen only in pictures rendered in software on this box.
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

## Not done (see the report at the end of this file when written)
- The CC0 brow and hair pictures were not tried. Head structure (pedHead traits) not touched.
