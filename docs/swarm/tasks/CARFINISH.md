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

(filled in below as work lands)
