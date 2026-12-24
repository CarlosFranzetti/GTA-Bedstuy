# Play feel 2: cutscenes, feel ranking, frame stalls (RESEARCH3, 24 Dec 2026)

Follows playfeel-dec24.md and does not repeat it. Marks: [read] page opened; [search] search summary only; [code] read in our tree;
[guess] my proposal. Style references only. Nothing here was felt by a hand or seen in the running game.

## A. Short in-engine cutscenes (for CUTSCENE)

What the sources give (there is very little on shot-by-shot staging):
- That era's GTA scenes run in real time in the world. Short mid-mission ones use "fixed camera angles without panning or fade-ins";
  opening and closing mission scenes use varied angles. Scenes can generally be skipped. [read] https://gta.wiki/w/Cutscenes
- The script tools of the time: a widescreen switch (black bars top and bottom, HUD and radar off), a screen fade with a set length in ms,
  and player control off (inputs stop moving the player and the follow camera). [read] https://gtamods.com/wiki/02A3 , https://gtamods.com/wiki/016A , https://gtamods.com/wiki/01B4
- Films (not games): average shot about 10 s in the 1930s and 40s, below 4 s after 2000. [read] https://pmc.ncbi.nlm.nih.gov/articles/PMC3485803
- Between two shots of the same subject move the lens at least 30 degrees, else it looks like a jump; stay on one side of the line. [read] https://en.wikipedia.org/wiki/30-degree_rule
- A "Hold to skip" prompt and a choice of auto or manual advance for dialogue are given as good practice; lines on a timer should be
  adjustable or wait for input. [read] https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/116
- Long scenes and repeated scenes are the common faults. [read] https://www.gamedeveloper.com/design/the-rules-of-the-game-cutting-cut-scenes

Recipe (all [guess], from film convention; no source gives these numbers for any game):

