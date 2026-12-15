# CARFIRE: smoke, fire and an explosion for wrecked cars (lane CARFIRE, 15 Dec 2026)

STATUS: built, tests green (`tests/unit/entities/car-fire.test.ts`, 15), seen in pictures (strip below). NOT wired in `src/main.ts` yet (lines at the end).
NOT heard, NOT seen in the running game, light not seen (the strip page has the light but it is hard to judge in daylight).
Owner's choice 15 Dec: "Smoke, fire and an explosion."

## What it does
- 0.75 health lost: SMOKING: light grey wisps from the engine bay, darker and thicker toward 0.95 (`smokeLevel`), lean with the weather's wind.
- 0.95: BURNING: flames from the bonnet and under the car, a black column, flicker light (nearest burning car only, medium and high),
  a fuse of 5 to 8 s (seeded per car), then it EXPLODES, once.
- EXPLOSION: flash, fireball (sprites flung out, yellow to dull red, about 1 s), black smoke, panel bits (ballistic, bounce, settle, shrink), a scorch
  mark on the road (fades over 90 s), a boom made in code. The car becomes a burnt shell (`Vehicle.setBurnt`): paint and trim charred, glass gone,
  sunk on flat tyres, input forced to brake, stays until streamed out; a thin smoke trickle for 25 s.
- Blast reach: adults hurt inside 10 m (70 at the car, falling to 0, through `Combat.hurt(..., 'blast')` so blood, knock-downs and the street's reaction
  come with it); people and cars shoved inside 18 m; cars inside 6 m set alight (their own fuse starts, so chains happen). The player: 55 x falloff on
  foot, 0.4 of that inside another car, 0.8 of 55 flat inside the car that blows (a full-health player survives and goes down). Children and teenagers
  are shoved and run, never hurt (`isMinor`; the sim never calls `hurt` for them; tested).
- Police: a new serious crime `explosion` (`CrimeType`, `heat.ts` SERIOUS: 1 star, cap 2, 60 heat, `WantedSystem` ladder 2, heard like a gunshot at
  70 m) when the player is within 90 m of the blast.
- Sound: event `explosion {pos, dist}`; `AudioSystem.playExplosion` (sine thump 95 -> 28 Hz, noise crack, rumble tail). `src/audio/boom.ts`: peak 0.4 at
  the car (an impact peaks at 0.6 on the same bus), half at 22 m, nothing past 260 m, darker with distance. NOT heard.

## Files
- `src/entities/vehicleFire.ts`: rules and `CarFireSim` (no three.js; tests drive it with a stub `FireFx`).
- `src/render/fx/vehicleFireView.ts`: `VehicleFireView` (implements `FireFx`): billboards as instanced quads in two meshes (smoke normal-blended, fire
  additive), one instanced debris mesh, one instanced scorch mesh, at most one point light (created on the first burning car, so a one-off shader
  build on medium and high; none on phone and low). Canvas textures only, no files.
- Small edits: `Vehicle.ts` (`burnt`, `setBurnt`, `blastShove`, `setInput` locks a shell, chassis sink), `core/Events.ts` (`explosion` crime type and
  event), `game/police/heat.ts`, `game/police/PoliceSystem.ts` (heard), `game/WantedSystem.ts`, `game/Weather.ts` (`windVector()`),
  `audio/AudioSystem.ts` (listener and `playExplosion`), `audio/boom.ts`.
- Page and tool: `scripts/dev/carfire-sheet.html` and `.mjs`: `SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/carfire-sheet.mjs <out.png> --types sedan,suv`
  (env `FIRE_TIER=phone|low|medium|high`, `FIRE_NIGHT=1`). Strip: `docs/swarm/teams/sheets/carfire-strip.jpg` (sedan and SUV: smoking, burning, boom +0.15 s,
  boom +0.6 s, smoke +3 s, burnt shell).

## Numbers (measured)
- Caps per tier (smoke / fire / debris / scorch): phone 56/48/6/2, low 110/90/10/4, medium 200/160/18/8, high 320/240/28/12.
- Three cars burning through the real sim and view (test): phone 36 fire + 48 smoke alive, 2 draw calls (blast adds debris and scorch: 4 in all), 168 particle
  triangles; low 64 + 93, 2 draws, 314 triangles. Worst case at the caps: phone about 280 triangles, low about 530, plus 4 draw calls (smoke, fire, debris, scorch).
  Not measured in the full game (the boot check has no wreck): add one burning car to `scripts/dev/boot-check.mjs` if the lead wants renderer.info.

## What the strip shows (seen, honest)
- Smoking: a light grey wisp from the bonnet. Reads.
- Burning: soft orange-yellow blobs on the bonnet and a thick black column. The flames read as a glow, not as tongues (soft puff sprites); the column reads well.
- Boom +0.15 s: a bright fireball with panel bits and black smoke, burnt car under it; it is very white in the middle (additive overlap plus tone mapping).
- Boom +0.6 s: an orange-yellow cloud, bits flying, car already black.
- Burnt shell: dark charred body, no glass (the cabin shows its brown interior through the opening), sunk, a thin smoke wisp, a dark ring on the ground.
- Wheels are not removed (all four are one instanced mesh); the shell is sunk on its tyres instead. The far and lite car models are not charred (only the near model).

## Not done / not verified
- Not wired into the game: needs the main.ts lines below. Not seen in the running game, not heard, point light never seen at night.
- A burnt shell can still be entered by the player (the brake lock keeps it still): hide it from the enter prompt in main.ts if wanted.
- Traffic cars keep driving while they burn (they only stop once they blow); a burning AI car with a driver does not flee. Passengers are not hurt (cars have no occupants other than the player).
- No fire spread from a burning car to a neighbour except through the blast (IGNITE_R).
- The `lite` and far car levels (CarLod) swap models: a burnt car that is far away and comes back near is re-built from `burnt` only if the model is rebuilt via
  `setBurnt` again (the flag stays on the Vehicle; the near model's materials are only charred when `setBurnt` ran on it).

## main.ts lines (for the lead)
```ts
import { CarFireSim, type FireTier } from '@/entities/vehicleFire';
import { VehicleFireView } from '@/render/fx/vehicleFireView';
// after combat, blood, vitals, weather, scene exist (tier = the quality tier: 'phone' | 'low' | 'medium' | 'high'):
const fireView = new VehicleFireView(scene, tier);
const carFire = new CarFireSim({
  events, fx: fireView, tier,
  vehicles: allVehicles,
  peds: () => combatPeds(),                       // the same iterable passed to Combat's `peds`
  hurt: (p, from, dmg) => combat.hurt(p as never, 'blast', 'shot', from, false, dmg),
  player: { get body() { return player.body; }, get inVehicle() { return player.inVehicle; }, get vehicle() { return player.vehicle as never; } },
  vitals, nudge: (a) => cam.addShake(a),
  wind: () => weather.windVector(),
});
// in the frame loop, after the vehicles update: 
carFire.update(dt, player.body.pos); fireView.update(dt, weather.windVector());
```
