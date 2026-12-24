# SOUNDS (1 Dec, finished 15 Dec by a fresh seat)

Owner, 1 Dec: "work on the engine and ambience sounds, they're too loud"; "better horn sounds". Nobody has HEARD any of this: all numbers are offline renders.

## What the first seat left (judged sound, kept)
- `src/audio/Mixer.ts`: `ENGINE_BUS_DEFAULT` 0.55 -> 0.33 (-4.4 dB); new `AMBIENCE_BUS_DEFAULT` 0.45 (-6.9 dB) and `ambienceBusGain()`. Reference levels only: slider taper unchanged, saved positions and "Engine sound: Off" (0) still work. Wired in `AudioSystem.ts` (bus creation and the live slider).
- `engineModel.ts`: `ENGINE_LOAD_SPAN` 0.7 -> 0.79 (idle floor 3 dB lower).
- `VehicleAudio.ts`: `ROAD_TRIM` (roll and wind 0.6, wet hiss and rain 0.22) so tyre and wind stay under the engine; per-car horn seed (`hashSeed`) and distance passed to the horn.
- `hornModel.ts`: new kind `truck` (deeper pair: bus, school bus, step van, ice cream, food truck, garbage, sweeper), air horns retuned, taxi double tap, hatch thin single note.
- `nodes.ts`: horn voices rebuilt (two reeds, bell resonance, fast attack, pitch sag, detune by seed, distance low-pass). Tests `tests/unit/audio/sounds-levels.test.ts` (+ engine-level, sfx-models, mixer, vehicle-sound updated).
- Samples: `docs/swarm/voice-samples/2026-12-01-horns/` (old_*, new_* MP3, index.html, about 0.5 MB).
- Door sound hook (`carDoor` event) in AudioSystem belongs to the DOORS lane.

## Done this pass
- Fixed the tsc error in `sounds-levels.test.ts` line 57 (cast through unknown).
- Measured before (commit 86d7a1d) and after.

## Measurements (offline, K-weighted LUFS)
Environment beds at the master (`scripts/sounds-render.mjs beds`, 30 s each):
| bed | before | after |
| city hum day / night | -46.0 / -41.7 | -53.0 / -48.6 |
| walkers' wash 14h / 8h | -48.1 / -44.6 | -55.1 / -51.5 |
| car wash 14h | -56.5 | -63.4 |
| light rain / heavy rain+wind | -52.0 / -42.1 | -59.0 / -49.0 |
| road 8 m/s dry / wet | -57.7 / -35.5 | -62.2 / -48.5 |
| road 14 m/s dry / wet | -50.0 / -33.0 | -54.4 / -45.6 |
| road 25 m/s dry / wet | -40.6 / -29.7 | -45.0 / -41.1 |
Player's vehicle graph before the engine bus (`scripts/sfx2-render.mjs drive sedan`, 2-minute scripted drive):
| phase | before | after (graph) | after incl. bus 0.33 vs 0.55 (-4.4 dB) |
| idle | -40.4 | -43.2 | -47.6 (-7.2 dB) |
| cruise | -29.0 | -30.1 | -34.5 (-5.5 dB) |
| full throttle | -24.3 | -24.4 | -28.8 (-4.5 dB) |
Pickup is the same within 1 dB. Radio at its default sits near -16 to -17 LUFS (see the horn page), so it now leads the engine by about 17 dB at cruise. AI engines go through the same bus and the same `engineModel`, so the same offsets hold (not rendered separately). Wet road beds were the loudest after the engine at speed; they are now 12 to 16 dB under their old level, below the engine at cruise.

## Alternative (3 dB less of a cut, not applied)
`ENGINE_BUS_DEFAULT = 0.47`, `AMBIENCE_BUS_DEFAULT = 0.64`: cruise -2.5 dB, idle -4.2 dB, full throttle -1.5 dB, every bed 3 dB louder than the "after" column. Tests that pin 0.33 and 0.45 would take the new numbers.

## Not done / not verified
- Not heard by anyone. Horns are compared by loudness only; the owner must listen to the horn page.
- Engine cruise cut is 5.5 dB, not a full 6; one constant (`ENGINE_BUS_DEFAULT` 0.31) would make it 6.1 (also needs 3 engine-level test numbers).
- AI engines and voices not rendered in one mix; only offsets reasoned.
- Single-file build of the whole tree: 11,996,783 bytes (limit 12,000,000, 3,217 left). This is the tree with every lane's work, not this lane alone; the audio change itself is a few kB of source. Build before this seat's tsc fix not measured.
