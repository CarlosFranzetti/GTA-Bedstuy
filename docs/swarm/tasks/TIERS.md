# TIERS: native, browser and phone (paper only, 25 Dec 2026)

"Measured" means from our own notes and release checks (software rendering, no real graphics card, no real phone).
Everything marked "guess" or "proposed" is not measured. No frame rates anywhere.

## 1. What each build gets

| | Native apps (Mac, Windows, Linux) | Desktop browser | Phone browser |
|---|---|---|---|
| Buildings | Today: same as browser. Proposed: every photo-rebuilt house in full (reveals, sills, stoops, ironwork, shopfront depth) at any distance in view | Photo-rebuilt near the player, simpler far off (as now) | Same shapes and colours, simplified; no ironwork, tanks or wires (as now) |
| Picture sizes | Today: same as browser. Proposed: 2048 px for the rebuilt blocks (guess: none exist yet) | As painted; 512 px photo sets | Surfaces half size, photo maps 512 px, no relief maps |
| People | 40 (proposed: finer faces and hair near the camera) | 40 | 14 |
| Cars | 30 moving; 24 in full detail | 30 moving; 8 to 14 in full detail (low, medium) | 10 moving; 3 in full detail |
| View distance | Cull 220 m, full car models to 72 m (today's "high"). Proposed: 300 m (guess) | Cull 190 to 220 m | Cull 110 m, fog ends 100 m |
| Triangles | Budget 2.0 M. Proposed 3 to 4 M (guess) | Budget 500 k low, 1.2 M medium. Measured start, low: 469 k real map, 396 k grid | Budget 300 k. Measured start: 282 k real, 189 k grid |
| Draw calls | Budget 450. Proposed 700 (guess) | Budget 220 low, 320 medium. Measured low: 242 real, 225 grid (over) | Budget 150. Measured 76 real, 96 grid |
| Download | Measured: Linux AppImage 175 MB (24 Dec). Proposed cap 500 MB (guess) | First load not measured. All of `public/` is 58 MB, mostly radio records and voices fetched as used | 7.0 MB at boot (measured before later additions) |
| Memory | Not measured in an app. Proposed ceiling 2 GB (guess) | Medium, after a drive: 180 MB script heap, 600 MB arrays (25 Dec) | Real map 144 MB heap, grid 72 to 83 MB (22 Nov); textures about 80 MB |

**The trade-off chosen.** One world and one set of building shapes. The browser keeps today's budgets: the new buildings
spend their detail close to the player and must fit them. The native apps get the extra detail. The phone keeps the same
street in a cheaper form. A photo rebuild is finished when it has been looked at in all three.

**Caution.** The owner's M4 Mac already saw stops and slow-down in play (24 Dec), and the fixes are not proven on a real
graphics card. Get his `?debug=perf` text before adding load to any tier.

## 2. Code for a native tier above "high", in order

Recommended: do **not** add a fifth `Quality` value. `Quality` (`src/render/Shadows.ts`) keys many tables. Add a second
switch, "detail set" (`standard` or `full`), that only means anything on top of `high`.

1. Measure first: run a built app on his Mac with `--debug-perf`. Without this, the numbers above stay guesses.
2. New `src/render/DetailSet.ts`: `full` when `nativeShell()` (`src/native/NativeBridge.ts`) says Mac or Windows and the
   tier is `high`; `?detail=full` for tests; a Settings row (`src/ui/GraphicsSettings.ts`, `Menu.ts`) to turn it off.
   Lines for `src/main.ts` go to the lead. A native build flag (`VITE_NATIVE=1` in `.github/workflows/native.yml`) keeps
   the heavy files out of the website; today the apps use the same web build.
3. Distances: overrides for cull, car and instance ranges in `src/render/QualityTier.ts`, read by `Culling.ts`, `CarLod.ts`.
4. Buildings: extra geometry in `src/world/buildings/`, `src/world/landmarks/`, `src/world/roadnet/buildingStream.ts`,
   built in slices so it does not add stops.
5. Pictures: `src/textures/texTier.ts` (`texSize` cannot go above the base size today), `MaterialLibrary`,
   `facadeSheet.ts`. New files need open licences and a line in `docs/CREDITS.md`.
6. People and cars: close-level meshes (`src/entities/models/pedGrid.ts`, `pedMesh.ts`, `carBodies.ts`).
7. Checks: add a `full` boot to `scripts/dev/boot-check.mjs` and the release check, a budget test, `native/scripts/
   verify-package.mjs`, `docs/NATIVE.md`. Linux: opt-in only, its hardware is unknown.

His street photos: keep them out of the repository unless they are his own. Street View pictures are look-only (rule 2).

## 3. A simpler phone game

**Landscape and iPhone Safari.** A web page cannot force the rotation on iPhone. `screen.orientation.lock()` is listed as
unsupported in every iOS Safari version shown, up to 27.3 (https://caniuse.com/mdn-api_screenorientation_lock). A WebKit
bug says locking needs full screen, which iPhone did not offer to pages then (2023 to 2024;
https://bugs.webkit.org/show_bug.cgi?id=257695). The web app manifest's `orientation` is "limited availability"
(https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/orientation); the page did not show
the iOS row, so do not rely on it. Not tried on a real iPhone.

So "landscape only" means: in portrait, a full-screen card "Turn your phone sideways" and the game pauses. It should also
mention the phone's own rotation lock. Today there is only a 7 second hint (`showRotateHint`, `src/ui/TouchControls.ts`).

Today's controls: a floating stick, drag to look, and up to 11 buttons.

- **A. One-thumb driving.** The car holds speed and follows the road; swipe left or right to pick a turn or lane, hold to
  brake. Buttons: BRAKE, CAR, pause. Traffic already steers along lanes (`TrafficAgent.pursuitPoint`); reusing it for the
  player is a guess. Least skill needed, least like the desktop game. Size: large (guess).
- **B. Tap to walk.** Tap a spot, a door or a person; the player walks or runs there, camera follows by itself. Buttons:
  one context button (hit, talk, enter), pause. Needs path finding on sidewalks. Size: medium (guess).
- **C. Short jobs, 60 to 90 seconds.** A job list on the in-game phone: delivery, pickup run, flyer drop, DJ gig. A marker,
  an arrow, a timer, a result card. Works with any controls. Size: small to medium (guess).

**Recommendation: C first, with light assists, not full autopilot.** Keep the left stick. In a car: automatic gas, the
stick steers with a gentle pull to the lane, one BRAKE button. On foot: stick moves, running is automatic at full push.
Camera follows by itself. Buttons left: ACT (changes meaning), CAR (only near a car), BRAKE (only driving), pause (map,
radio, horn, view). Jump, look back, handbrake, gas and run go. Add A or B later only if playing shows it is still hard.

## 4. Questions for the owner

1. Native gets richer buildings and people, the browser stays at today's budgets? **Recommended: yes.**
2. May the Mac and PC downloads grow to about 500 MB (guess) for bigger pictures? **Recommended: yes.**
3. Before any native tier, will you play the Mac build once and send the `?debug=perf` text (`--debug-perf`)? **Recommended: yes.**
4. Phone landscape only, with a "turn your phone" card that pauses? **Recommended: yes.**
5. Phone play: short jobs with light assists (C), one-thumb driving (A) or tap to walk (B)? **Recommended: C first.**
