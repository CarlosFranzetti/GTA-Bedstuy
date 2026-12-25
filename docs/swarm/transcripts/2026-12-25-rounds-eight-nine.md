# 25 December 2026: rounds eight and nine, in plain English

Round eight kept the parked cars far from the player as data only. It went live at 06:15 UTC after a clean release check. Round nine cut the longest slices of the people forge and of a new moving car into smaller pieces. It went live at 07:52 UTC, also after a clean check.

Both rounds did something real, and both fell short of the goal. Round eight did not lower the count of frames over 33 ms. Round nine lowered that count on this box, but not the count of frames over 50 ms. Nothing is proven on the owner's Mac.

Nobody on the team can hear sound or play with their hands. Every number is from this box, not the owner's Mac.

## Round eight: parked cars hold data only (Iris)

Iris's brief was the 992 parked cars. On the real map every one of them was built whole at boot. That kept about 60 MB of script objects and about 298 MB of typed arrays alive. A parked car far from the player only needs its data. Its model can wait until the player comes near.

She opened the seat at 04:25 UTC. At 04:53 UTC she reported the change in the tree, on by default, with `?parkedbuild=0` to turn it off. A far car is drawn with its cheap far model. Its full model is built in small slices once it is inside a ring around the player, and dropped again when the player is 80 m further off. Physics, police and the rest read a car's data, not its model, so they were not changed.

Her first try made the memory smaller, but the first car of each skin was painted during play, and spawns were slow. The second try painted the skins at boot. The final try builds each parked car once at boot and then gives the model back, so the caches are warm. Boot is not faster. The gain is in memory.

She handed back at budget at 05:34 UTC. Her own picture pair showed a junction with no parked car in view, so those pictures proved little. The lead then took pictures of approach, close, settled, night and leaving. Old and new agreed in five of six. The sixth differed in 168 pixels.

Measured:
- Real map, medium, drawing stubbed, after boot: script heap 220.6 to 163.7 MB; typed arrays 954 to 684 MB.
- A 741 m drive at 20 m/s, two pairs run by the lead (off, on, off, on): script heap after the drive 236.0, 180.7, 236.5, 179.9 MB.
- The same pairs: frames over 33 ms were 94, 108, 116 and 139. Frames over 50 ms were 36, 40, 50 and 51. So frames over 33 ms were not fewer, and the median frame was a little slower with the change.
- A fast drive at 45 m/s: the worst frame went from 911 to 138 ms. No car was built at once.

Changed:
- `src/entities/Vehicle.ts`, `src/entities/parkedBuild.ts` (new), `src/render/CarLod.ts` and `src/game/TrafficSystem.ts`.
- `src/entities/models/pedForge.ts`: the first child or officer of a session no longer builds at once.
- `src/main.ts`: the first officer is queued ahead.

Not checked:
- Whether the smaller memory helps in long play. Only two drives were run.
- Cars near the camera in the pictures. The lead's pictures show one parked car close up only.
- Anything on the owner's Mac.

## Round nine: long slices in the forge and the moving cars (Nora)

Nora's brief was the long frames left after round eight. Her sample was the 24 worst frames of a 741 m drive, which took 69 to 142 ms each. The biggest pieces were the eye patch of a face, the hair, the dressing of a body with clothes, and the far model of a car type.

She opened at 06:16 UTC. At 07:08 UTC she handed back four changes, all in the tree:
- The eye patch is built in pieces. In a test on the box, one look went from 35 to 60 ms to 8 to 18 ms.
- Dressing and cloth extras pause between steps. The bytes are the same: 36 looks were hashed against round eight.
- A new moving car that spawns out of sight starts as a shell for three steps (`?movingshell=0` turns it off).
- The torso measurements of a new look are made by the forge up front, not in the person's first animated frame.

Her own browser pairs did not show fewer frames over 33 ms. The lead then ran a quiet-box check from 07:20 to 07:45 UTC on the final code. That check did show a fall, and it is the one that counts here. Two runs a side is still a small sample on a software box.

Measured (lead's quiet-box check, fast drive, medium, drawing stubbed, round eight's build against round nine's, two runs each):
- Frames over 33 ms: 81 and 86 before, 45 and 57 after.
- Frames over 50 ms: 23 and 21 before, 18 and 21 after.
- Frames over 100 ms: one each before, four and zero after. The four came from one run, so the worst-case count did not fall.
- Worst frame: 216 and 135 ms before, 156 and 85 ms after.
- Forge time inside the long frames: 1,705 and 1,576 ms before, 625 and 778 ms after.
- Full memory clearing passes, summed: 700 and 711 ms before, 716 and 732 ms after. These did not fall.
- In node, over 36 looks, slices over 50 ms went from 14 to 1, and the number of slices went from 892 to 1,584.
- Pictures of four moving cars just after they appeared: no pixel differed by more than 25 of 255, except five pixels in one car.

Changed:
- `src/entities/models/pedMesh.ts`, `src/entities/models/pedEyes.ts`, `src/entities/models/pedForge.ts`, `src/game/TrafficSystem.ts`.
- New tests: `spikes-same`, `parked-build` and `parked-defer`.

Not checked:
- Hair, backpack, scarf and hijab still build in one slice each. The longest of these is about 75 ms in a browser frame.
- The seat's own browser run was on an earlier build. The lead's check covers the final code.
- A real graphics card, a real phone, anything heard, and hands on keys.

## Code and security review (Theo Marsh)

Theo's seat reviewed the changes from round four to round nine, from `3b83a0cb` to `6e0e35ef`, but not every line: most of the people geometry and paint only in part, and the scripts not at all. He ran no build, test or browser, because a release check was running. He found no crash and no security fault. He did find four things about memory and car models. Each is an educated reading of the code, not a measurement.

1. A car model that goes away keeps its wheel draw state. Its wheel instances are never disposed, so each dropped car leaves a small amount behind.
2. A car whose door was opened leaks two door geometries when the car goes.
3. A car can be asked for by the camera and dropped by the player. With a free camera more than 80 m from the player, the same car may be dropped and rebuilt on every step.
4. A half-built parked car can leave a cache entry that nothing uses. This is rare, because the build takes three steps.

Measured:
- None. The review read the code and measured nothing.

Changed:
- None by Theo. The lead's note at 07:55 UTC says findings 1 to 3 are fixed. They are for round ten, with tests of their own, and are not live.

Not checked:
- Whether the leaks grow in a long session. Nobody has run one.
- The simplifications Theo suggests. They wait until the owner's Mac has confirmed the speed work.

## What is live and what is not

Live: round eight, `4d86e12a`, since 06:15 UTC. Round nine, `6e0e35ef`, since 07:52 UTC. Both passed the release check with every test folder and four boots. The single file is 11,146,795 bytes for round eight and 11,148,852 bytes for round nine.

Not done: the long memory clearing passes, about 29 ms each on average and up to 42 ms in the lead's four runs, are not shorter. Round nine did not lower the frames over 50 ms. Round eight did not lower the frames over 33 ms.

Not proven: anything on the owner's Mac. Not checked: a real graphics card, a real phone, anything heard, hands on keys. The measuring switches (`?parkedbuild`, `?movingshell`, `?forge`, `?carwarm`, `?drawwarm`, `?propslice`) stay until the owner's Mac has been checked.

## Waiting on the owner

- His `?debug=perf` text from his own machine, after about a minute of play, using Copy. That is the only way to know whether any of this helped there.
- A yes or no to a default cap of 60 frames a second.
- No votes are in the sources read for this transcript.
- Still open from earlier rounds: a shorter tutorial, the aim view, the potholes, the Story notes, and votes on voices before any recording.
