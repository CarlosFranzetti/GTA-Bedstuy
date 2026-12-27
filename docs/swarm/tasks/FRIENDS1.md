# FRIENDS1 (Nadia): Los Fiesta and Berserker Berkshire on the street (27 Dec)

Status: built and seen in the running game (27 Dec, about 21:55 UTC). Not committed by this seat, not heard, not played by hand.
The lead, 22:30 UTC: a slow line made Los appear in our old body after 30 s (seen in the first two pictures). Now both wait for their own body as long as it takes; pictures retaken.

Plan
- Switch `FRIENDS_ON` (hosted and native; `VITE_FRIENDS=0` leaves no trace). Files stay in `cameo/losfiesta`, `cameo/berserker`; vite's cameo plugin serves them.
- `src/game/npc/friends.ts` (who is where when: `losWhere(hour)`, `berserkerWhere(hour, day)`), `friendsCart.ts` (3 draws), `src/textures/painters/pedFriends.ts`.
- Small edits: cameoOn.ts, rocketNamed.ts, vite.config.ts, loader.ts, NpcLife.ts, TrafficSystem.ts (a body for the cart), Pedestrian.ts (`afterPose` for the pulling arm).
- Not touching `src/main.ts`.


## What is in
- Switch `FRIENDS_ON` (hosted and native; `VITE_FRIENDS=0`). `node scripts/dev/cameo-check.mjs` passes on four builds (exit 0).
- Los: walk 8 to 20 (east Throop, across Kosciuszko, DeKalb), outside Coyotto 20 to 2, by the Afterloft door 5 to 8 (not with McBibbims off), nowhere 2 to 5.
- Berserker: cart 10 to 17 on Monday, Wednesday, Saturday (by the game's day count, which restarts on Monday at every reload), else walks 9 to 20, Coyotto 20 to 1.
- Cart: 3 draws (2,560 triangles) plus shadows; towed at a fixed 1.04 m; racetrack on east Throop z 16 to 62. No cart on phones.
- Hold fields written for the four new index files.

## Measured (software box; the same frame with and without the two and the cart)
- low: +4 to +9 draws, +14k to +22k triangles. medium: +3 to +9 draws, +22k to +33k triangles.
- Two game minutes against the real street furniture: no jumps over 0.36 m in a quarter second, both rounds completed, cart stayed on x 8.5 to 9.9.
- Pictures: `docs/swarm/teams/sheets/friends-{los-day,coyotto,cart-1,cart-2,cart-3}.jpg` (`scripts/dev/friends-shoot.mjs`).

- Tests: `tests/unit/game/npc` 66 pass, `tests/unit/entities` 1650 pass and 5 skipped; tsc clean.

## Seams
- Interiors (next seat): `losWhere(hour)` returns a `Where`; add 'club' and 'shop'. Standing places are answered in `Friends.post()`. The street host only puts people on the map, so a room needs its own spawn (and `p.dodge`).
- FRIENDS3 (the shoot): `friends.book()` (out with the cart at any hour, unseen arrival), `goTo(point or points)` (false until he is there), `halt(on)`, `arrived`, `release()`, `cart.screen` (material of all screens: draw on `screen.map` or hang another texture). Not saved: a job must book again after a load. No cart on phones, so `goTo` is false there.
- `goTo` walks each leg straight (moved off solid things up to 1.2 m): give points that follow the pavement.

## Weak points
- Nobody is occluded by walls in the "can the player see him" test (view cone and 80 m only), as for McBibbims.
- A walking friend turns up only when his round brings him within 90 m: it can take a minute or two.
- The walk round is one fixed loop. The cart does not avoid other people (they are pushed aside, unhurt), and its own trail is not checked against trees, only the puller's line.
- The player driving on the pavement meets the cart as a very heavy object; not tried.
