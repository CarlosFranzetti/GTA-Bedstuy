# Play feel: cars, feet, camera, aim (RESEARCH2, 24 Dec 2026)

For PLAYFEEL. Read gta3-4-conventions.md and gta4-5-study.md section 4 first; this does not repeat them.
Marks: [read] opened; [search] summary only; [code] read in our tree; [guess] my proposal.

## 1. Published numbers
- Response time (button to screen), Mick West's camera measurements: menus 50 ms; good 30 fps games about 100 to 133 ms; GTA IV 166 ms (200 ms on a flat TV). His advice: 60 fps games no worse than about 67 ms, 30 fps no worse than about 133 ms; 200 ms is too slow to fire a gun. [read] https://www.gamedeveloper.com/design/measuring-responsiveness-in-video-games
- On-foot stiffness is a standing complaint about both IV and V: animation weight, not input lag. [search] https://frvr.com/blog/features/gta-6-finally-fixes-rockstars-fatal-flaw-as-the-game-boasts-the-series-most-responsive-controls-yet/ , https://www.popsci.com/playing-around/article/2008-05/gta-iv-perfect-isnt-perfect
- Car model basics: slip angle times stiffness up to a tyre limit of mu x load (street mu about 1.0, racing 1.5); weight moves with h/L; at low speed use plain geometry, R = L / sin(delta). [read] https://rsms.me/etc/car-physics/
- Rocket League steps physics at a fixed 120 Hz. [search] https://gamedeveloper.com/design/video-the-rocket-science-behind-i-rocket-league-s-i-physics
- Input buffer: about 0.12 s for jump is a common starting value; too long fires unwanted actions. [search] https://www.wayline.io/blog/input-buffering-responsive-game-feel
- Camera (Haigh-Hutchinson excerpt): treat the lens as a sphere a bit bigger than the near plane; several rays; damped springs, not hard clamps; in doorways pull the camera along the door's axis; a simpler camera-only collision mesh. No numbers given. [read] https://gamedeveloper.com/design/real-time-cameras---navigation-and-occlusion
- Never turn the view against the player's input (John Nesky, GDC 2014). [search] https://www.vice.com/en/article/lights-camera-distraction-the-problem-with-virtual-camera-systems
- I found no trustworthy published walk/run speeds, steering rates or aim-assist values for any GTA.

## 2. Our numbers [code]

| Area | Value |
|---|---|
| Physics substep | 1/120 s |
| Key steering | 4.5 /s, so full lock in 0.22 s at rest; times 1/(1+v/30): 0.35 s at 60 km/h. The comment at `STEER_RATE_SPEED` says 3.6/s and 0.28 s: stale |
| Stick steering | follow 9.5 /s: about 95 % in 0.3 s, at any speed |
| Lock angle | maxSteer / (1+(v/steerRef)^2), then capped by grip and a yaw cap 0.5 to 1.0 rad/s x class (sedan 0.6 rad, steerRef 15 unless the class says otherwise) |
| Brake | on 7.5 /s, off 14 /s; sedan 30 m/s top, accel 8 |
| Foot | walk 3 m/s, run 6.5; accel 9 to 4.6 m/s2, stop 12 to 17; sprint blend 0.8 s up, 0.3 s down |
| Body turn | rate 2.4 + 8.5 e^(-v/2.6) rad/s: about 625 deg/s standing, 180 flat out; smooth 16 /s |
| Pad | dead zone 0.15, look curve 1.5, 900 px/s look |
| Classic camera | foot 5.4 m back, 3.4 m up, fov 60, follow after 2 s; car 6.2 / 2.7, yaw spring 5 /s; see CAMERA.md |

## 3. Changes, ranked (all [guess]; nothing here was felt by a hand)

| # | Change | Test that proves it |
|---|---|---|
| 1 | Measure latency: log sim steps and frames from key down to first change in steer, velocity and facing; keep it at 1 step | unit test: press at step n, state differs at n+1; in-browser trace at 30 and 60 fps under 100 ms of game-side delay |
| 2 | Room camera (section 4): without it interiors are unplayable | harness below |
| 3 | Start moving on the press: at least 30 % of walk speed within 0.1 s from standstill, however the body is turning; turning finishes while moving | speed at t=0.1 s; 180 degree reversal reaches 2 m/s within 0.5 s; foot-slide test stays green |
| 4 | Buffer jump, enter car and punch for 0.12 to 0.15 s | press 0.1 s before the action becomes legal: it fires once; 0.3 s before: it does not |
| 5 | Stick steering falls with speed like keys do, and return to centre faster than turn-in | full-stick lane change at 60 km/h: no overshoot past one lane; release recentres within 0.2 s; traffic sims and stuck soak green |
| 6 | Slide help: counter-steer a little toward the velocity when rear slip passes the peak and the handbrake is off | scripted flick at 60 km/h recovers without a spin; handbrake turn still completes 90 degrees |
| 7 | Soft aim assist on pad and touch only: look speed x 0.5 near a target, gentle pull on aim press, never on minors; off switch | stick at constant tilt: angular speed drops inside the cone; mouse unchanged; minors never selected |
| 8 | Pad look: add a short ramp (0.2 s) to full turn speed at full tilt, curve 1.5 to 2 as an option | yaw over time matches the ramp; small tilts unchanged |
| 9 | Fix the stale steering comment | none needed |

Do not change feel values without the owner trying them: he picked the in-between steering himself (27 Nov).

## 4. Camera in small rooms (proposal)

Classic sits 3.4 m up, above most ceilings, so rooms need their own rig, chosen by a room volume, not by ray hits.

- Data per room: box (floor, ceiling, walls), door axis, optional fixed corner anchor.
- Default "room chase": 2.4 m back, lens at 1.9 m but at most ceiling minus 0.25 m, look at 1.35 m, 0.35 m over the right shoulder, vertical fov 68. Player still orbits.
- Lens is a 0.25 m sphere kept inside the room box (clamp the wanted point to the box inset by the radius, then ray-check furniture). Ignore small props.
- If the clamped distance falls under 1.2 m: hide the near wall and ceiling faces (cut-away) instead of zooming into the head; fade the body under 0.8 m.
- Rooms under about 3 x 3 m (stair landing, counter): fixed high-corner anchor that only pans; keep movement directions held from the old view until the stick is released, so controls do not flip.
- Doorway: a 0.35 s blend along the door axis, no cut through the wall. Rooftop uses the normal outdoor rig.
- V toggles first person indoors.

Test (extend `tests/unit/entities/camfix-harness.ts`): rooms 3x3x2.7, 4x6x3 and a 1.2 m corridor, at 30, 60, 144 fps: lens always inside the box, never within 0.2 m of a face; head visible on every frame or first person active; no frame moves the lens more than 0.15 m + 30 m/s x dt; no shiver over 3 cm standing against a wall; yaw never turns against the input.
