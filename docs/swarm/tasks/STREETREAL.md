# STREETREAL (26 Dec 2026): the street as real as the new people

Status: started. Base: laughing-volta-47hi3v + WALLS2 merged. Release lock up at start: code reading only until it goes.

Plan, in order of what moves the picture (start view on the real map):
1. Sidewalk concrete (lighter, matte, 1.5 m flags, joints, gum, cracks, kerb).
2. Shade: sky and bounce light, contact shadow at wall bases.
3. Home wall: relief in brick, sill stains, sidewalk grime, ledge between materials.
4. Windows: reveal, darker glass with sky/street reflection, blinds.
5. Mission column softened. 6. Two HOME signs in the opening.

## Written, not yet rendered or tested (release lock up until about the end of round 23's check)
- Concrete (streetShader.ts SIDEWALK_GLSL): 1.32x lighter and greyer, per-flag tone spread halved, joints thinner, an expansion joint every
  fourth flag, more gum, worn pale edge at the kerb, more grime at the building line. Painter joints lighter; normalScale 0.5 -> 0.35.
- Shade (LightingConfig.ts): day fill 09:00 to 18:00 stronger, ground bounce lighter and warmer. Night keys unchanged.
- Walls (lotTone.ts): the painted lower storey keeps the brick joints and patches; stone ledge at its top with shadow; brick joints bumped
  from the photo's mortar; splash dirt and corner shade at the pavement; sill runs a little stronger.
- Windows: darker glass with the roofline across the road in the lower sash; head and jamb shadow; glass env 1.7 -> 1.15.
- Mission column: fades up, fades out nearer than 22 m, front faces only, narrower.
- People's feet: `BlobShadows.pedContact`, off until the lead adds `blobs.pedContact = true;` after `blobs.setEnabled(...)` in src/main.ts (one draw call).
- Tool: scripts/dev/streetreal-shoot.mjs (base for "before": 5406db2c).

## Result (26 Dec)
Sheet: docs/swarm/teams/sheets/streetreal-before-after.jpg (low tier, built hosted dist; base 5406db2c). "after" has `blobs.pedContact = true`, set by
the capture tool: players get it only with the lead's line in src/main.ts. The far block streamed in "start view after" and not before is capture timing.
The environment map strength on window glass went 1.7 -> 1.15 (two pinned lines in tests/unit/textures/materials.test.ts, 188 and 368, updated).

Draws / triangles, before -> after (software, free camera, streaming waited for; crowd and traffic differ run to run):
- phone home 114/324.6k -> 113/324.9k (over the 300k budget before and after); night home 119/324.7k -> 118/325.0k
- low home 268/484.3k -> 269/485.1k; DeKalb 277/463.1k -> 278/463.4k; night home 273/496.0k -> 253/506.9k
- medium home after 453/870k; no "before" (page crashed 3 times)
- high home 529/1,019k -> 556/1,079k (one run each, difference not explained)
Single file 10,793,384 -> 10,797,073 bytes. Tests: game 688 (7 skipped), render 388, textures 448, world 1,217 (6 skipped); tsc clean.

Not done: shaded sides are only a little lighter; no photographs of Brooklyn streets were compared; the opening cutscene was not rendered (one HOME
sign in the start view on all tiers); gum and cracks barely read; far buildings untouched; no medium or high night comparison; no real graphics card.
