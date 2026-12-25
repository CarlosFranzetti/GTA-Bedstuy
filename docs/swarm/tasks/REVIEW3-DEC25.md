# REVIEW3-DEC25: code, security and tidy-up, rounds 10 to 19

Seat REVIEW3, Nadia Okafor. Range `6e0e35ef..04acfc4e`. Status: DONE. Nothing seen in the running game: tsc and tests only.
No security fault found: the one new URL switch (`?keepcpu`) only picks what stays in memory; nothing from the address or
storage reaches HTML or code in the new lines. `vercel.json` only stops previews from `claude/*`. No native, workflow,
permission or package change in the range.

## Found and fixed (most serious first)
1. Map switch in Settings saved from inside a room or on the Arms roof (`src/ui/Menu.ts`, forced `canSave` true). The roof
   place is inside the building's solid footprint, a room's is 3 km off the map. Now follows `canSave`. Test: `ui/map-switch`.
2. Sparrowhawk's two rooms share one door and were not on NightBounce's skip list, so the school door got two bounce lights
   (`src/render/NightBounce.ts`). Now every room with its own builder is skipped. Test: `render/nightbounce`.
3. On the Arms roof, signal heads and outer-ring lamps stopped following (`realWorld.update` returned early). Streaming
   still stops; lamps and heads do not. Test: `world/realworld`.
4. `Cutscenes.play`: a throwing first shot left input shut and the player out of physics. Now ends the scene. Test: `game/cutscene`.
5. Mod loader: a .dff naming one part many times had no running triangle total. `buildDff` now refuses past twice the
   tier's limit (twice, so wheel copies of an honest car fit). Test: `mods/convert`.
6. `release-check.sh`: new step "no build variables" (greps both builds for `VITE_VERCEL`, with a stand-in variable set).
   Checked: script parses, a hosted build has no hit. Not checked: that it fires on a real leak.
7. Removed unused `CarWarm.stepSlow` / `CAR_WARM_PLAY_EVERY` and the one test of them.

## Already fixed before this review
REVIEW-DEC25 findings 1, 2, 3 (wheel sets, door cards, shells dropped under a far camera).

## Left for the lead
- `main.ts`: the clock-forward code is copied (lines below).
- Web headers (none set): add `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` in
  `vercel.json`; leave CSP for a separate, tested job.
- `native/` npm audit and Electron fuses, `GTA_SMOKE`: not re-run; do them together with a native build to check.
- Rooms are built once and never freed (all visited rooms and their people stay for the session). Not measured; measure
  before changing.
- A parked car removed half built leaves an unused cache entry (DEC25 finding 4). Three steps wide; leave.
- Suspicion: a mission scene that starts while the player is in a room plays on a street that is not streaming.
- Design, not a fault: the church pew heals for free as often as you like; waiting spots move the clock without limit.

## Lead's check (25 Dec)
- Finding 1 taken further: `Interiors.doorway` names the spot outside the current door, and `getPose` in `main.ts` stores it, so autosave, manual saves, the map switch and closing the page all save in rooms and on the roof. Played in the hosted build with `scripts/dev/save-indoors.mjs`: before, the player came back at home (money was kept, the inventory saves itself); now at the door.
- The build-variable step was tried on a planted leak: exit 1; without one: exit 0.
- `advanceClock` tidy-up in `main.ts` not applied.
