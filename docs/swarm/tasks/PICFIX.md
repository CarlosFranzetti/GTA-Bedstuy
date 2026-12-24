# PICFIX (seat Ines), 24 Dec 2026: picture glitches on medium and high, first-approach stops, listener growth

Status, 18:35 UTC: task 1 CAUSE FOUND AND FIXED IN THE TREE (before and after pictures being made); tasks 2 and 3: probes written, not yet run.
Rendered in software here: looks and counts only. Nothing was seen on a real graphics card.

## 1. Dark dotted patches on the sidewalk (the "cross-hatch")
NOT the soft-shading pass and not shadows. Switched off one at a time on medium at the start view (`scripts/dev/picfix-shoot.mjs`): the patches
stay with AO off, FxPass off, the AO blend at 0, the sun shadow off, and with the sidewalk's colour, normal and roughness maps each removed. They
go only when the ground detail shader's result is dropped (`diffuseColor.rgb = gdCol * gdTone` in `src/textures/streetShader.ts`), and they MOVE
when the camera moves (the lazy camera drifts between two hand-drawn frames).
Cause: the sidewalk shader takes a per-block seed from a vertex attribute (`vColor.y`, the same number at every vertex of a block) and feeds
`seed * 97` into hashes that decide, slab by slab, tone (light, dark 0.76), stains, cracks, heaved slabs. An interpolated "constant" still differs in
its last bits from pixel to pixel (sidewalk triangles are up to a block long), the hash multiplies that by about 20,000, so every slab whose hash sits
near a threshold flips between two looks pixel by pixel: dotted dark rectangles, one slab each. On a real card the wobble is different but there too.
It is on every tier (the shader is the same); it was noticed on medium and high.
Fix: the seed is snapped to its 0.001 step in the fragment shader (sidewalk and asphalt branch; the asphalt branch also read the road class with
`floor()` of the same wobbling number). `src/textures/streetShader.ts`, program key `gdetail4` in `groundVariation.ts`. No new uniform, texture or draw.
The "dotted squiggle" on the pavement in `start-view.jpg` (bottom centre) is the shader's sealed crack on a slab (`cline`, by design); not changed.

## Tools
- `scripts/dev/picfix-shoot.mjs`: the start view (or `--cam`) with passes, lights, maps and pieces of the ground shader switched off one at a
  time (`--variants`), `--eval file.js` to question the scene. Medium takes 6 or 7 pictures a boot; the 8th crashed the page.
- `scripts/dev/picfix-stream.mjs`: a drive at 20 m/s, one step and one drawn frame per 1/60 s, CPU profile on: frames whose main-thread time outside
  the draw is over 8 ms, split by part, with the functions that ran in them. NOT RUN YET.
- `scripts/dev/slow-soak.mjs --listeners`: who calls addEventListener and removeEventListener during the drive. NOT RUN YET.

## Found beside the task
- `npx tsc --noEmit` at 18:30 UTC: one error, not mine: `tests/unit/game/combat/feel.test.ts(37,43)`.
