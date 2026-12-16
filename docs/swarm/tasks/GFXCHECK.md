# GFXCHECK: screen artifacts, light and shadow faults (15 Dec 2026)

Status line: real map swept on phone, low, medium and high (sheets `docs/swarm/teams/sheets/gfx-<tier>.jpg` and `-diff.jpg`, pixel stats `GFXCHECK-stats-<tier>.txt`). NOT swept: the grid map (every tier) and a few more views. NO FIX LANDED: one fix tried (haze past the AO reach) did not remove the band and was reverted. Tools: `scripts/dev/gfx-sweep.sh|mjs`, `gfx-sheet.py`, `gfx-toggle.mjs`.

Owner (27 Nov): "there are screen artifacts in some graphics modes and lighting and shadow issues." On 15 Dec, which setting?
"Not sure, check them all."

Plan: hosted build, per (map, tier) one boot; inside it 6 fixed viewpoints at late afternoon / dusk / night, rain on and off,
SMAA on and off; contact sheet per tier `docs/swarm/teams/sheets/gfx-<tier>.jpg`; flicker diff between two frames a step apart.
Rendered in software (swiftshader): looks only, never fps. Findings and fixes below.


## Findings (looked at in software-rendered pictures, 640x360; nobody saw a real GPU)
1. MEDIUM (and high, wherever the horizon is open): a pale horizontal band with a hard top and bottom edge across the street
   at the horizon, over the bases of far buildings (`gfx-frames/medium-car-dusk-band.jpg`, `gfx-toggle-medium-park.jpg`). Switched off one pass at
   a time: it stays with DoF off and bloom off and DISAPPEARS with AO off (`pipeline.setPostOptions({ao:false})`), so it comes from the
   AO G-buffer path (GTAO or the FxPass composite that shares it). The G-buffer draws static proxies only within `AO_REACH` = 70 m
   (`src/render/AoProxy.ts`); the band sits where that depth ends. TRIED: giving no-depth pixels the haze of the reach distance in
   `ssr.ts`: no change in the picture, reverted. Next: toggle FxPass haze (`FX_TIERS.medium.haze`) and GTAO separately, and compare with
   `AO_REACH` raised to 150 (costs proxy draws).
2. All tiers: shaded building faces go near-flat black, e.g. the alley view at dusk (high: pure black wall, medium and low: flat navy). Night frames
   are 12 to 36 percent pure black on some views. Cause not found (ambient only on a face turned from the sun, AO on top at medium and high).
3. Phone: during streaming after a move, a big black slab (an unlit building piece) shows for a frame set, and buildings pop in (park view, rain and SMAA columns).
   Seen once; not reproduced in a second run.
4. Wet road (rain) on low: a milky bright strip down the road centre far away (junction rain): the sky reflection; looks as designed, flagged only.
5. Flicker test (second frame a step and a 3 cm camera nudge later, difference x4): only edges light up, no flat-surface speckle, on every
   tier. This renderer resolves depth finer than a real GPU (see `DepthRange.ts`), so z-fighting of thin layers is NOT ruled out.
   Static look: decals have polygon offsets; road markings sit 16 to 20 mm above the road (`meshRoads.ts`, fights past about 230 m on 24-bit depth);
   `clutter.ts` road stains sit 1 to 2 mm above the road WITH polygonOffset -3.
6. Shadows: one sun map per tier (low 1024 over 120 m, medium 2048 over 160 m, high 4096 over 200 m), no cascades, so shadows end at the box edge
   (60, 80, 100 m from the player). Acne and peter-panning not seen in any frame (biases were tuned by a prior seat).
7. SMAA on vs off: frames differ only at edges; no new artifact seen. Rain on vs off: wet roads, streaks; no artifact seen.
8. Not seen: NaN speckle (isolated-pixel counts are tree leaves and lamps), blown-out patches (blown 0.00 to 0.09 percent), banding, wrong fog colour.

## Budgets (start view, this run; unchanged because nothing in src was changed)
phone 252,881 triangles / 86 draws; low 394,019 / 247 (over the 220 draw budget, as before); medium and high in the stats files.
