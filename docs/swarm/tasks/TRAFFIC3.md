# TRAFFIC3 (seat Mateo Ruiz, 27 Dec)

STATUS: done on the branch. Ten seeds a map run on the code with REFILL and COMPANY2 merged in.
Not looked at in the running game: everything here is headless simulation.

## Causes, as seen (seed, time, chain)
Real map
1. Car in a building (seed 7, t=199-226, near 7,-425): a pass begun on a turn shifted the aim 3.3 m left, the car missed a lane node by
   4-5 m and circled it until despawn. Fixed: a node passed wide is taken as reached; no pass is begun off the lane's line.
2. Hard hits, nearly all at Throop and Vernon (0,-412), every seed: cars spawned on connectors INSIDE the junction, having passed no light,
   drove across the green of the others. Fixed: no spawn on a `cx:` node. Those spawns had also evaded the lane caps (about 1 car in 5),
   so more nodes are tried (24, was 14) and the near cap is 0.78 of the tier's: the same number of cars out as before.
Grid map
3. Jam (seed 21, t=219-245): a 12.5 m bus stopped with its centre on the stop line, 6 m into the box; the queue behind a truck that could
   not turn past it reached 19 cars. Fixed: long vehicles stop with the nose at the line.
4. Red run (seed 21, t=154): the yellow "go" latch held at red although the car could still stop.
5. Hits and tangles in queues: time waited at a red counted as "blocked", so at the green cars pulled out round the car ahead. A car with a
   driver is now only passed after 12 s not counting the red.
6. Car stuck behind a parked car (seed 9, t=46-104): passing refused because a light further on was red, and the passing lane was searched
   along the nose (4 degrees off) so it saw the far kerb's cars. Both fixed.
7. Wedged on the corner of a parked car (seed 21, a bus): backed straight and came back to the same line. Now the wheel is turned.
8. Left turner with no gap held its queue past a whole cycle (seed 7): after 8 s of green without one it goes straight on.
9. Buses and refuse trucks ended left turns 2-4 m wide, among parked cars or in the oncoming lane (seeds 5, 21): over 8 m they now go
   straight on wherever the junction allows. They ask a longer gap when they do turn.
Person knocked down (real, baseline seeds 1 and 6 on the merged code): 0 in ten seeds now; not traced on its own, it went with the above.

## Ten seeds (1-9, 21), 5 minutes each. before = merged code without these changes
| | before grid | after grid | before real | after real |
|---|---|---|---|---|
| seeds with a jam | 7 | 0 | 0 | 0 |
| cars jammed | 31 | 0 | 0 | 0 |
| red runs | 2 | 0 | 0 | 0 |
| people down | 0 | 0 | 2 | 0 |
| car samples in a building | - | - | 29 | 0 |
| hard hits, total (worst seed) | 22 (5) | 7 (5) | 79 (13) | 3 (2) |
| stop lines passed per minute | 55 | 60 | 35 | 36 |
| cars out, mean | 31.5 | 31.6 | 27.9 | 27.7 |
| mean speed m/s | 5.0 | 5.4 | 4.5 | 4.4 |
(grid "walk" samples: 226 before on seed 6, 0 after.)

## Weak points
- Grid seed 8 has 5 hard hits (mark: under 3): slow left turners still in the box when the cross street gets green. BOX_YIELD is off in
  TrafficAgent.ts and was left off.
- The runs are chaotic: a small change moves a fault from one seed to another. Expect an odd jam or hit on other seeds; only these ten ran.
- A red light here can be 53 s; a car behind a queue and a left turner can come close to the 60 s "moved 10 m" mark without being jammed.
- No out-of-sight removal of stuck cars was added.

## Tests
tests/unit/sim/traffic-causes.test.ts (one per cause), traffic-spawn-box.test.ts, traffic-seeds.test.ts now also runs seeds 2 and 9 (grid)
and 2 and 7 (real) when CMP_SEEDS is not set.

## After the hand-back (lead, 27 Dec)
The release check failed `entities/traffic.test.ts`: a car never passed another with a driver in it, not even after 25 s. A stuck car backs up after 8 s and that starts `blockedTime` again,
so the 12 s were never reached: behind a dead car the street would have been shut for good. The wait is now `standTime`: how long the other car has stood on its spot. It passes after about 16 s in the test.
The seat had not run `tests/unit/entities`, and its own test set the clock by hand, which hid it.
