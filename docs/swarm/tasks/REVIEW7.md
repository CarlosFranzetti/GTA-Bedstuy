# REVIEW7: the change since round 36 (997cb191..HEAD)

Seat REVIEW7, Nadia Okafor. 28 Dec 2026. Status: DONE, not committed by this seat. Read in code and tests; one headless club run.

## Fixed (each with a test that failed first, except 3)
1. `friends.ts` `talk()`: Los always answered when both were in reach (outside COYOTTO, or passing the cart), so the shoot's
   pitch could go to the wrong man. The nearer one answers now.
2. `friendsShoot.ts`: a load or Reset from before the shoot, the same game day, did not offer it again. `take()` also drops a
   hand-back left over from the last shoot.
3. `friendsShoot.ts`: the photo on the cart's screens is freed when the cart is another one, not only when it is gone (no test).
4. `rocketStock.ts` `unwant`: a by-name body let go while its file was on the way stayed pinned for the session (leave the club
   fast and it happened).
5. Deleted the scripts that made the deleted pictures: `scripts/title-art-shots.mjs`, `title-art-grade.py`, `shots-plan.mjs`,
   `scripts/dev/posters/*` except `props.js` (still imported by `scripts/dev/loadart2/figure.html`).
   `docs/swarm/tasks/SCREENS.md` still describes the old folder.

## Shader programs on entering the club
Eight visits after three warm-up ones (medium, software drawing): 143 to 150. None of the new ones is the club crowd's. They are
new variants of street materials (brickRed, tarRoof, metalDark, window: point lights 13 to 16, the club's three) and of single
materials by flag bits. Bounded variants, as far as this run shows; not a leak of the room. Geometry 682 to 707, textures 438 to 457, not
broken down (the stock changes bodies meanwhile).

## Open (not fixed)
- `src/render/AoProxy.ts` AO half is still dead (REVIEW5 #3): `ao`, `cellBoxes[].ao`, the `ao.onBeforeRender`, mirrors, `AO_REACH`
  users. Needs the lead: `src/main.ts` calls `proxies.attachToPipeline(pipeline)` twice (about lines 553 and 588); tests
  `ao-people`, `tri-budget`, `scene-depth`, `gfx`, `culling-instancing` read it.
- Menu Reset keeps the crowd's grudges until a reload (REVIEW6).
- Reset or a load keeps the last shoot's photo on the cart's screens until the cart is put away.
- The print is one `localStorage` key for every save slot and both maps: it shows the latest shoot.
- Friends' realistic bodies stay pinned once met (as the cameo, REVIEW5 #4).
- `Credits.ts:223` asks for a painted picture in the single file too and drops it when missing (as before).
- `friends.ts` `holdHand` and the dev sheets' own arm solvers are near copies; not merged.

## Looked at, nothing found (by reading)
Stuck between cart and wall (the cart stops when the player is by its middle; not tried in the game). Shoot against sunset,
sleep, giving up, a load, New game, saving. Room leave on `abandon` and exit (guest, its body and the club crowd are removed).
Stored picture shown only as `data:image/`. No `innerHTML`, `fetch` or outside address added. Cart bodies under bullets and bricks.

## Not checked
Nothing seen or played on screen. No phone, no real graphics card. Police and arrest during the shoot: code read only.
