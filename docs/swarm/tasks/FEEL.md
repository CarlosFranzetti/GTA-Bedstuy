# FEEL: small feel changes (Theo Marchetti, 24 Dec 2026)

Status: built and tested; needs the lead's `src/main.ts` lines below (without them nothing here reaches the player except the two Settings rows). Source: section B of
`docs/reference/playfeel2-dec24.md`. Rows 2, 4 and 9 not done, by the lead's order. Nobody has felt or played any of it: every number is own judgement.

| Row | Default | What | Where |
|---|---|---|---|
| 3 gun kick | on | the view tilts up 0.37 / 0.6 / 0.92 degrees (pistol / six-shooter / shotgun) and is back in about 0.3 s. Picture only | `Camera.addKick`, `Combat` `VIEW_KICK` |
| 5 being hit | on | view shake 0.13 (stagger) / 0.24 (down), pad 120 / 200 ms | `Combat` `STRUCK_NUDGE`, `onPlayerStruck` |
| 6 hit mark | on | four short strokes at the reticle, 0.15 s; red, 0.32 s when the person goes down | `Hud.hitMark`, `Combat.onShotHit` |
| 8 crash rumble | on | nothing up to 2 m/s, full at 14 m/s, 100 to 280 ms | `Gamepad.crashRumble`, `GamepadInput.crash` |
| 10 landing dip | on | the lens sinks 7.5 cm times the landing strength, low point after 0.07 s, back in 0.5 s | `Camera.addDip` |
| 1 aim view | OFF | Settings, Controls, "Aim view: Off / Over the shoulder"; shown for the Classic camera only | `Camera.CAM_AIM`, `CameraViews.setAimView` |
| 7 raw mouse | OFF | Settings, Controls, "Raw mouse"; takes effect at the next mouse capture (closing the menu); asks again plainly if refused | `Input.requestLock` |

## Where the source table was wrong
- Row 3: `addShake(s)` is eased by s*s*(3-2s), so its 0.06 moves the lens about 4 mm. The kick is its own upward tilt instead, with no sideways part.
- Row 10: its 0.15 times the strength (0.35 to about 0.8) is likewise a few millimetres of shake. A sink of the lens instead.
- Row 8: the event's `strength` is the closing speed in m/s, sent from 0.5 up. The sound treats 15 as full, the shake 2 to 14.
- Row 1: moving the camera is not enough. Beside the shoulder the screen centre and a shot along `cam.yaw` run side by side 0.45 m apart, so `cam.aimYaw(from, world)` turns
  the shot to the point under the reticle. With the choice Off it returns `cam.yaw`, untouched. The aim help also passed over a person under the reticle for a nearer one
  beside the line; with the aim view in (`exact`), a person under the reticle is the one hit. With it Off the help is as it was.
- FOUND, not changed: with Aim view Off the reticle does not show where shots go. The far view's centre falls on the player's own back; the hit on a person 8 m away is 114 px
  higher on a 540 px tall picture. Sideways it is right. That is how the live game is today.

## Aim view, how it is built
Laid over the finished Classic rig (2.8 m back, 1.75 up, 0.45 to the side, 50 degrees; in 0.2 s, out 0.3 s, stays 0.45 s after the button so tapping does not pump the view).
Guns only: throwing is over before the view could arrive. The centre line meets chest height (1.3 m, where shots fly) at 12 m and is on a standing person from 3 to 35 m.
Mouse up and down moves the lens a little, not the reticle, because shots are flat. Walls: same three rays as the rig, plus a hard limit in the wall's own margin; with a wall
behind him the lens rises over his head.

## Lines for src/main.ts (tried in a copy of the tree: compiles, builds, boots)
Each: find, replace with.

```ts
- import { loadCameraStyle, onCameraStyleChange } from '@/core/CameraViews';
+ import { loadAimView, loadCameraStyle, onAimViewChange, onCameraStyleChange } from '@/core/CameraViews';
- new Combat({ nudge: (a) => cam.addShake(a), events,
+ new Combat({ nudge: (a) => cam.addShake(a), kick: (a) => cam.addKick(a), onShotHit: (down) => hud.hitMark(down), onPlayerStruck: (hard) => gamepad.rumble(hard ? 0.7 : 0.4, 0.4, hard ? 200 : 120), events,
- cam.setStyle(loadCameraStyle()); onCameraStyleChange((st) => cam.setStyle(st));
+ cam.setStyle(loadCameraStyle()); onCameraStyleChange((st) => cam.setStyle(st));
cam.aimView = loadAimView() === 'shoulder'; onAimViewChange((v) => { cam.aimView = v === 'shoulder'; }); // Settings, "Aim view" (off by default)
- player.onLand = (st) => audio.playLand?.(st);
+ player.onLand = (st) => { audio.playLand?.(st); cam.addDip(st); };
- missions.notify({ type: 'impact', strength: e.strength }); });   // at the end of the existing impact line
+ { missions.notify({ type: 'impact', strength: e.strength }); gamepad.crash(e.strength); } });
- combat.update(dt, { viewYaw: cam.yaw, blocked:
+ combat.update(dt, { viewYaw: cam.aimYaw(player.body.pos, physics), exact: cam.aimAmount > 0.5, blocked:
```

## Checked
- `tsc` clean; tests/unit/core and game 959 passed (7 skipped), ui 493, sim 271 of 272 in the full run: only `bench-sim`, a timing test, failed (6.26 ms against 5) with other
  seats' renders running; alone it passed. New tests: `core/feel-camera`, `core/feel-input`, `game/combat/feel`, one each in `ui/menu` and `ui/hands-hud`. No existing test changed.
- Running game, medium, real map (`scripts/dev/feel-shoot.mjs`, built from a copy with the lines above): `docs/swarm/teams/sheets/feel-aim.jpg`. A person 7.7 m away: with the view
  on, the point a shot hits is 0 px sideways and 7 px below the reticle; off, 0 sideways and 114 px above. 258 draws, 403k triangles off; 250, 403k on. (The first-pass frame
  counter was painted over: it means nothing here.) The aiming stance looks odd in the Off frame, both hands up beside the head; not caused here and not looked into.
- NOT checked: hands on mouse or pad, any rumble, the kick, dip and hit mark in motion, raw mouse in a real browser, a phone, aim view on the other tiers.
