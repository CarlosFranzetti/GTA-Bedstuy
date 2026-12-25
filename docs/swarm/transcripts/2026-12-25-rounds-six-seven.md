# 25 December 2026: rounds six and seven, in plain English

Round six went live at 01:41 UTC and round seven at 04:24 UTC, both after clean release checks. Round six cut the long stop after a car crash into small slices. Round seven split a building shadow merge into steps and cut the memory kept for car looks. The long memory pauses are not shorter yet.

Nobody on the team can hear sound or play with their hands. Every number is from this box, not the owner's Mac. Nothing is proven there.

## Round six: the dents after a crash (Irene)

Irene's brief was the car dent. A hit made the game rebuild all the damage in one step, one of the longest stops in a drive. She cut that work into small pieces.

The rebuild now waits in a queue and runs a slice at a time. All the new parts are swapped in together, so no frame shows half a car. A repair or a removed car drops the waiting work. The new shapes matched the old ones: 110 of 110 fingerprints.

The first slices were 2 ms. On this box the dent then landed 15 and 25 steps after a hit. The lead ran a crash picture in the built game, saw both cars dented with no torn panel and no page error, and raised the slice to 3 ms.

Irene also looked at garbage. The game's per-frame map of entities was cleared and refilled every frame. The lead changed the main loop so the map is kept.

Measured:
- Dent work in one frame went from 5 to 12 medians down to about 1 median or less, drawing stubbed.
- 110 of 110 shape fingerprints equal to the old build.
- Test folders green: entities 1,310, physics 118, sim 272.

Changed:
- `src/entities/models/carDamage.ts` and `src/entities/Vehicle.ts`: the rebuild in slices.
- `src/main.ts`: the entity map is kept between frames.

Not checked:
- Whether the short delay before a dent shows is noticeable in play. The lead saw it only in still pictures.
- No real graphics card. The probe stubs the drawing.

## Round seven: shadows and memory (Marta and Nadia)

Marta took a stop in the building shadows. In one drive a block's shadow merge ran as one step of 319 ms, about 21 medians. She could not make it happen again in the browser. In node, the merge run in code the engine had not yet compiled took 120 to 147 ms in one step. The fix runs it in 34 steps of about 1 to 3 ms, and the merged shadow is the same, bit for bit.

The long pauses are full memory clearing passes, about 57 ms each here, every 7 to 8 seconds. Big buffers are not the cause, and the lead recorded reusing them as ruled out.

Nadia asked what the game keeps in its script memory, about 250 MB. The biggest holders are 992 parked cars built whole at boot, about 60 MB of objects. Material settings take 42 MB, car paints 21 MB, shadow proxies 21 MB, and the road and walking graphs 38 MB.

She also found a leak. Every car look kept its details geometry for ever, about 290 kB each. The fix frees each one with the last car that uses it. Her estimate is about 20 MB a minute of driving kept. That is an estimate, scaled up from one 37-second drive. The lead applied her lamp change for merged cars and accepted the work at 04:20.

Measured (Marta):
- Cold shadow merge: 120 to 147 ms in one step, now 34 steps of about 1 to 3 ms (node, a made-up block of the largest size).
- Full memory clearing passes: 31 in 2,224 frames, median 57 ms each.

Changed (Marta):
- `src/render/ShadowOnly.ts` and `src/world/roadnet/buildingStream.ts`, with four new tests.

Not checked (Marta):
- Shadows in motion. The lead compared four still views of the old and new builds before release: no visible difference.

Measured (Nadia):
- Script memory after boot: about 240 MB, plus 955 MB of typed arrays.
- Garbage per frame: 4,090 to 3,591 kB.
- Script memory with the lamp change: 240.8 to 222.5 MB.

Changed (Nadia):
- Car model, skin and vehicle files, small garbage fixes, and new tests. The lead applied the `src/main.ts` lamp lines.

Not checked (Nadia):
- No long session was driven, so the leak is not measured over time.
- The graphics memory freed by the fix is read from the engine's code, not measured.
- The big holders are not shrunk yet. The parked cars are next.

## What is live and what is not

Live: round six, `3add1849`, since 01:41 UTC. Round seven, `7592980e`, since 04:24 UTC. Both passed the release check with four boots each. Round seven's single file is 11,141,543 bytes.

Not done: the long memory pauses, about 55 to 60 ms each here. Round eight opened at 04:25 UTC with the parked cars seat.

Not proven: anything on the owner's Mac. Not checked: a real graphics card, a real phone, anything heard, hands on keys.

## Waiting on the owner

- His `?debug=perf` text from his own machine, after about a minute of play, using Copy.
- A yes or no to a default cap of 60 frames a second.
- Votes: none new at 04:26 UTC.
