# COMBAT3: street fighting as play (1 Dec ask: "beating up [people] like Vice City, active")

Style reference only. Our own numbers, poses and sounds; nothing from any game. Notes written by the second seat (the first was cut off on 1 Dec with no notes).

## What the first seat left (found in the tree, all sound, kept)
- `src/game/combat/brawl.ts` (new): `LOCK` numbers, `pickLockTarget` (nearest ADULT in a 150 degree cone within 1.9 m; people on the ground only within 1.5 m and after anyone standing; `isMinor` never chosen), `lungeVelocity`, `turnToward`, the guard roll (`seeded`, `GUARD_SHARE` 0.5), and the `setAllyProvider` / `alliesOf` hook (empty until NPCLIFE sets a provider; `crowd.ts` uses it type-safely).
- `src/game/combat/fists.ts`: swings L jab, R cross, H hook, K finisher kick, S running attack, G kick on someone down; wind-up / active / recovery phases (`FistCombo.phase`), `impactTime`, `SWING_STRENGTH`, `press({running, targetDown})`.
- `src/game/combat/Combat.ts`: lock-on at the start of a blow, body turns and steps in during the wind-up, locked target hit out to 1.75 m, hit-stop 0.07 s on strength 0.9 or more (`Combat.timeScale`), `nudge` dep (camera), guard turns aside about half the light blows of a fighter in their wind-up, impact sounds by strength (`sfx.kick`, `sfx.guard`, additive and optional), blood and heat as before.
- `src/entities/anim/combatPoses.ts`: hand-keyed `kickF`, `stomp`, `lunge` (weight shift on the plant leg, hips and shoulders, follow-through, recovery); `controller.ts` type extended.
- `src/entities/Pedestrian.ts`: a hit now starts a 0.4 s stumble away from the blow through the physics (walls, cars and people stop it) instead of a 0.25 m jump; fleeing people glance back.
- `tests/unit/game/combat/combat3.test.ts` (new, 254 lines), strip `docs/swarm/teams/sheets/combat3-combo.jpg`.

## Today's figures (measured from the code at 86d7a1d, before this lane)
- Button: the action key (keyboard G, Space on the title only; pad and touch action button), one press = one swing, a press during a swing is queued.
- Reach 1.2 m from body centre, arc 70 degrees, 0.45 m inside which a target is hit at any angle. No lock-on: a person off line or 1.3 m away was missed.
- Jab and cross 0.35 s each, landing at 0.14 s; third press inside 0.55 s is the hook, 0.5 s landing at 0.2 s; no fourth blow, no running or ground attack.
- Damage: light 12, heavy 24 against a pedestrian's health by age and build (`pedVitals.ts`); first jab staggers, a second inside 6 s or any heavy puts them down. So a fight is about 3 presses (jab, cross, hook) = about 1.2 s of swinging; a worn-down adult is out in 3 to 4 blows. Player has 100 health; a fighter's punch is 7, 7, 12.
- Stagger: an instant 0.25 m jump on the frame of the blow.

## Now
- Lock: reach 1.9 m (2.2 running), cone 150 degrees, body turns at 14 rad/s and steps in at up to 3.4 m/s to a 0.95 m stand-off; hit lands out to 1.75 m. A child or teenager is never locked, never turned toward, never hurt (tests in combat3.test.ts: jab, cross, hook, finisher and a running attack through a teenager).
- Combo L, R, H, K inside the 0.55 s window; K (28 damage, 0.55 s, lands 0.25 s) always puts the person down; S (20) when sprinting at 4.8 m/s or more; G (14) on a person down, 1.5 m.
- Timings (s): jab/cross 0.35 (lands 0.14), hook 0.5 (0.2), kick 0.55 (0.25), run 0.5 (0.225), ground 0.42 (0.17). Wind-up is at least 6 frames at 60 per second for every blow.
- Hit-stop 0.07 s (four frames) at strength 0.9 or more; camera nudge 0.03 + 0.1 x strength; kick sound by strength.

## Alternative for feel: "heavier" (slower, not built, a constants change in `fists.ts` and `Combat.ts`)
Jab and cross 0.42 s (land 0.19), hook 0.62 (0.30), kick 0.66 (0.30), run 0.58, ground 0.5; hit-stop 0.10 s on hook and kick, 0.05 on the cross; stumble 0.55 s; camera nudge x1.5; combo window 0.7 s. Reads weightier and more deliberate, but a fight takes about 1.5 s longer and spamming is slower. Ask the owner which he wants: the current quick one (default) or this.

## Done this seat
- Notes (this file). Ran combat and entities tests. Fixed the two `ped-hitby` tests that pinned the old instant 0.25 m jump (they now check the 0.4 s stumble): a test that pinned the old behaviour, changed to the new one, listed here.
- Checked the strip (below).

## Lines for src/main.ts (lead; NOT applied)
1. In the `new Combat({...})` call (line 376) add `nudge: (a) => cam.addShake(a),` (Camera.addShake exists; amounts are 0.03 to 0.13).
2. Hit-stop in the world: after the `combat.update(...)` at line 894 nothing else is needed for the fighter, but for the street to freeze too, scale only the ped and traffic update by `combat.timeScale` (for example `traffic.update(dt * combat.timeScale, ...)`). Optional; without it only the player's own fight holds.
3. Not wired and not needed: `alliesOf` returns none until NPCLIFE calls `setAllyProvider`.

## Not done / not verified
- Not seen in the running game, not heard, no hands on keys. Strip shows still frames of the poses, not the lock-on turning.
- The strip has no knockdown fall or get-up frames (the victim row is the hit stagger only); the knockdown and get-up are COMBAT2's existing animations and were not re-shot.
- Crowd onlookers by temperament are COMBAT2's existing `crowd.ts`; only the ally hook was added.
- Failing entities tests that are another lane's (DOORS, DAMAGE): `car-doors.test.ts` (8), `car-damage.test.ts` (1, flank dent), `models.test.ts` (heavy damage lifts the hood), `vehicle.test.ts` (dents the paint hull). `npx tsc --noEmit` shows one error, `tests/unit/audio/sounds-levels.test.ts(57)` (SOUNDS lane), none under `src/`.
- Single-file build now 10,966,768 bytes (limit 12,000,000); the before figure was not measured on a separate tree. This lane's source growth is about 9 kB of TypeScript (poses and brawl), a few kB after minifying.

## COMBATFIX (combat-scenario.test.ts red on both maps)
- Failing line: `expect(f.log.some(crime gunshot))` after step 3 (the pistol). Evidence: printed before the shot, the fake player's heading was 0.38 rad; `Combat.updateGun` only fires when `|heading - viewYaw| < 0.3`. The stars assertion before it passed only from the earlier assault, so no shot was ever fired (mag stayed 12, cooldown 0).
- Cause: COMBAT3's lock-on turns the body toward its last melee target, and nothing turned it back. In the real game `Player` turns to `aimYaw` whenever the gun is held (`Player.ts` 1048), which `updateGun` sets each frame; the test's `fakePlayer` has no such turn. Before COMBAT3 melee never changed heading, so the old test stayed at 0 by luck.
- Verdict: the game is NOT wrong; the test pinned old behaviour. Change: the scenario sets `f.player.body.heading = 0` before the pistol press (stands in for the real Player's turn to aim). No check weakened; minors untouched.
