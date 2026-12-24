# SMOOTH (Jonah): smoother play, measured causes

Status (24 Dec): probe written; TrafficSystem fix in the tree; buildingStream and frame limiter not yet changed.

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

## Open
- M4 report (stop about every 3 s): first suspect is SkyDome's environment re-capture in twilight (0.05 game h = 3.0 real s). Lead is reading it.
- buildingStream: far boxes are built unbudgeted; a single near step can overshoot the budget.
- Frame limiter in src/core/Game.ts: a 60 cap on a 144 Hz screen gives 48 (arithmetic, not measured).
