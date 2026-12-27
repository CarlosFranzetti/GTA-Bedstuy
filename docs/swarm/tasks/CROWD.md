# CROWD (seat Delphine Okafor): people asking for change, and the bar COYOTTO (26 Dec 2026)

STATUS: built, seen in the running game (low tier, software drawing, real map). Switch `CROWD_ON` (`VITE_CROWD=1`, hosted / native), OFF.
Nothing deployed; the owner has seen nothing. Captions only.

## Files
- `src/game/npc/crowd/`: `crowd.ts` (director, lazy chunk), `crowdData.ts` (people, places, hours), `crowdFront.ts` (the front, 2 draws,
  1,196 triangles), `crowdLines.ts` (every line).
- Small hooks: `npc/loader.ts` (switch), `npc/NpcLife.ts`, `npc/props.ts` (cup, cigarette, milk crate, card), `entities/Pedestrian.ts`
  (`regular`, `gesturing`, `armPose`, `settle`), `TrafficSystem.cameoHost` (`limit`).
- `tests/unit/game/npc/crowd.test.ts` (11), `scripts/dev/crowd-shoot.mjs` (`--only bar,regulars,day`).

## The one line for `src/main.ts` (optional; the lead's)
The `traffic.npc?.host(...)` call: add `day: gameDay,` to the object. Without it the bar counts weekdays from Monday at every load.

## Where and when
| who | where (real map x, z) | hours |
|---|---|---|
| Dell, on a crate, cup and card | bodega door, DeKalb (58, -92) | 7 to 15 |
| Miss Verna, standing, card | the laundry, DeKalb (147, -92) | 10 to 18 |
| Rico, walks the kerb | DeKalb and Throop light (17, -75) | 8 to 11, 15 to 20 |
| June, cup | Ferrier Cross station stairs (-498, -503) | 6 to 10, 16 to 21 |
| Abernathy, on a crate | the church on Throop (10, 62) | 17 to 23 |
| COYOTTO | plain brick building, Throop east side at z 147 (lot 3017920001) | 19 to 3 |
| dog couple (Dez, Rafa) | Throop, z 44 to 76 | 10 to 18 |
| Otto; Noor | DeKalb | 11 to 17; 7 to 9.5 and 19 to 20 |

Outside the bar: 6 to 14 (phones 6), Thursday to Saturday fullest, never over three quarters of the tier's people limit at that hour
(six at least). Strangers out of view are removed to make room.

## Not done / weak
- A gamepad can talk but cannot give (keys 1, 2, 3 or a tap on the buttons only).
- The realistic bodies' clothes are their own: only colours change. "Better dressed" reads as suits, skirts, coats; no sequins, the
  fedora did not show on the body it was given. At night most colours read dark.
- Gifts are saved (inventory items `crowd-gave:<id>`); being hit is remembered for the session only.
- Not looked at: medium, high, a phone, a real graphics card, the give buttons (tested by presence and key press, not seen in a picture),
  people arriving and leaving in motion, the smoking and phone gestures close up.
- Couples hold hands by a fixed arm angle: close up the hands may overlap or miss by a little with unequal heights. No arm round a shoulder.
- June's stairs and Verna's laundry are far from where a game starts. No bus stop regular (the nearest stop is 886 m away).
