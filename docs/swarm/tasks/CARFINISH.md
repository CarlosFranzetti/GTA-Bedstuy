# CARFINISH (30 Nov 2026, lane CARFINISH, seat Maren)

Owner, 30 Nov: "I want this pushed asap so finish up the most important things and deploy." Job: finish CARSIZE2's red test, run every folder at
the final sizes, switch the three recorded hosts and the radio polish off so voices do not change yet, check the running game, make the three sheets.

STATUS LINE (kept current at the bottom of this file): see "Results".

## 1. The red test (realtraffic-5min seed 4242, "nobody is knocked down by traffic")

Detail: `ped63[walking on-crosswalk prev=cw:n934:e1527:b tgt=cw:n934:e1527:a]@224 at -14,-246 Hart St nearest veh1098 3.1m sp7.4 traffic`.
Traced (scratch test, deleted): veh1098, a town car, makes a right turn onto Hart St and pulls out of it at 3.5 m/s, then accelerates to 8 m/s
toward the exit crosswalk at x = -14.3. A walker (ped63) was already on that crosswalk, 3 m to the side of the car's turn line and walking
toward the lane at 1.4 m/s. The pedestrian cone (`coneGap`, `PED_LATERAL` 2.4 m) only counts people within 2.4 m of the line, and the look-ahead
for runners only predicts people faster than 2 m/s, so the walker was first seen 2 m before the crosswalk (gap 2.2 m at 7.7 m/s) and hit.
Not a kerb, parked-car or street-fit fault: the narrower cars of CARSIZE2 changed the timing of an old near miss (the car leaves the turn a
little sooner and faster).

Fix (`src/entities/TrafficAgent.ts`, `coneGap`): on the real map only (`lanes.signalLookAheadM !== undefined`; the grid is untouched), a walker moving at
0.6 m/s or more and within `WALK_PED_LATERAL` (5 m) of the line is predicted forward to the car's arrival exactly like a runner already was; if
it will be inside the 2.4 m cone by then, it counts. People walking along or away from the lane are not affected. Pedestrian side untouched.

## 2. Voices: "nothing about voices changes yet"

- `BAKED_HOSTS_ON = false` in `src/audio/voice/bakedHosts.ts`. Off: `isBakedHost` is false and `packVoiceFor` passes the Kokoro voice through, so
  no talk manifest and no talk bank is ever fetched, the three hosts' sentences are split and keyed like everyone else's, `tuneFor` gives them their
  old pitch offset, and a segment with a line the pack lacks is spoken whole by one browser voice (the pre-VOICEBAKE rule). The bake plan
  (`hostPlan.ts`) uses `packVoiceForBake` so baking still works.
- Radio polish: OFF by default (`RADIO_POLISH_DEFAULT = false` in `fx.ts`; `?voicefx=on` turns it on for listening, `?voicefx=off` still works).
  Measure (scripts/voice/voicefx-render.mjs, 6 clips, ffmpeg ebur128): dry -17.7..-16.6 LUFS, OLD chain -14.0..-12.9, polish (trim 1) -16.4..-15.4,
  so the polish is 2.2 to 2.5 dB quieter than the old chain. A trim of 1.32 would match the old level, but the loudest polished clip
  (abernathy-01) peaks at -1.7 dBFS and would reach +0.7 dBFS, over full scale. Rule given: leave it off. `RADIO_TRIM` stays 1.
  (The old chain itself peaks at 0.0 dBFS on 4 of the 6 clips.)
- Tests: `voice-bakedhosts.test.ts` six tests need the recorded hosts and are `it.skipIf(!BAKED_HOSTS_ON)`; two tests added that run while it is off.
  The polish test now says default off, `?voicefx=on` on.
- The recorded files (about 2.1 MB in `public/voice`) still ship in the build but nothing fetches them.

## Results

PAUSED, PARTIAL (owner paused the swarm, 30 Nov). Nothing deployed, nothing committed by this lane.

DONE: step 1 (red test fixed, see section 1; the sim folder re-run whole: 23 files passed, 5 skipped; 272 tests passed, 7 skipped, 2 todo, none red),
step 3 (voice switch and polish off, section 2; voice-bakedhosts + voice-prosody: 33 passed, 6 skipped). `npx tsc --noEmit`: clean under src/; one error in
tests/unit/ui/radioui.test.ts(364) (`require`, RADIOCLEAN's file, not mine).

FOLDERS at the final sizes (one at a time): sim 272 passed / 7 skipped / 2 todo, green. physics 118 passed / 1 skipped, green.
entities 1,206 passed / 3 skipped / 4 FAILED, all four = camfix `vault-walk-into-hood` (@30, @60, @144, hitch). Cause not found:
lens jump 0.62 m at t=2.13 (limit 0.5) and view turning 553 deg/s at t=2.25 (limit 240), i.e. after the landing, not at the hood.
I changed the scenario's start x 4.87 -> 4.74 (sedan half length 2.55) in `camfix-scenarios.ts`; the failure numbers did not change, so the start
distance is NOT the cause (that edit is harmless but may be reverted). NOT RUN or not read: game, world, core, render, ui, audio (other than the two
voice files), radio, textures, transit, mods, assets (a background script `scratchpad/carfinish/runall.sh` may have finished some: read
`scratchpad/carfinish/folders.txt`). NOT RUN: boot checks, carentry-shoot, camera-shoot, bytes, the three sheets, the stuck soak.

ONE NEXT STEP: print the camera frames around t = 2.0 to 2.3 of `vault-walk-into-hood` (CamRig in `camfix-harness.ts`) to see why the view swings
after landing at the final sizes (the vault set-down point against the shorter hood, `src/entities/vault.ts`), fix the cause, then run the folders
that were not run and the boot checks.

DEBUG LEFT IN SRC: none (the temporary console.log in TrafficAgent.ts was removed; the scratch trace test was deleted).
