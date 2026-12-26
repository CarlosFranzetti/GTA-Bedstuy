# RP-LOOKS (seat: Dana Whitlock): many looks, builds and pieces on the realistic bodies

STATUS 26 Dec 2026, started 00:26 UTC. Files: `src/entities/models/rocketLooks.ts` (colour, spec to look, picker), `rocketBuild.ts` (builds, pieces),
`scripts/rocket-masks.py` (stand-in masks for the first seven), `public/rocketlooks/` (their output). Lines for `rocketPeople.ts` at the end.

## Mask format this seat reads (RP-CAST may ship the same)
One RGB PNG a texture (512), same UV as the colour picture, LINEAR (no colour space), a class at each corner of the colour cube so neighbours blend cleanly:
000 keep (eyes, mouth, belts, background) / 100 skin / 110 hair / 101 top / 111 layer / 001 bottom / 011 shoes / 010 second accent.
With it, per person: the mean LINEAR colour of each class in the picture (`ref`), so folds and wear are "picture divided by mean".

## State, 26 Dec 01:10 UTC (behind `?rocket=1`)

Files: `rocketLooks.ts` (colours, shader, picker), `rocketBuild.ts` (builds, pieces), `rocketHats.ts` (hats laid round the measured head), `rocketDress.ts` (joins RP-MOVE's hooks), `scripts/rocket-masks.py` (stand-in masks), `public/rocketlooks/`.
RP-CAST version 2 files are read by `loadCastLooks(index)` instead of `loadLooks`; that path has a unit test only: no real file of theirs existed to try.

### Lines for the owner of rocketPeople.ts and the frame loop
In `rocketPeople.ts` (RP-MOVE), at the end of `enableRocket`, before `ped.rocket = ...`:
```ts
  const { installRocketLooks } = await import('./rocketDress'); await installRocketLooks(rocketHooks, LOADED);
```
Once a frame, next to `peopleForge.step` (lead, `src/main.ts`), only when the path is on:
```ts
  stepRocketLooks(1.5);
```
In `Pedestrian.dispose()`, first line: `releaseRocketLook(this.model.group);` (both from `@/entities/models/rocketDress`).
Without the frame line people still get their colours, but no build and no hat. A tool that steps the game by hand must call it too.

### Rules
- Another day's clothes: `lookFor(meta, spec, seed, turn)`; the picker is offered three days a body and takes the least alike by real colour distance.
- Left out on purpose: painted beards, tote, messenger bag, helmets, church hat, cane (they looked like plastic, or are RP-MOVE's).
