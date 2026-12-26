# REVIEW4-DEC26: the change from 54d4e3e4 to c4024419

Seat REVIEW4, Devon Marsh. Status: DONE. Checks: tsc clean; `tests/unit/game` 63 files, 700 passed, 7 skipped; one single-file and one
hosted build. Nothing seen in the running game, nothing heard. Audio tests not re-run (no audio file touched).

## Fixed (1)
Someone taken off the street while indoors (NPCMIND errand, or a passenger) left an invisible solid body, for instance at a shop door:
`fitPeds` never told NpcLife (its later clean-up put the body back), and `removePedAt` told it after the body was removed.
`src/game/TrafficSystem.ts`. Test `tests/unit/game/npc-remove-inside.test.ts`: 2 failed before, 2 pass after. Only reachable with `?npclife=1`.

## Open, ranked (rocket files are RP-FINAL's: not edited). All only with `?rocket=1`; fix before the people go live
1. Read only. The stock does not know who wears a body through `rocketNamed.buildNamed` (player, named cast, officers, shopkeepers): only
   `Pedestrian.rocket` calls `wore` (`rocketStock.ts:81, 261-265`). On phone, low and medium the oldest body is rotated out and, if no
   crowd member wears it, `freeTemplate` closes and disposes its picture (`rocketStock.ts:131-138`) while the named person's material still
   points at it (`rocketLooks.ts:214`, `m.map = src.map`). Case: phone, player in `Male_Adult_04` (first on the list, so first out),
   about a minute of play: expect a black or blank body. Not seen. `rocketNamed.ts:164` `sources` and `:194` `dressed` also keep the freed
   body and are not cleared by `forgetBody`; rocketBuild entries with users > 0 survive `forgetBakes` and are reused with the old material.
2. Run (scratch probe). `rocketStock.ts:104-110`: a person built and removed before the first 2 s step is never "seen", stays in `worn`
   for ever, and when their body is next rotated, `leaving` never clears: no more changes all session, one budget slot lost.
   Case: a night save: `setHour(..., true)` thins the crowd at boot.
3. Read only. `rocketNamed.ts:173` calls `bodyFrom` without `entry.build`; `rocketDress.ts:42` passes it. 15 of 34 bodies have a build
   (e.g. `Delivery_Male_01` heavy): as named people or officers their own build is counted as average, so the offsets are applied twice.
4. Read only. Dead in the game: `rocketSwitch.ts:19-22` (`step` is never assigned, so `rocketStep?.(1.5)` in main does nothing),
   the `_scene` argument, and `rocketPeople.ts` `loadRocket`, `enableRocket`, `installLooks`, `rocketWarmGroup` (tests and sheets only).
   Without the warm group the look shader is compiled when the first person appears (a likely hitch, not measured).
5. Reuse: `sourceOf`, the hands class and the parent table are copied between `rocketDress.ts` and `rocketNamed.ts` (cause of item 3).

## Elsewhere, read only, not fixed
- `StoryState.clear` leaves the `choices` entry: `street.court` / `street.phone` stay in saves after a street job. Harmless today.
- `themes/player.ts`: every decoded theme is kept; all 69 files are about 48 MB decoded at 48 kHz mono (computed with ffprobe).
- A street passenger whose ride fails is shown again where last carried, through `uncast`/`ride(false)`: looked right on reading.
- `__pycache__/*.pyc` files are tracked in git (not deployed): remove and ignore.

## Looked at, nothing found
No new message listeners, HTML from outside text, network hosts or secrets in the new lines. `public/rocket` index files match their
files; MIT text and CC0 sources are in place and in CREDITS. Single file 10,810,155 bytes: no rocket, street-job or theme-file code paths
in it (the theme catalogue's names are); a planted `VITE_VERCEL_*` value is in neither build. No save format change.
