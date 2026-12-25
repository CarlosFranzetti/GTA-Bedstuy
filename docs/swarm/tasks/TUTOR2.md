# TUTOR2: a shorter tutorial (Odile Brandt, round 22, 25 Dec 2026)

Owner, 25 Dec, on "teach only the basics at the start, and show the rest as small hints the first time they're needed": "Make it shorter".

## The walk-through (src/ui/tutorial/steps.ts), five cards (was 18)

walk, look, get in a car, drive, "Follow the arrow at the top to the nearest job." (10 s, then the goodbye line).

- Walking and looking count from the first moment, on the card or not. Look moves on by itself after 6 s.
- The car card shows whether or not a car is near (nearest parked car to the real-map start in the built game: 58 to 79 m).
- Ignored: the car card is set aside after 35 s, drive after 30 s. The last card steps aside if the player then gets into a car.
- Never near the drive card: it comes once, the first time they get into a car (as before).

## Hints (hints.ts), each once, in priority order

| id | moment | never shown if |
|---|---|---|
| wanted | first heat or star (cuts in, no gap; only hint during a chase) | seen before |
| shop, record, decks | as before; now may show indoors (needs main.ts `indoors`) | seen before |
| vault | on foot within 4 m of a car for 1.5 s | already vaulted |
| pickup | pickup within 10 m | hands already changed |
| hands | something in the hands changed, on foot | used attack and item change |
| brake | above 8 m/s for 1 s | braked and used the handbrake |
| camera | 20 s of driving | view already changed |
| radio | 40 s of driving | station already changed |
| out | stopped in a car 1.5 s within 20 m of home or 15 m of a job | already got out once |
| run | 60 m walked without running | already ran |
| phone | unread message (needs `unread`) | phone already opened |
| map | nearest job over 150 m (needs `jobDist`) | map opened or waypoint set |
| home | 3 min of play, over 80 m from home | pointed home, or walked back |
| pause | 5 min of play, on foot, no heat | menu already opened |
| rain | as before | seen before |

- Gap: 20 s of play between hints and after the walk-through: time to read and try one (7 s on screen) while a first drive still hears its own. One at a time.
  A hint goes as soon as the thing is done. None during a menu, scene or mission (the police one waits for a mission too, as before).
- Loaded save: no card, no hint (unchanged). A device that ran the 18-card tutorial has the newer hint ids marked seen.
- Replay: the five cards again AND all hints are forgotten, so the whole of it comes again; works after a load.
- Police grace: never less than what remains of 120 s of play from a new game, however the walk-through ends. Before today the card
  start REPLACED the 120 s with 40 s top-ups, so a fast finish or skip left 60 or 20 s.

## Lines for src/main.ts (lead; in the `new Tutorial` host). Without them: no phone or map hint, "out" only near home, shop hints show after leaving.

In `blocked:` replace `interiors.state !== 'outside' || interiors.locked` with `interiors.locked`, and add after the `stars: ... mission:` line:

    indoors: () => interiors.inside, unread: () => phone.unread,
    jobDist: () => { let d = Infinity; for (const m of missions.markers) if (m.kind === 'giver') d = Math.min(d, Math.hypot(m.x - player.body.pos.x, m.z - player.body.pos.z)); return d; },

## Measured

- Scripted player with the real systems (tests/unit/sim/tutorial-sim), walk-through start to finish: 60.9 s before, 27.2 s after (the sim's car is
  near; in the real game the jog to a car adds to it, or the car card waits out its 35 s). Ignoring everything: before it waited for Enter at 45 s on each card;
  now by the timers about 60 s (the player still has to walk 8 m once).
- tests/unit/ui 521 of 521, tutorial-sim 2 of 2, tsc clean. Single file +144 bytes (same tree, old against new tutorial folder).
- In the built game (copy of the tree with the lines above), `scripts/dev/tutor2-play.mjs`: five cards, then brake, camera, wanted, map, run hints;
  no page errors. Sheet `docs/swarm/teams/sheets/tutor2-1.jpg`. The script places the player beside a car, turns the camera by hand and puts the car back every 4 s.

## Not verified / seen and not fixed

- Real hands, pad, phone. Vault, pickup, hands, out, phone, radio, home, pause hints in the running game (unit tests only).
- Emulated phone: after a thumb tap the game drops back to keyboard mode (a later canvas mouse event, in Input.ts), so cards and hints show keys;
  the phone pictures force touch mode. Not this lane's code; needs a real phone.
- A loaded save shows no hints (unchanged rule), so a player who returns next day now misses more than before. Ask the owner or set `hintsWithSave`.

## Lead (25 Dec)
- main.ts lines applied. Touch: starting the game or closing a panel by finger asked for the pointer lock, which turned the glyphs to keys; fixed in Input.requestLock (`finger`). Upright phone: the card leaves the right edge free. Seen on the emulated phone, not a real one.
- Open, older than this seat: on an upright phone the welcome title, the home toast, the area name and the 'turn sideways' pill overlap in the first seconds.
