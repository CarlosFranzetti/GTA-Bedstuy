# RP-MOVE (Nadia Reyes): Rocketbox people doing everything ours do

STATUS (00:55 UTC 26 Dec): code in and typechecked; 9 new tests and the 8 bake tests pass. Sheet, street numbers, whole
test folders and build bytes waiting on the release lock.

## What was done
- `rocketPeople.ts`, per template once at load: shoulder weights smoothed (close, mid), relaxed finger curl, shared closed-hand
  copies, trunk width table, hold points, shoe soles measured. `rocketHands.ts`: a `Hands` look-alike (open, grip, fist).
- A crowd pick: adults only, bodies taken in turn per sex; build about 0.15 ms in node (GPU upload not measured).
- `rocketWarmGroup()`: invisible group so the loading card compiles shaders and uploads textures before first use.
- `?rocket=1` all adults; `&rocketshare=0.5` half. Body of `maybeEnableRocket` is inside `VITE_HOSTED === '1'`.
- Two one-line hooks outside my files: `anim/footShape.ts` (`userData.feet`), `models/pedProportions.ts` (`userData.halfWidth`).
  `Pedestrian.ts` not changed.
- Place for RP-LOOKS: `rocketHooks.choose(spec, pool, id)` and `rocketHooks.dress(model, spec, template, id)`.

## Places that assume our body
| Place | Rocket person |
|---|---|
| `userData.hands` (poses, reach, held bat) | RocketHands |
| Eye patch | none; nothing looks it up |
| LOD names (`pedLod`, `body`, `body-mid`, `body-far`) | kept |
| Foot planting | own soles via `userData.feet` |
| Arm clearance (`torsoHalfWidthAt`) | own width via `userData.halfWidth` |
| Bag and tote carry | off (`gear: 'none'`) |
| Seats, stoop sit | bones only; tested |
| Hit, knock-down, blood, blob shadow | body position and bones; tested |
| Disposal | skeleton per person; geometry and materials shared |
| Shop, school, room people, officers, player, story and mission people, cutscenes | keep OUR bodies |
| Car entry, vault | player only, keeps ours |
| Forge and prewarm | still make our looks for adults that rocket then replaces (wasted work; lead) |

## Lines for src/main.ts (not applied; still behind ?rocket=1)
```ts
import { maybeEnableRocket } from '@/entities/rocketSwitch';
// after loading.begin('materials');
  const rocketReady = maybeEnableRocket(quality, scene);
// before const traffic = new TrafficSystem(
  await rocketReady;
```

## Measured
- Hand length 0.184 m, fist reach 0.146 m. Heaviest body half width 0.442 m.
- Shoulder edge stretch, arm raised 2.3 rad, 99.8th percentile: 1.40 before weight smoothing, 1.32 after.
- Cower sinks the feet: rocket within -0.35 m, ours -0.24 m in the same pose (the pose, not the body).

## Not done
- The pinch in the rest pose from the bake's A-pose turn (`scripts/rocketbox-bake.mjs`, not my file): split it with a clavicle pivot.
- Blink and eye look: no lid bones and the head texture is shared. Head glance works.
- Finger bones from RP-CAST: no format published; templates keep any extra bones.

## 26 Dec

- The owner, on `docs/swarm/teams/sheets/rp-move-knees.jpg` (given to this seat by the lead): "Knees look right". The knee tests
  (`tests/unit/entities/knees.test.ts`) stay as they are; no further leg changes except the standing width of the Rocketbox bodies.
- Cause of the knees: a sign error in `applyGait` spread both thighs inward; the foot lock bent nearly straight legs inward.
  Fix: `legTidy.ts`, `footlock.ts` (knee side, held feet released when a standing figure turns), `controller.ts`.
- After his look: arms closer (`userData.armRest`, `splayMax`), resting hand curled 30% toward the grip, idle lean and glances
  at 55% (`calm`), feet a hip apart when standing (`stance`): all set in `rocketPeople.ts`, our own bodies unchanged.

### Street pictures and faults found (26 Dec)

- The owner on the two street pictures: "they look right to me on the street".
- BLACK SPIKES: the files' 255ths skin weights add to as little as 0.996, which pulls a vertex that share of the way to the world
  origin (measured in game: edges of 7 cm posed at up to 2.2 m). Fixed at load (`exactWeights`, `rocketPeople.ts`); after it, the
  longest edges in play equal their length at rest. That the black shape in `rp-move-street-2.jpg` was one of these is inferred:
  it did not reproduce at the same spot, so it was not switched off and on at the same moment.
- Pale hands: the baked hand skin of deep-toned people is up to 3.5 times as bright as the face; matched at load (browser only).
- White clothes: 2% of 545 picks have a pale over-garment (old specs: 17%). The white groups are the cook and medic bodies in
  work uniforms, together 9% of picks. Dropping `cook` from the crowd is an open choice.
- Opening crowd spacing only with the switch on (`TrafficSystem.spreadOpening`): with it always on, sim seed 7 had cars off the
  roadway 0.56% of the time against a 0.5% limit.
- Not done: the same view with our old people (draws and triangles off and on), single-file bytes, `rp-move-1.jpg`, a street of
  30, what player, Pedro, named cast, shopkeepers and officers still need. A good eight-person picture as the game places them was
  not got: `rp-move-street-set.jpg` shows three people far off.

`src/main.ts`, for the lead (line 358 replaced; one line after `peopleForge.step` in the frame):

```ts
let rocketStep: ((ms: number) => void) | null = null;
if (import.meta.env?.VITE_HOSTED === '1') { const r = await import('@/entities/rocketSwitch'); TrafficSystem.spreadOpening = (await r.maybeEnableRocket(quality, scene)) > 0; rocketStep = r.stepRocketPeople; }
rocketStep?.(1.5);
```
