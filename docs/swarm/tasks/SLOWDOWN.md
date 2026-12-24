# SLOWDOWN (seat Ines), 24 Dec 2026: "framerate goes to crap, starts to get very very slow"

Status (start, about 16:00 UTC): reading code; nothing changed yet. Takes over from SPEED2 (GpuWarm and its edits are in the tree, never run in the game).

## Plan
1. Find what grows with play time or distance (long scripted route, there and back; samples of counts and per-subsystem cost).
2. Fix the cause, each with a test that fails before.
3. A governor that protects the frame time; pixel-ratio cap; hard caps on lists.
4. `?debug=perf` text the owner can copy and send back.

## Findings (16:05 UTC; code reading and a Node walk, nothing from a browser yet)
1. STOREFRONT SHEETS NEVER FREED (`src/world/buildings/mixeduse.ts`, class Atlas: append only). Node walk of the real world, tier high, a 1.2 km square
   (4.8 km), `tests/unit/world/slowdown-soak.probe.test.ts`: sheets of 2048 x 1024 go 5 -> 19 (awnings 2 -> 13, lit signs 2 -> 4, boards 1 -> 2),
   painted tiles 281 -> 1,902, and stay at 19 back at the start and through a second lap. Each sheet is an 8 MB canvas kept in memory plus the
   GPU copy with mipmaps (about 11 MB): roughly +270 MB after 4.8 km, more with every new street. Every new tile also re-sends a whole sheet.
   Grows with DISTANCE, never returns: the best match for "starts to get very very slow". Not yet seen in a browser.
2. CULLER HOLDS DEAD CARS AND PEOPLE (`src/render/Culling.ts` DistanceCuller.hiddenDyn): an object hidden for distance when it is despawned is never
   taken out of the set. Cars despawn at 190 m; the low tier culls at 190 m, so most despawned cars are kept for ever (heap growth with TIME on low,
   and on any tier once the view distance is lowered). Count not measured yet.
3. NO GOVERNOR ON HIGH. `PerfMonitor` only steps medium -> low once (and low -> phone on touch). An Apple Silicon Mac starts on high at pixel ratio
   1.5 to 1.75 with AO, DoF, bloom: nothing reacts if the frame time grows (a fanless laptop heating up is a POSSIBILITY, not measured).
4. Not growing in the Node walk (same numbers at the same place on lap 1 and lap 2): scene objects, meshes, geometries, streamed chunks, colliders,
   landmark sites, shadow-only casters. Lots and chunk records grow to the map's size once (13,956 -> 20,340 lots) and stop.

## Changed files
(none yet)

## Not verified
Everything on a real graphics card.
