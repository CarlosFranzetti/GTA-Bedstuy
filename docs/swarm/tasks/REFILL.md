# REFILL (seat Ida Moreno, 27 Dec)

STATUS: fault fixed (tests/unit/game/crowd-refill.test.ts); company (twos and threes) in progress.

## The fault
`TrafficSystem` never recycled or removed anybody walking in a group (`isFree` false for leader and followers). `formGroups` puts about
half the opening crowd in groups, so whoever the player left was gone for good; when the hour then lowered the target, the loners were
removed and only the far groups were left: nobody near, never refilled. Reproduced headless on the real map: n 18, near 0, all 18 far.
Fix: a group is one unit; it is recycled whole (and walks on together) and thinned follower first.