| Item | Value |
|---|---|
| Whole scene | mission intro 8 to 20 s; the opening 25 to 35 s (the seat's plan) |
| Shots | 1 establishing 3 to 4 s; then 2.5 to 5 s each; never under 1.5 s; a spoken shot lasts the line plus 0.3 s |
| Establishing | lens 2.5 to 4 m up, 8 to 15 m out, fov 50 to 60; a slow push of 0.2 to 0.5 m/s or still |
| Two shot | both people, lens 1.5 m (chest), 3 to 4 m out, fov 45 |
| Over the shoulder | lens 1.6 m, 0.6 to 0.9 m behind and 0.3 to 0.4 m beside the listener's head, fov 35 to 40, aim at the speaker's eyes |
| Single close | eye height, 1.2 to 1.8 m out, fov 30 to 35 |
| Power | low lens (0.9 to 1.2 m) for the person in charge; high for the one in trouble; use once a scene |
| Cuts | hard cuts, no blends between shots; change angle 30 degrees or size clearly; keep one side of the line |
| Bars | our camera already has them: 0.12 of the height top and bottom (`setLetterbox`, src/core/Camera.ts) [code] |

Entry: fade out 0.25 s, place people and lens, fade in 0.35 s; bars on; HUD off; input gate closed; traffic and people near the set stopped or cleared so
nothing walks through the lens; nobody can be hurt.
Exit (hand back): put the player where control resumes, facing the objective; hard cut (not a swoop) to the gameplay camera already settled behind the
player (Classic: 5.4 m back, 3.4 m up); bars slide off over 0.3 s; control returns at the cut; ignore the action button until it is released,
so the skip press does not punch.
Skip: hold about 0.6 to 1.0 s, with a visible prompt after any press; skipping runs the same end state as watching. Never restart a scene on a retry
without a skip. Test: watch and skip leave identical game state.

## B. Feel: what the era does, what we do, ten changes

### What the sources give (beyond playfeel-dec24.md)
- Hit stop: practitioner ranges, not measured research: about 2 to 3 frames light, 4 to 6 medium, 6 to 10 heavy, freezing attacker and target
  together. [search] https://uhiyama-lab.com/en/notes/ue/game-feel-hit-feedback/ , https://gamejuice.pages.dev/articles/hit-stop-frame-trick (weak sources)
- Console aim help of the time was built from friction, magnetism, centring, dead zones and camera acceleration. [read: topic list only, no numbers]
  https://gdcvault.com/play/1017942/Techniques-for-Building-Aim-Assist
- Mouse: a page may ask pointer lock for raw movement (`unadjustedMovement: true`), which turns OS mouse acceleration off. [read] https://developer.mozilla.org/en-US/docs/Web/API/Element/requestPointerLock
- A wider field of view raises the sense of speed. [search] https://rd.springer.com/chapter/10.1007/978-3-319-55834-9_14
- Not found: any trustworthy aim-mode distance, FOV, recoil or handling number for any game of 2001 to 2013. All proposed values below are [guess].

### Ranked (value of the change to a player first; "present" is [code], checked 24 Dec while other seats were editing)

| # | Change | File | Present | Proposed | Risk |
|---|---|---|---|---|---|
| 1 | An aim view on foot in Classic (the default) | src/core/Camera.ts, rig select near `aimShoulder` | aiming does nothing to the Classic camera: `aimShoulder(..., first || vehicleMode || cl)` returns 0; rig stays 5.4 m back, 3.4 up, fov 60 | while aimBias is 1: 2.8 m back, 1.9 up, 0.45 m shoulder, fov 50; blend in 0.2 s, out 0.3 s | medium: camera tests, reticle must still match the shot line; the owner chose Classic, so ask him with pictures |
| 2 | A separate aim button | src/core/Bindings.ts (`aim`, RMB / LT, marked reserved), src/game/combat/Combat.ts | holding the action button aims, and the press also fires | hold aim: aim view, body faces the view, walk speed; action fires. Action alone keeps working as now | medium: a controls change, his choice |
| 3 | Gun kick in the view | Combat.ts `fire()` | a shot nudges nothing (only blows call `nudge`); pad rumbles | `nudge(0.06)` pistol, `0.10` six-shooter, `0.16` shotgun (about 1 to 4 cm of shake) | low; check the shake does not move the aim yaw |
| 4 | Finish hit stop | src/main.ts (lead), Combat.ts | 0.07 s, fists' heavy blows only, and only the fists' own timer holds: `combat.timeScale` (0.12) is read by nothing outside tests | scale the struck person's and attacker's animation dt by `timeScale`; add the freeze to melee: bat 0.07, pipe 0.09, fish 0.05 | low for melee; medium in main.ts (do not scale physics: sims) |
| 5 | Being hit is felt | Combat.ts `playerHit` | push 2.0 or 4.2 m/s, sound, grunt, health bar; no view nudge, no rumble | nudge 0.15 (stagger) / 0.3 (knock) and a rumble of 120 / 200 ms | low |
| 6 | Hit confirm on the reticle | src/ui/Hud.ts, `pedHit` with by 'shot' | the reticle does not change | a 0.12 s tick on a hit, longer and red on a knockout | low |
| 7 | Raw mouse option | src/core/Input.ts `requestPointerLock` | called with no options, so OS acceleration applies | ask `{ unadjustedMovement: true }`, fall back to the plain call if refused; a Settings row | low to medium: the same sensitivity will feel different |
| 8 | Crash rumble | src/main.ts (lead) | rumble on gunshot and punch only; a crash shakes the view but not the pad | on `impact` of the player's car: rumble, strength scaled by `e.strength` (read its range first), 150 to 300 ms | low |
| 9 | Speed in the picture | Camera.ts CAM_CLASSIC | car fov 64 to 70; no change on a sprint | car fovTop 74; sprint +4 degrees eased over the sprint blend | low to medium: motion comfort; keep the FOV setting on top |
| 10 | Landing has weight | src/main.ts 500 (lead) | `player.onLand` plays a sound only | also `cam.addShake(0.15 * st)` | low |

Still open from playfeel-dec24.md and not repeated above: the input buffer (row 4; no buffer found in Player.ts for jump or car entry), soft aim assist
(row 7; today there is only a 3.5 degree snap, shot.ts), stick steering with speed (row 5).

Already right, do not redo: fixed step with interpolation; mouse delta consumed in updateCamera so 120 Hz screens do not apply it twice; punch presses
queue; crash shake; pad rumble on shots.

Steering stays as he picked it. If he ever says cars feel heavy, offer the choice: keys 4.5/s now, or 5.6/s ("quick"); stick 9.5/s now, or 11/s.

## C. Frame stalls: three.js, browser and Electron on Apple Silicon

| Claim | Source | Us [code] |
|---|---|---|
| `compileAsync` uses KHR_parallel_shader_compile so shaders can be built without blocking; `initTexture` preloads a texture so the first draw does not pay decode and upload | [read] https://threejs.org/docs/pages/WebGLRenderer.html , https://developer.mozilla.org/en-US/docs/Web/API/KHR_parallel_shader_compile | both used (main.ts, GpuWarm.ts) |
| Compile and link all programs before checking any; do not check compile status unless linking fails | [read] https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices | three.js builds them; `renderer.debug.checkShaderErrors` is not set in src (three's default is on): try false in release builds (gain not measured) |
| `getError`, `getParameter` and synchronous read-back stall the main thread | [read] same MDN page | only the blink probe reads back, by my grep |
| No API reports free video memory: budget it, and handle context loss | [read] same | budgets and ContextGuard exist |
| Upload with `texStorage` then `texSubImage` | [read] same | three.js's job; nothing to do |
| `powerPreference` is only a hint | [read] https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/getContext | 'high-performance' (GpuProfile.ts) |
| A user reported heavy stutter in a WebGL shooter on an M4 with Chrome's default Metal backend, smoother on OpenGL. One report, no cause given | [read] https://groups.google.com/g/angleproject/c/fzOgBCPtpnU | the app already takes `--angle=gl`: ASK HIM to try it once on the M4 and compare with `?debug=perf` |
| `ANGLE_METAL_PRINT_MSL_ENABLE=1` prints shaders as Metal compiles them: a way to see whether a stall in play is a late compile | [read] https://chromium.googlesource.com/angle/angle/+/refs/heads/main/doc/MetalBackendShaders.md | not tried |
| Chrome's Energy Saver lowers the refresh rate, and requestAnimationFrame follows it | [read] https://developer.chrome.com/blog/memory-and-energy-saver-mode | governor treats a steady 31 to 35.5 ms as an outside 30 cap |
| macOS Low Power Mode can hold a full-screen app at 30 fps. Forum report only; page did not open (HTTP 429): UNCERTAIN | [search] https://developer.apple.com/forums/thread/795447 | same governor rule; say it in the ?debug=perf text |
| Electron: `backgroundThrottling: false` and `--disable-renderer-backgrounding` stop background slow-down; `powerSaveBlocker` 'prevent-display-sleep' keeps the screen awake | [read] https://www.electronjs.org/docs/latest/api/structures/web-preferences , https://www.electronjs.org/docs/latest/api/command-line-switches , https://www.electronjs.org/docs/latest/api/power-save-blocker | all set (native/src/main.ts) |

Ideas, [guess], not sourced: on a 120 Hz MacBook try `Frame limit 60` (Settings has it, default None) to halve GPU work and heat; while he plays, count
`renderer.info.programs.length` after boot: any rise is a shader compiled in play, a likely stall. Not found: anything sourced on ProMotion or on
pipeline-state stalls in ANGLE Metal.
