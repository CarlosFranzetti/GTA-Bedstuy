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


## GFXFIX (16 Dec 2026, seat Quinn): the band and the shaded faces

Status (updated as I go): FAULT 1 CAUSE FOUND AND FIXED in `src/render/ssr.ts` (see below). FAULT 2 in progress: levers being measured with `scripts/dev/gfx-shade.mjs`.

### Fault 1: the pale band at the horizon (medium, high)
Evidence, one toggle at a time on the park view at dusk (medium, `scripts/dev/gfx-toggle.mjs`, crops in `docs/swarm/teams/sheets/gfx-fix-band.jpg`):
- all passes on: band. noAo: gone (as GFXCHECK found). noContact (FxPass contact taps off): band stays. noHaze (FxPass HAZE define removed): GONE.
  So the band is FxPass's aerial haze, not GTAO and not DoF. (AO off also removes it only because FxPass reads the AO pass's depth, which is then not drawn.)
- G-buffer picture (GTAOPass output = Normal, `park-medium-normal.png`): from the horizon down, the frame holds ONLY ground normals; the far
  facade is not in the G-buffer at all (static cell proxies are drawn only within `AO_REACH` = 70 m of the camera, `AoProxy.ts`), but the ground keeps
  its depth out to the far plane. The haze shader took the far ground's distance for the building, so the facade rows between the horizon and the
  last row with a proxy got the full far haze: a pale band with hard top and bottom edges.
- GFXCHECK's first try (haze for pixels with no depth) could not work: the band pixels HAVE depth (the ground's).
Fix: `ssr.ts` fades the haze to zero between `HAZE_TRUST_START` = 45 m and `HAZE_TRUST_END` = 70 m of depth (the reach of the proxies), so the pass never
trusts depth the buffer cannot vouch for. Beyond that the scene fog already does the distance haze. AO stays on. Contact taps already stop at 45 m.
Not changed: DoF reads the same depth and would blur far facade rows by the ground's distance; not visible in the crops, left alone.
Tool change: `gfx-toggle.mjs` got variants noFx (does not work: setPostOptions re-enables the pass), noHaze, noContact, noPost.
