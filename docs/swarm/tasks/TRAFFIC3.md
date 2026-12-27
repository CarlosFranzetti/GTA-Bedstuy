# TRAFFIC3 (seat Mateo Ruiz, 27 Dec)

STATUS: causes found on seeds real 7/2 and grid 9/21; fixing one commit each, tests in tests/unit/sim/traffic-causes.test.ts.
Diag scripts were scratch copies of traffic-seeds / realtraffic-run (not committed).

Causes so far
1. Real map, car in a building (seed 7, veh1039, t=199-226, Throop and Gates area 7,-425): a pass started on a turning leg shifts the aim 3.3 m
   left, the car misses a lane node by 4-5 m, and nothing ever moves the target on: it circles the node (kerbs, building) until despawn.
2. Grid jam (seed 21, t=219-245): a 12.5 m bus (veh1015) stops with its CENTRE on the stop line, nose 6 m into the box; a left-turning
   box truck cannot get past, backs and comes again for 25 s of the 30 s green; the queue behind grows to 19 cars.
3. Grid red run (seed 21, t=154, veh951): the yellow "go" latch stays on at red as long as speed > 3, even when it can still stop.
