# SMOOTH (Jonah): smoother play, measured causes

Status (24 Dec): probe written; TrafficSystem, buildingStream (far boxes) and frame limiter changed. Handed back 12:4x UTC. NO before/after table.

## Probe
`scripts/dev/smooth-probe.mjs` (header says how). Real map, tier low by default; tier HIGH not measured yet. It takes 3 to 10 minutes here
(boot alone 60 s), not one. Scripted drive at 20 m/s; times are step + render preparation with the GPU draw stubbed. Noise: not yet known.
A frozen copy of the tree is used for before/after, so other lanes' edits do not mix in.

## Measured so far (before, low)
- Start view: 232 to 248 draws, 359k to 435k triangles, 202 shader programs, 989 cars, 35 people.
- Pedestrian scheduler (`stepPeds`) 1.15 to 1.28 s per bad frame, three times in 150 m. First use of spawn 340 ms. Building stream one frame 265 ms.
- About 1.9 MB of JS allocation per frame. 5 new shader programs in 165 m.

## Done
- `src/game/TrafficSystem.ts`: sidewalk ids cached (were listed, 35,797 keys, every 0.25 s); ring and lane searches go through cells (same
  order); crosswalk set built through cells. Two 120 s real-map runs (seeds 7, 4242) give identical output before and after.
  In node: stepPeds total 8,605 -> 575 ms over 900 calls, pickRingNode 691 -> 181 ms. Browser after-numbers not in yet.

- `src/world/roadnet/buildingStream.ts`: far boxes of the per-frame call are spread (nearest first, FAR_BUDGET_MS 2; a box inside
  the near range is never delayed; calls with an explicit budget build all). New test in roadnet-stream.
- `src/core/Game.ts`: `FrameLimiter` keeps due times (before, by arithmetic: a 60 cap drew 48 fps on 144 Hz, 45 on 90 Hz). Test in
  tests/unit/core/frame-limiter.test.ts. The cap is off by default.

## Boot freeze and stalls (from reading the code; lines sent to the lead; NOT measured)
- compileAsync with no render target built the wrong shader variants (screen: ACES, sRGB), so the first render rebuilt all of them in
  one block. Lead applied the fix in src/main.ts (warm render target, applyGraphics first, textures uploaded in slices).
- The sky's environment map is first captured in drawFrame, after the warm-up, so the first frame changes every lit program again.
  Line sent: `sky.update(...)` before the compile.
- The fire's PointLight was added at the first fire (every lit program rebuilt): lead moved it to the constructor.
- Nightfall, rain, police lights, car entry: no light-count change found. No hosted 2k textures exist, so no map is ever added.
- Settings changes of tier, shadows, textures: an "Applying" card with a re-warm sent as main.ts lines.

## Open / not done
- Allocations (about 1.9 MB a frame): sites not attributed (the allocation run did not finish on the loaded box).
- Draws at the start view (232 to 250 against 220): not reduced.
- A single near-chunk step (one lot build) can still overshoot the streaming budget.
- bench-sim FAILS here: median 6.7 ms against its 5 ms mark at load average 16 to 28 on 4 cores. Not re-run on a quiet box.
- Tests: game 651, render 351, world 1148, core 259 passed; sim 271 passed, 1 failed (bench-sim); tsc clean.
- The probe's before/after runs were stopped: at that load they would have measured the other lanes, not the change.
- Tier HIGH and a real GPU: nothing measured by this lane.
