# Menus, maps, wheels and browser limits (RESEARCH2, 24 Dec 2026)

For the MENUS seat. Behaviour and conventions only; copy no art, icons, fonts, text or code from any game.
Marks: [read] I opened the page; [search] only a search-result summary of the page; [guess] my own judgement; [code] read in our tree.

## 1. How the GTA menus flow

| Thing | What happens | Source |
|---|---|---|
| IV phone | D-pad up opens it; A confirms, B backs out; the game is NOT paused | [search] https://www.gamepressure.com/grandtheftautoiv/basics-part-2/zc12de , https://strategywiki.org/wiki/Grand_Theft_Auto_IV/Controls |
| IV pause and waypoint | Start pauses; choose Map, press A to drop a waypoint | [search] https://media.rockstargames.com/rockstargames-newsite/img/manuals/en_uk/GTAIV_360_MANUAL_CRED18_ENG.pdf |
| V weapon wheel | Hold a shoulder button (PC: Tab), point with the stick or mouse; taps cycle within one class | [search] https://www.gta.wiki/w/Controls_for_GTA_V |
| V radio wheel | Hold D-pad left (PC: Q), point to a station | [search] https://www.gtaboom.com/gta-5-pc-keyboard-controls-guide/ |
| V wheels slow time | A mod exists to turn that slowdown off | [search] https://cs.gta5-mods.com/scripts/no-radio-weapon-wheel-slowdown |
| VI pause menu | Guides describe Map, Game, Store, Help, Photo Studio, Settings, with chapter and mission shown and "retry checkpoint / restart" | [search] fan guide https://wikily.gg/gta-6/controls/menus-and-hud |
| VI phone and radio | Phone does not pause the world; radio: hold D-pad left for the wheel, tap to step, double tap for off | [search] fan guides https://thegameswiki.com/gta6/wiki/controls , https://allthings.how/gta-6-how-the-weapon-wheel-and-inventory-work/ |

I found NO Rockstar page that shows VI's menus. Treat the VI rows as fan reports.

**Praise and complaints**
- V's map is slow to reach: pause, wait for it to load, press again. Players want one key to the map. [search] https://kotaku.com/two-important-things-gta-v-is-still-getting-wrong-1405642943
- GTA Online splits functions over three menus (system menu, interaction menu, phone). [search] https://www.pcgamer.com/uk/gta-online-makes-half-a-billion-dollars-a-year-even-though-its-a-hot-mess/
- VI's UI is called plain and bland by some players. [search] https://kotaku.com/fans-online-are-debating-if-gta-6s-ui-is-too-simple-and-boring-looks-undercooked-2000729307
- VI: browsing the phone while driving is a talked-about hazard. [search] https://www.scufgaming.com/gaming/games/grand-theft-auto/texting-while-driving-mechanic-explained-why-its-blowing-up-online/
- I found no solid published praise or numbers for menu timing, menu sound or focus behaviour in any GTA.

## 2. What we have, and what to build [code]

Have: tabs Map, Missions, Stats, Settings, Controls, Save, Radio; Q/E and LB/RB; blurred backdrop; `PanelManager` owns Esc.
Missing: **the menu makes no sound**. `AudioSystem.playUi('tick'|'ok'|'back')` exists and nothing in `src/ui` or `main.ts` calls it.

Rules to build to ([guess] unless noted; conventions, not measured from any game):
- Pause in one press, input live on the same frame; open animation 120 to 180 ms, never blocking input.
- M (pad: a direct button) goes straight to the big map; the same button closes it. One press to drop or clear a waypoint.
- Focus: each tab remembers its last row. Back goes up exactly one level; Start/Esc-at-top resumes.
- Held direction repeats: first after about 350 ms, then every 90 ms.
- Sound: tick on move, ok on accept, back on back, none on mouse hover spam (one tick per row change).
- Footer always shows the buttons for the device used last (pad, keys, touch).
- Mouse: hover moves focus, click accepts, right click backs, wheel scrolls. Touch: targets at least 44 px, swipe tabs, a visible Back.
- Radio and weapons: hold opens a wheel, direction selects, release confirms; tap = next; slow the world to about 0.2 while open.
  Touch: press and hold, drag to the slice, lift.
- Phone (later): small, lower corner, world keeps running, D-pad driven.

## 3. Platform facts

**Fullscreen**
- Needs a recent user action (click, tap, key); the promise rejects otherwise. `navigationUI: 'hide'` asks to hide browser bars. [read] https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen
  So "start in fullscreen" can only mean: at the first press on the title screen.
