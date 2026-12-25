# STOPS4 (seat Irene), 25 Dec 2026: the dent rebuild after a crash, then garbage per step

Status, start: READING. Nothing changed yet. This file is kept current; the status line is the truth.
Brief: (1) the dent rebuild (`src/entities/models/carDamage.ts`, called from `Vehicle.updateDents`): 6.6 to 18.6 medians in
STOPS3's drives. The final shape must be identical to today's for the same impacts (fingerprints, minus zero = zero); repair,
dispose, recycling and save/load must cancel pending work. (2) If budget remains: the largest allocators per step.
Nothing here is measured on a real graphics card; the probe stubs the drawing. Milliseconds are this box's: read ratios.

## Plan for item 1
- Found: `updateDents` runs in `Vehicle.animate` (every step of every car), not in the contact itself; it calls `CarDamage.apply`,
  which rebuilds every part of the car in that one call whenever the hit list's signature changes.
- `CarDamage.request(impacts, damage)`: takes a COPY of the hit list (the list's objects are changed in place by later hits) and
  queues one job per car; a newer request replaces a waiting one (several hits in a moment = one rebuild), a running job finishes
  first. `CarDamage.step()`: called every step by the car; works for a small time budget, at pause points inside the stages
  (soup, split, bend, scuff, cracks, attributes). New geometry of ALL parts is swapped in together in one call, so no frame shows
  half a car. One job runs at a time in the whole game (the scratch buffers are shared), others wait in a queue.
- `apply()` stays: it finishes at once (cancels anything waiting), used by repair and by tests. `restore()` and `dispose()` cancel.
- Also: the undamaged soup of a geometry kept (small cache), scratch buffers reused in the split and the bend.
- Proof of "identical": `tests/unit/entities/stops4-dents.test.ts` writes fingerprints (`STOPS4_OUT=<file>`) before and after.
