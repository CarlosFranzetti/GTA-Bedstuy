# SLOWDOWN (seat Ines), 24 Dec 2026: "framerate goes to crap, starts to get very very slow"

Status, about 17:35 UTC: HANDED BACK. Two growth faults fixed and tested, a governor and a `?debug=perf` record built and seen working in the
running game (software drawing), main.ts lines ready and NOT applied. One growth is still unexplained (GPU textures and geometries, below).
Nothing here was measured on a real graphics card.

## What was found
1. STOREFRONT SHEETS NEVER FREED (`src/world/buildings/mixeduse.ts`, class Atlas was append only). Every new street painted new awning and sign
   tiles; a sheet is 2048 x 1024 (an 8 MB canvas kept in memory, plus the GPU copy with mipmaps). Node walk, tier high, a 1.2 km square twice:
   5 -> 19 sheets after lap 1 and never fewer. FIXED: 8 to 11 live at every sample, 35 freed over two laps.
2. THE CULLER KEPT DESPAWNED CARS AND PEOPLE (`DistanceCuller.hiddenDyn`): anything hidden for distance when it was removed stayed in the set,
   with its whole object tree. Cars despawn at 190 m and the low tier culls at 190 m. FIXED (`prune`). Size of the leak in play: not measured.
3. NOTHING REACTED ON HIGH. `PerfMonitor` only goes medium -> low, once. An Apple Silicon Mac started at pixel ratio 1.5 to 1.75 with the full post
   chain. BUILT: `src/render/Governor.ts`, and lower caps for Apple Silicon in a browser (1.25 base chips, 1.5 for M4 and Pro/Max; app unchanged).
   A fanless laptop getting warm over a session is a POSSIBILITY that fits "gets worse the longer he plays"; not measurable here.
4. SPEED2's warm-up queue held blocks that were dropped before their turn (`GpuWarm.ts`): work for nothing, and memory while they waited. FIXED
   (`cancelWarm`, called where a block, a landmark or a merged cell is dropped). NOT live on either deployed version (the queue is new).
5. STILL OPEN, the next seat's job: on lap 2 of the browser route the GPU held +47 textures and +116 geometries more than at the end of lap 1
   (522 -> 569, 993 -> 1,109), and DOM event listeners rise by 22 per 300 m (1,103 -> 1,389 over 4.9 km). Canvases were flat on lap 2 (371), so it
   is not paint. Suspects from reading, not proven: `Pedestrian.dispose()` frees no geometry, material or texture; `Vehicle.dispose()` frees its own
   materials but not their textures. Use `scripts/dev/slow-soak.mjs --laps 2` and compare lap ends.
6. Bounded, not fixed: one 512 x 128 texture per street name (`materials.sign`, `propsReal.ts`) and one per landmark sign (`landmarks/signs.ts`)
   are cached for good. They stop at the number of names on the map. The Kosciuszko and DeKalb atlases are painted once each: not append only.

## A mistake in my first numbers (so nobody repeats it)
The first browser run showed the JS heap going 1,150 -> 1,750 MB in 2.4 km. Most of that was the PROBE: it replaces the draw with a stub, the stub
never steps SPEED2's warm-up queue, so every block built on the way sat in the queue. `slow-soak.mjs` now opens the page with `warm=0` unless
`--warm`. With the queue off (as on both live versions) the same route gives 1,130 -> 1,391 MB back at the start, and the start value is taken
before the world has finished arriving (13 blocks near against 19 to 32 later; 15,402 lots against 18,482): no steady climb on the way back
(1,402 at 1.5 km, 1,391 at 2.47 km). V8's own split for that run: JS objects 237 -> 258 MB, typed arrays 884 -> 1,193 MB.

## Numbers (tier high, real map, 480 x 270, software drawing: counts only; files in `docs/swarm/tasks/slowdown/`)
Route: 1.2 km out and back (2.47 km a lap). "Before" = the tree at 16:00 UTC. "After" = fixes 1, 2 and the main.ts lines.

