# Stutter and slowdown on Apple Silicon Macs (WebGL2, Three.js 0.186)

Seat: Nadia Kessler (RESEARCH5), 24 Dec 2026. Desk research only. Nothing was run, rendered or measured on a Mac.
"Accessed 24 Dec 2026" applies to every link; the page's own date is given where it shows one.
Read for comparison: `docs/swarm/tasks/SMOOTH.md`, `STOPS2.md`, `SLOWDOWN.md`, `PICFIX.md`, `src/render/Governor.ts`, `PerfRecord.ts`.

## Ranked suggestions

Efforts are rough guesses. The order is by (likely value) / (effort), not by proven effect: we have no numbers from a real card.

### 1. Make `?debug=perf` say what each stop was, then get one record from the owner. Effort: small.
- Gap: the record keeps median, worst and count over 50 ms per 30 s. It cannot tell a shader stop from an upload, a garbage
  collection, a build in our own code, heat or a 30 Hz power hold.
- Add, for each frame over 50 ms (keep the last 20): CPU ms of update and of `pipeline.render()`; change since the frame before in
  programs, geometries, textures and heap (heap fell = a collection ran); what was built (PeopleForge, streamer, car warm).
- Add once: the refresh rate seen (shortest steady interval), `document.hidden` count, governor lines (already there).
- In Chrome and Edge 123+ also log Long Animation Frames entries (over 50 ms, names the script). Not in Safari or Firefox.
  https://developer.chrome.com/docs/web-platform/long-animation-frames (no date shown)
- Also: the desktop app passes only `--debug-gfx` and `--q=` to the page (`native/src/policy.ts`), so `?debug=perf` cannot be
  opened in it. A `--debug-perf` switch would fix that.
- We would know it helped: his record names a cause for most long frames.

### 2. Warm the DRAW, not only the compile. Effort: about a day.
- Evidence (primary): ANGLE's Metal backend builds the Metal render pipeline state inside `setupDraw`, at draw time, from the shader
  pair and the pipeline description (formats, blending and so on).
  https://chromium.googlesource.com/angle/angle/+/refs/heads/main/src/libANGLE/renderer/metal/ProgramExecutableMtl.mm (main, fetched 24 Dec)
- So `renderer.compile` / `compileAsync` (what `main.ts` and `GpuWarm.ts` use) links programs but cannot have built every pipeline.
  Our boot warm-up then calls `pipeline.render()` once from the start camera: only what is in view gets drawn.
- Three also uploads a mesh's buffers at its first draw (PICFIX says the same: "not measured").
- Secondary evidence (other projects, not checked by us): warm-up draws cut mid-game first draws on iOS WebKit, with everything shown
  and frustum culling off for one frame behind the loading card (PR of 24 Oct 2026, no Metal timings):
  https://github.com/twanlass/sim-taxi/pull/694 . Another reports that `KHR_parallel_shader_compile` says "done" before the pipeline
  exists: https://github.com/sargunv/orbis/issues/182 (from a search summary only).
- Fix: one extra boot frame through the real path (main, shadow, AO passes) with culling off and hidden effect meshes shown (rain,
  fire, blood, night lamps), without changing the light count. For streamed blocks, draw a new program or blend state once off screen.
- Unsure: how long a pipeline build takes on his M4; how much macOS caches between visits (a second run may already be smooth).
- We would know it helped: long frames where programs did not change and our own update was short become rare; a first visit after
  clearing site data feels like the second.

### 3. Draw at 60 by default on 120 Hz screens, and offer 30. Effort: very small (the cap exists: Settings `fpsCap` 0/30/60).
- ProMotion MacBook Pros run Chrome's frame loop at up to 120 Hz (general knowledge, not sourced here). Safari stays near 60 unless a
  feature flag is turned off: https://bugs.webkit.org/show_bug.cgi?id=173434 (still open; latest comments Nov 2025).
- MacBook Air has no 120 Hz panel and no fan. Uncapped on a 120 Hz screen means up to twice the GPU and CPU work, so more heat and
  battery drain. That heat causes a slow decline on THIS machine is a hypothesis; we have no sourced figure for throttling times.
- `Governor.ts` only reacts when the median passes 22 ms, so it lets a machine run flat out at 120 until it is already slow.
- The simulation is fixed-step (`Game.ts`), so a cap should not change play.
- We would know it helped: on the same route for 10 minutes, the last lines of the record stay like the first, and the fans (if any)
  are quieter. Ask the owner whether 120 matters to him before changing the default.

### 4. Turn off Three's shader error checks in the shipped build. Effort: one line in `main.ts` (lead only).
- `renderer.debug.checkShaderErrors` is `true` by default and nothing in `src/` sets it. At a program's first use it reads the info
  logs and `LINK_STATUS`, which are blocking calls. Three: "It may be useful to disable this check in production for performance gain"
  (`node_modules/three/src/renderers/WebGLRenderer.js`, three 0.186).
- MDN (page modified 31 Oct 2026): status queries block until compile or link ends; avoid `getError` / `getParameter` in production.
  https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
- Line: `renderer.debug.checkShaderErrors = import.meta.env.DEV;` (read it as a single property, see MEMORY on `import.meta.env`).
- Gain is probably small where `compileAsync` already finished. Cost: a broken shader on a player's card is no longer logged.
- We would know it helped: shorter frames where the program count rises.

