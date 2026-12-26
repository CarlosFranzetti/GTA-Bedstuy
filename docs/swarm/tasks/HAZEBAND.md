# HAZEBAND (seat Noor): the pale band across walls near the camera (medium, high)

26 Dec 2026. Done, measured at medium in software; not seen on a real graphics card.

## Cause (proved)
AO, haze and depth of field read the depth of GTAOPass's own render of the stand-in scene (AoProxy), built once at boot.
Sites and blocks streamed in later were not in it. Boot proxies, checked by vertex match on the full builds (medium):
96 of 99 landmark sites not held (held: petiski-brasiski, throop-west, throop-east), 40 of 43 sampled blocks (every 12th of 513)
not held. That covers parks, pools, housing, churches, schools (KOSC school and residence sites too), station stairs, the avenue
rows (DeKalb), the throop-back / throop-north facade rows, el station. Full list: `scripts/dev/haze-shoot.mjs <out> --coverage`.

## Fix
`src/render/SceneDepth.ts`: depth and normals come from the colour render's own depth buffer (one full-screen draw). The composer's
two targets get depth textures on medium and high; GTAOPass gets `setGBuffer` and draws no scene. `RenderProxies.attachToPipeline`
returns false for such a pass (no people copies). Low and phone untouched. No main.ts change.

## Measured (medium, 18.4 h, before -> after: draws; triangles)
wax 416 -> 388; 896k -> 831k. throop 451 -> 427; 1,114k -> 1,001k. kosc 539 -> 503; 1,148k -> 1,040k. dekalb 458 -> 429; 1,030k -> 908k.
Wall foot at WAX DELI 16 to 22 percent darker in two sampled strips (ambient shade that was missing). Sheet: `teams/sheets/hazeband-before-after.jpg`.
Switching medium, rain, low, high, medium and a resize: no page errors, no GL errors (only ReadPixels stall notes).

## Left over
- The AO half of `RenderProxies` (the `ao` scene, its hulls, the people copies) is now unused: can be removed later with its tests.
- The HAZE_TRUST fade (45 to 70 m, ssr.ts) is no longer needed for correctness; kept so the look does not change.
- Seen in the rain shot, before and after alike: a faint pale rounded rectangle on screen above the player's spot (the player was not hidden
  in that shot's camera). Not looked into.
- Not verified: a real GPU (Mac, Windows), high tier by eye, the frame cost.
