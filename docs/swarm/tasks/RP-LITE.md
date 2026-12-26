# RP-LITE (Nadia Okoro): the realistic people in a browser and on a phone

Status: FIRST PHONE VERSION handed back, 26 Dec 03:45 UTC. Behind `?rocket=1` only. No line needed in `src/main.ts`.
Phone test address: the game's address with `?rocket=1&debug=mem` (Copy button, top right). Hosted build only.

## What it does
- `src/entities/models/rocketStock.ts`: bodies held by tier (phone 8, low 12, medium 20, high all usable); low set on phone and low.
  One body changed every 45 s (phone) or 30 s, freed only when nobody wears it, with its mask and builds. Our own people until a
  body is there and when a download fails (three tries). Loading waits at most 10 s for the first bodies.
- Distances (mid, far): phone 1 and 14 m (the close level never shows on a phone: `PED_HI_MAX.phone` is 0), low 10 and 28,
  medium and high 12 and 40. Phone and low skip rocket people outside the view.
- Guard: a rocket run with no `pagehide` (page killed) keeps the next start on our people and says so in one line. A tab put in
  the background counts as left. The start after that tries again.
- Small edits in other seats' files: `unlistRocket`, `rocketTemplates` (rocketPeople), `forgetBakes` (rocketBuild), `forgetBody`
  (rocketDress), `forgetLook`, `maskBytes` (rocketLooks), rocketSwitch, the Copy button in `ui/MemOverlay.ts`,
  one test line in rocket-move (low and phone now wanted), `--query` and a `rocket` line in `scripts/dev/boot-check.mjs`.

## Measured (hosted build of this branch, one run each, software rendering, canvas hidden)
| tier, map | triangles off / on | draws off / on | script heap after boot, MB off / on | bodies, pictures + masks, geometry + builds |
|---|---|---|---|---|
| phone, grid | 189,572 / 148,973 | 96 / 96 | 216 / 231 | 8, 16 + 3.5 MB, 1.5 + 1.5 MB |
| phone, real | 281,650 / 282,696 | 76 / 78 | 351 / 395 | 8, 19 + 3.5 MB, 1.7 + 2.5 MB |
| low, real | not measured / 479,165 | not measured / 239 | not measured / 610 | 12, 26 + 4.1 MB, 2.3 + 1.5 MB |
| low, grid; medium; high | not measured | | | |
Budgets: phone 300k and 150, low 500k and 220 (the release of 26 Dec booted low real at 223 to 242 draws with our own people).
Heap is noisy (an earlier pair on the grid read 325 off, 188 on): no forced collection.

First bodies' download (glb + mask): phone 8, about 1.0 MB; low 12, about 1.5 MB; all usable low bodies 4.2 MB over time.
Single-file build: 11,325,998 -> 11,327,067 bytes (+1,069).

Pictures (`docs/swarm/teams/sheets/`): `rp-lite-far.jpg` (levels at phone sizes), `rp-lite-phone-street.jpg`, `rp-lite-low-street.jpg`.
Tests: rocket-* and knees, 109 passed. tsc clean.

## Open
- The guard and Copy button were not seen in a browser (the check timed out in the queue; the logic has unit tests).
- A body change was never seen in a browser (boot runs are shorter than the interval).
- Phone mid level within about 3 m looks angular (boots, hands, shins).
- KTX2 against WebP: not started. Medium and high graphics memory is the weak spot: estimate 20 x (9.8 + 2.4) = 240 MB, high about 390 MB.
  Cheap first cut: masks as one channel instead of RGBA.