| value | before: start | before: back | after: back, lap 1 | after: back, lap 2 |
|---|---|---|---|---|
| canvases (megapixels) | 304 (54) | 373 (75.8) | 370 (71.5) | 371 (71.6) |
| storefront sheets drawn | 5 | 9 to 10 | 7 | 8 |
| GPU textures | 450 | 522 | 522 | 569 |
| GPU geometries | 696 | 1,021 | 993 | 1,109 |
| shader programs | 113 | 117 | 116 | 117 |
| scene objects | 30,421 | 31,527 | 31,545 | 31,389 |
| people / cars | 35 / 991 | 38 / 1,012 | 38 / 1,013 | 40 / 1,004 |
| event listeners | 1,103 | 1,257 | 1,235 | 1,389 |
| DOM nodes, timers | 1,419, 0 | same | same | same |
Caution: both runs in the table were made with the warm-up queue starved by the probe (see the mistake above), so their blocks waited unseen;
counts of canvases, sheets and listeners are not touched by that, textures and geometries may be. The warm=0 run is `soak-after-high-warm0.json`.
The avenue of that route has few shops, so the sheets move little there; the Node square (4.8 km of mixed streets) is where 19 became 8 to 11.
Step and preparation cost per metre (this box, relative): 11 to 14 and 19 to 23 through the whole run, no trend with distance in the warm=0 run.
NOT DONE: the same run on `a3c303ec` (so I cannot say whether today's merge made it worse), a low-tier browser run, night, rain, on foot.

## Built
- `src/render/Governor.ts` (pure, 9 tests): median of one-second windows; one very slow window (over 36 ms) or two slow ones (over 22 ms) step
  down; rungs: pixel ratio 0.85, 0.72, then AO and DoF off, then the shadow map every 2nd, 3rd, 4th frame with ratio 0.62, then view distance 0.8
  and 0.65 with crowds 0.85 and 0.7 and bloom off. No rung rebuilds a shader; no tier change. Up: one rung after 20 s of good windows; a step up
  that is taken back within 15 s doubles the wait (to 640 s at most): in a simulated hour on a machine that cannot hold the upper rung it makes
  9 tries and spends under 2 percent of the time slow. First 6 s of play, 1.5 s after a change and hidden-tab gaps are not judged.
- `src/render/PerfRecord.ts` (3 tests): `?debug=perf` box with a Copy button: tier, pixel ratio, picture size, GPU string, then per 30 s: frames,
  median and worst frame, long frames, draws, triangles, textures, geometries, programs, heap, governor rung, people, cars, sheets; then what the
  governor did. Last ten minutes kept. Nothing is sent anywhere.
- `src/render/GpuProfile.ts`: Apple Silicon in a browser 1.25 / 1.5 (was 1.5 / 1.75), buffer width 2880 (was 3840). Desktop app unchanged.
- SEEN in the running game (`scripts/dev/governor-check.mjs`, patched copy, tier low, software drawing): no page errors; governor 0>2>4>6 in 14 s,
  pixel ratio 1 -> 0.75, median frame of this box 412 ms -> 50 ms; the box shows its text. That proves the wiring only.

## For the lead: src/main.ts
`python3 scripts/dev/slowdown-main-patch.py src/main.ts` applies it (it asserts every anchor); the same as a diff: `docs/swarm/tasks/SLOWDOWN-main.diff`.
It adds the governor (on by default; off with `?q=`, `?perf=0`, `?governor=0` or Settings Auto off; `?governor=1` forces it), feeds it real frame
times, scales view distance, crowd, post passes and pixel ratio by its rung, draws the shadow map every n-th frame on low rungs, and mounts
`?debug=perf`. Pixel ratio floor 0.75. KNOWN: `PerfMonitor` still does its one-way medium -> low drop beside it.

## Tests (one worker)
render 368, core 259, world 1,150 (5 skipped) green; sim 271 green with `bench-sim` red when run beside a browser soak and green alone; tsc clean.
New: `storefront-sheets-soak` (84 s; before: 19 sheets against the limit of 12), `culler-prune`, `governor`, `perf-record`, one case in `gpu-warm`.
Numbers changed in a pin-only test (`gpu-profile.test.ts`): M1 and M3 1.5 -> 1.25; M2 Pro, M4, M4 Max and the masked Apple GPU 1.75 -> 1.5.

## Not done
- Item 4 of the brief (first-approach stops, the start view behind a blue awning): not touched.
- The lead's asks on the sheets: slot reuse (I free whole sheets instead, and repaint tiles from old sheets: tiles painted 1,902 -> 4,761 over the two
  laps of the Node walk), changed-rectangle upload (a sheet still goes up whole, once per block), dropping the canvas copy (kept: streaming paints into it).
- Hard caps on other lists (blood, tyre marks, particles, audio voices): not audited.
- Whether SPEED2's warm-up queue helps or hurts on a real machine: not known; `?warm=0` turns it off.

## Lead, 17:30 UTC: applied and added
- `src/main.ts` lines applied (the patch script and diff are gone; the code is in the tree).
- Governor: a browser that holds 30 frames a second whatever is drawn (a power saving mode) is recognised after 5 windows at the bottom rung and gets its full picture back.
- `Pedestrian.dispose` frees the person's bone texture. Skins and body geometry are shared per variant and capped (72 on desktop, 14 on phone), so most of the lap 2 growth is that cap filling, by reading of the code; the listener count is not explained.
- People in the AO depth buffer are a tapering figure, not a capsule: the pale box at everyone's feet on medium and high is gone. The start view looks up the sidewalk, not from under the shop awning.
- Seen, not fixed: dark cross-hatch patches on the sidewalk by walls on medium and high (soft-shading pass suspected); the player's sweater has a ragged back neckline.