- iPhone Safari: no element fullscreen for a canvas or div, only video. WebKit bug opened March 2026, closed as duplicate of the old request 206854. [read] https://bugs.webkit.org/show_bug.cgi?id=310661
- iPad Safari does support element fullscreen (same bug). caniuse marks all iOS Safari "partial" through 27.3. [read] https://caniuse.com/fullscreen
- Safari 27.3 (14 Dec 2026): fixed `requestFullscreen()` not consuming user activation, so do not expect one press to pay for two calls that each need one. I saw no line adding iPhone fullscreen. [read, searched the page text] https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes
- Android Chrome: element fullscreen works (general knowledge, [guess] until tried on a phone). `screen.orientation.lock` usually needs fullscreen first and is not available everywhere. [read] https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock

**Home-screen app**
- iOS/iPadOS honour only `display: standalone` (not `fullscreen`). `black-translucent` status bar lets the page draw under it. [read] https://web.dev/learn/pwa/enhancements
- Since iOS 26 a site added to the Home Screen opens as a web app by default (no Safari bars). [search] https://heise.de/-10749652
- Android: manifest `fullscreen` hides status and navigation bars. [search] https://bugs.webkit.org/show_bug.cgi?id=280181
- [code] Our manifest already says `fullscreen` then `standalone`; `src/ui/Fullscreen.ts` already asks with `navigationUI: 'hide'`. On iPhone the only real route is an "Add to Home Screen" card on the title screen.

**Pointer lock and Esc**
- Lock needs a user action; Esc always frees it; after that a new user action is needed. `unadjustedMovement` gives raw mouse and can reject with NotSupportedError: retry without. [read] https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API
- Keyboard Lock (Chrome and Edge only, only in fullscreen) can capture Esc so it pauses instead of leaving fullscreen; a 2 s hold still exits. [search] https://developer.chrome.com/blog/better-full-screen-mode . Chrome 130+ may ask permission [search, verify].

**Auto-detecting graphics**
- The GPU name can be hidden or generic: Safari says "Apple GPU"; Firefox can sanitise or block it. [search] https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_debug_renderer_info
- `deviceMemory`: rounded, clamped, not in all browsers, non-standard. [read] https://developer.mozilla.org/en-US/docs/Web/API/Navigator/deviceMemory
- `hardwareConcurrency`: may be under-reported. [read] https://developer.mozilla.org/en-US/docs/Web/API/Navigator/hardwareConcurrency
- The `detect-gpu` library is a LOOKUP of the GPU name in stored gfxbench scores (fetched from a CDN by default), not a live test. Not worth adding. [read] https://github.com/pmndrs/detect-gpu
- [code] We already classify (`src/render/GpuProfile.ts`) and have "Auto Detect Settings" that steps down when slow. Keep it. Add: measure frame time over about 5 s of real play; step down early, allow one step up if well under budget; save the result per GPU string; never change while the player is in the menu.

## 4. Proposal: one graphics page, eight settings

Today the page lists about 18 rows [code]. Show these eight; keep the rest behind "Advanced" or drive them from the preset. All values [guess] except today's presets.

| # | Setting | Choices | Drives | Phone default | Native default |
|---|---|---|---|---|---|
| 1 | Quality | Auto, Phone, Low, Medium, High | preset, textures, effects | Auto | Auto |
| 2 | Draw distance | slider 50 to 150 % | today's `drawDistance` 0.5..1.5, plus tree range | 100 % | 100 to 125 % |
| 3 | Resolution | 50 to 100 % | `resolution` (native pixel ratio only in Advanced) | 100 % of tier | 100 % |
| 4 | Shadows | Off, Simple, Full | `shadows` | Simple | Full |
| 5 | Street life | Quiet, Normal, Busy | `crowd` and `traffic` together | Quiet | Normal |
| 6 | Effects | Off, On | bloom, ambient occlusion, depth of field, vignette, grain (one switch) | On (bloom only) | On |
| 7 | Smoothing | Off, SMAA | `aa` (owner: off by default) | Off (hidden) | Off |
| 8 | Screen | Windowed, Full screen | `windowmode` (hidden where unsupported) | n/a | Full screen |

Field of view and "show FPS" go to Game settings; FPS cap goes to Advanced. Draw distance must not outrun the fog, and a memory cap should clamp it on phones.