### 5. A two-minute A/B of the graphics backend. Effort: none (owner).
- There are open reports that ANGLE Metal stutters where ANGLE OpenGL does not, on Apple Silicon: thread of 30 Oct to 3 Nov 2025,
  Google engineers saw it on an M3 Air, no confirmed cause or fix; one poster suspects indexed draws.
  https://groups.google.com/g/angleproject/c/fzOgBCPtpnU
- It may not apply to us. OpenGL on macOS is deprecated by Apple, so this is a diagnosis tool, not a default to ship.
- App: start it with `--angle=gl` (already supported by `chooseAngle`; default on Mac is `metal`). Chrome: `chrome://flags`, "Choose
  ANGLE graphics backend", then restart; set it back afterwards. `chrome://gpu` shows which backend is in use.
- Safari has no switch: comparing Safari with Chrome on the same route is still informative.
- We would know: stops vanish under one backend and not the other. Then it is the driver layer, not our code.

### 6. Know about power modes before blaming the game. Effort: none now; small to detect.
- Low Power Mode (many recent Macs, MacBook Air 2024+ and Pro included) reduces energy use; High Power Mode only on Pro/Max chips.
  System Settings, Battery, Energy Mode. https://support.apple.com/en-us/101613 (5 Nov 2026)
- Chrome's Energy Saver can run when unplugged and lowers the refresh rate of `requestAnimationFrame`; Google gives no figure.
  https://developer.chrome.com/blog/memory-and-energy-saver-mode (no date shown)
- WebKit holds pages at 30 in Low Power Mode, stated as intentional for iOS: https://bugs.webkit.org/show_bug.cgi?id=215745 (2020).
  Whether macOS Safari does the same today is uncertain (secondary reports only).
- We already handle a 30 Hz hold, but only after stepping down to the bottom rung and waiting 5 windows (`LOCK_WINDOWS`). Possible
  change: if frames are steady at 33 ms from the first window, treat it as held at once, and say so on screen.
- We would know: the record shows a flat 33.3 ms median that no rung changes.

### 7. Cut the 1.9 MB of JavaScript garbage per frame. Effort: medium.
- SMOOTH measured it and did not find the sites (about 110 MB/s at 60 fps). V8 collects young objects with main-thread pauses that are
  split over helper threads and may use idle time: https://v8.dev/blog/trash-talk (3 Jan 2019). Safari's collector differs; no claim here.
- Likely small stops, not the big ones. Do it after item 1 shows heap drops on long frames.
- Tool: Chrome DevTools allocation sampling on a quiet machine (does not need a real card).
- We would know: bytes per frame in the probe fall; fewer long frames with a heap drop.

### 8. For the progressive slowdown: finish the growth count on a real machine. Effort: small to medium.
- SLOWDOWN fixed two leaks and built the governor. Still open there: +47 textures and +116 geometries on a second lap (partly a cap
  filling, by reading of code, not proven) and rising listeners (PICFIX: not a leak).
- MDN: WebGL cannot report video memory; keep an estimate; running out can show as a lost context. Apple Silicon shares that memory
  with everything else open (general knowledge).
- Fix: after a 20 minute session compare the first and last lines; chase whatever still climbs.
- We would know: textures, geometries and heap level off while median frame time stays put.

## Already covered, or not worth a seat now
- Pixel ratio on Retina: caps of 1.25 / 1.5 in browsers and a governor that lowers further (`GpuProfile.ts`, `Governor.ts`). Fine.
- Background tabs: Chrome does not run `requestAnimationFrame` in a hidden page (https://developer.chrome.com/blog/background_tabs);
  we pause and drop gaps over 1 s. The app disables background throttling. Other busy tabs still share the machine.
- Extensions: an extension script can add main-thread work (LoAF does not attribute it). Test in a private window. Not sourced further.
- Texture uploads mid-frame: already sliced (`initTexture`, `GpuWarm`, `PeopleForge`). Partial buffer updates already use update ranges.
- Big CPU stops (people, hair, building lots, police spawn, dents): measured in STOPS2; those are ours, on any computer.

## What the owner can do (about one minute to start)
1. Plug in the charger. Battery menu: note whether Low Power Mode is on.
2. Open the game with `?debug=perf` added to the address, in a private window (no extensions), other heavy tabs closed.
3. Press Space, walk or drive for one minute, press **Copy**, paste it to us. Say: Mac model, browser, "stops" or "slow".
4. If it gets slower later: press Copy again after 10 minutes and send both.
5. Only if asked: in Chrome open `chrome://gpu` and copy the "Graphics Feature Status" block; in Activity Monitor open the Memory tab
   and note the colour of "Memory Pressure" while the game is slow.

The record holds the graphics card name, no personal data, and nothing is sent by the game.

## Not verified
- No Mac, no real GPU, no Safari. No pipeline build was timed. The owner's exact model (Air or Pro) is not known to this seat.
- Items 2 and 5 rest partly on other people's reports. Item 3's heat argument is reasoning, not a measurement.
- Developer forum thread on Low Power Mode 30 fps (developer.apple.com/forums/thread/795447) could not be read (HTTP 429).
