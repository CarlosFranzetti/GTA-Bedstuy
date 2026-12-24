# PICFIX (seat Ines), 24 Dec 2026: picture glitches on medium and high, first-approach stops, listener growth

Status, 18:50 UTC: task 1 FIXED IN THE TREE with before and after pictures (sidewalk dots; soft edges round near people, which needs two
lines in `src/main.ts`, below). Task 2: the drive probe is running (tier high). Task 3: probe written, not run yet.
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

Pictures (medium, 960 x 540, software drawing): `docs/swarm/teams/sheets/picfix-sidewalk-before-after.png` = live build, live build with the
seed snapped in the page, the fixed build. The dots are gone in both fixed pictures.

## 1b. Edges of people on medium and high
Two different things were seen, both real:
- SOFT, SMEARED OUTLINE (hat, shoulders, hands) of anyone near the camera. Cause: the AO depth buffer holds a narrow stand-in figure for a person
  (`personProxy`), so arms, hands and most of both legs lie outside it and carry the depth of the street behind; depth of field then blurs them with
  the background (16 taps turned by a per-pixel noise, hence ragged on a real screen). FIXED: `RenderProxies.addPerson` (`src/render/AoProxy.ts`)
  draws people within 14 m of the camera, at most 6, into that buffer as themselves: a copy of the visible skinned mesh that shares geometry and
  skeleton (no new buffers; one draw each in the G-buffer pass; measured at the start view on medium: +3 to +4 draws, +26k triangles). Others keep the
  stand-in. Test `tests/unit/render/ao-people.test.ts` (4). Camera held still, before and after: 185 pixels of the 120 x 200 crop round the player
  change by more than 30 of 765; the picture is `docs/swarm/teams/sheets/picfix-person-edges-before-after.png` (left before, right after: hat rim,
  neck and hands are crisp). It was checked through a page hook that calls `addPerson`; it needs these two lines in `src/main.ts`:
    line 716: `proxies.addPed(b.x, b.z);`  ->  `proxies.addPerson(p.object3D, b.x, b.z, refX, refZ);`
    line 725: `proxies.addPed(b.x, b.z);`  ->  `proxies.addPerson(player.object3D, b.x, b.z, refX, refZ);`
- PALE SPECKS along the inner sleeve and the trouser side of the player in ONE outfit (a navy crew sweater; material name `ped:player-wh-2` in that
  boot). They stay with AO, depth of field and FxPass off and with `addPerson` on, and are absent on the boots where the player wore a puffer or a
  blazer: so they are in that garment's paint or geometry (a job for the body seats), not in a pass. NOT FIXED. The player's outfit changes from boot
  to boot here, so I could not get the same outfit twice to look closer.
- Cars have the same kind of stand-in in that buffer (two boxes): the same soft outline is likely on a car seen close. Not looked at.

## Tools
- `scripts/dev/picfix-shoot.mjs`: the start view (or `--cam`) with passes, lights, maps and pieces of the ground shader switched off one at a
  time (`--variants`), `--eval file.js` to question the scene. Medium takes 6 or 7 pictures a boot; the 8th crashed the page.
- `scripts/dev/picfix-stream.mjs`: a drive at 20 m/s, one step and one drawn frame per 1/60 s, CPU profile on: frames whose main-thread time outside
  the draw is over 8 ms, split by part, with the functions that ran in them. NOT RUN YET.
- `scripts/dev/slow-soak.mjs --listeners`: who calls addEventListener and removeEventListener during the drive. NOT RUN YET.

## Found beside the task
- `npx tsc --noEmit` at 18:30 UTC: one error, not mine: `tests/unit/game/combat/feel.test.ts(37,43)`.
