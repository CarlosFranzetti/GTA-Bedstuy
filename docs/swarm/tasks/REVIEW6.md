# REVIEW6: the change from 9b70dc35 to cefd254b

Seat REVIEW6, Imani Ferreira. 27 Dec 2026. Status: DONE. TrafficAgent and TRAFFIC3's work left out. Nothing run in the game.

## Fixed (each its own commit)
1. CROWD: money given while the game is stopped (switch off today, goes live with `VITE_CROWD`). `crowd.ts` key listener: 1, 2, 3 still
   gave with the pause menu or map open. Pad: B closes a menu, the first frame back saw B held and gave $1 (read from Gamepad.ts and
   Game.ts, proved with a test on the crowd, not with a real pad). Now: keys only while frames run (400 ms), B must be seen up first.
2. CROWD: `makeRoom` could take away somebody cast for a street job (they count as free). Now skips `npcOnJob`. Test fails without it.
3. Dead `LANES_ON` export removed from `roadnet/lanePaint.ts`.

## Open, by what a player would notice (not fixed)
- Menu Reset (not New game) keeps the crowd's grudges (`sore`) and driven-off list (`off`) in memory until a reload. `main.ts` onReset
  would need a `crowd.reset()`. Trivial; not worth a main.ts line unless Reset stays without a reload.
- CROWD on phones and low-lite: `bodyFor(..., insist)` calls `want`, which pins a body for the session, up to one per regular and day
  person beyond the tier's budget, never released (only painted bodies are `unwant`ed). Same kind as REVIEW5 #4 (the cameo, still so).
  Memory only; not measured. Fix if wanted: insist only when `most > PHONE_MOST`.
- HASIDIC bodies, once fetched, are kept for the session (by design, `tier.dressed` per sex).
- The litter's `moved` map keeps shoved items of plans dropped by the 900-plan clear. Tiny.
- The day of the week is not saved (`gameDay` is 0, Monday, after every reload): bags, busy bar nights and Sunday clothes restart.
  All three read the same number, so they agree with each other. Older than this range.
- REVIEW5 #3 (half of `AoProxy.ts` dead) is still so.

## Looked at, nothing found
- New game now always reloads and restores missions (REVIEW5 #1 fixed).
- Gifts: refused when the player is short; kept as inventory items; old saves have none; `Inventory.load` drops bad values.
- Crowd people are adults; objectors and passers exclude minors; anyone there can be hurt like anyone.
- Litter, bags, crowd and Sunday clothes use one day count. Switches: `VITE_CROWD`, lanes, DeKalb and the cameo flyer are gated as described
  (read, not built).
- No new outside request, no innerHTML with data, no email, key or phone number in added lines; no Exif header in added pictures.
- Sign fonts: seven OFL texts shipped and credited, renamed because of reserved names (name tables inside the files NOT opened: no tool).
  New bodies credited (Rocketbox, MIT).

## Reuse worth doing
1. One helper for "paint a canvas, repaint when fonts arrive, free after upload": crowdFront, waxFront, props, dekalbParts,
   landmarks/signs, mixeduse. About 60 lines; medium risk (phone canvas release timing).
2. `deli.ts` `flyer` and `waxFront.ts` `fly` paint the same gig flyers with the words typed twice. Small; low risk.
3. `scripts/rocketbox-hasidic*.mjs`, `-mcbibbims`, `-couture` each carry their own vector, noise, hull, swatch and bleed helpers. One
   `rocketbox-kit.mjs`, about 250 lines less; medium (re-bake and compare files byte for byte).

Over 1,000 lines and grown: mixeduse 1459 to 1630, Pedestrian 1335 to 1419, TrafficSystem 934 to 1042; main, Weather, signage barely.

## Not looked at
The baked glb files and `rocketbox-*` scripts beyond names, `signKinds.ts`, `litterArt.ts`, `litterPlan.ts`, facadeKit geometry,
`rocketPinch`/`rocketHands` changes, `deli.ts` beyond its head, `lanePaint` geometry, the tests of other seats. Nothing on screen.
