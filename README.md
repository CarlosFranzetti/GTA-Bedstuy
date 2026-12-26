<p align="center">
  <img src="docs/brand/readme-header.png" alt="GTA Bed-Stuy: a fan tribute set in Bedford-Stuyvesant, Brooklyn" width="100%">
</p>

# GTA Bed-Stuy

GTA Bed-Stuy is a free, non-commercial fan tribute: an open-world, third-person driving and walking game set in
Bedford-Stuyvesant, Brooklyn. You walk the streets, drive, fight a little, take jobs from people on the block, go into
shops, listen to the car radio, and get chased by the police. It runs in a web browser (Three.js, Vite, TypeScript) and as desktop apps.
Most of it is generated in code: the streets, the buildings, the cars, the textures and the sound. The realistic people on
computers are open Microsoft Rocketbox avatars, rebuilt for the game.
It is not affiliated with Rockstar Games or Take-Two Interactive (see the disclaimer at the end).

## Play it

**https://gta-bedstuy.vercel.app**

| Where | What to expect |
|---|---|
| Desktop browser | The main way to play. Needs WebGL 2. The game picks a quality tier from your graphics card. The owner has played it in Chrome on a Mac. |
| Phone browser | Starts on a reduced "phone" tier with on-screen controls. It works but it is rough, and a pass on phones is in progress. It has not been tested on a real iPhone by the studio yet. |
| Mac (Apple Silicon) and Windows apps | **No public release exists yet.** The owner has to run [the native workflow](https://github.com/CarlosFranzetti/GTA-Bedstuy/actions/workflows/native.yml) by hand with a release tag to publish one on [the Releases page](https://github.com/CarlosFranzetti/GTA-Bedstuy/releases) (a tag push from the studio's machine is refused). Until then each build is under "Artifacts" on a green run of the workflow (needs a GitHub login). A draft release on that page was not made by the studio and is not published. Electron builds, unsigned, so the first start needs an "Open anyway" step: [docs/NATIVE.md](docs/NATIVE.md). An app only gets the game and audio fixes made after its build, so an old download does not have them. The studio has not run the apps on real hardware. |
| Radio page | [gta-bedstuy.vercel.app/radio](https://gta-bedstuy.vercel.app/radio/): the car radio without the game, drawn as a boombox on a stoop and laid out for phones first (the SoundCloud player, the status and the caption fit on the first phone screen). Every station (SoundCloud DJ mixes in SoundCloud's own player, live streams, the two talk stations), the announcer naming the DJ, captions with a PARODY tag where a host is a parody, and a log. Only WBSY Talk's voice is analysed for the visualiser; the rest is labelled simulated. Hosted site only. On 27 Nov every station on the dial of that day showed "On air" in a phone-sized browser; nobody at the studio has heard it, and it has not been tried on a real iPhone. |

On the title screen press Space (or Enter, tap the screen, click the prompt, or press A or Start on a gamepad).

### State on 26 Dec 2026

Two words are used below. **Live** is on the site today (round 25, deployed about 09:34 UTC on 26 Dec). **Being released** is
finished enough to be on the way, in the repository's session branch, but not yet on the live site. Every check was made in
a headless browser on a machine that draws in software. Nobody at the studio has heard the game, played it with hands, or
run it on a real phone or graphics card.

Live:

- The radio moves on by itself: a station counts as playing only when its sound moves, a dead mix is retried and swapped,
  then the dial goes to the next station with a line on screen. About five seconds of music come before the announcer.
- Talk show music: themes, stings and effects on the talk shows (`?showmusic=0` turns it off).
- A cleaner street: sidewalk, the wall by the home door, window glass, window fans and shadows under people's feet.
- A short opening scene and two mission scenes (skippable, and a switch in Settings), a phone with six apps, and several
  places to walk into on the real map (two DeKalb shops, DeKale Market, a Brazilian place, a laundry, a kitchen, a church,
  a school lobby and gym, an apartment house with its roof and yard).
- The frame rate is limited to 60 a second by default (Settings).

Being released:

- **Realistic people on computers** (the low, medium and high tiers). Settings, Game, **"People: New / Classic"** switches
  between them and the older drawn ones; a change takes effect at the next start. Phones keep the older people.
  `?rocket=1` or `?rocket=0` forces it for one page.
- **Street life and street jobs** on the hosted build: people with things to do, and jobs offered on the street, with lines
  shown as captions (nothing is recorded). `?npclife=0` turns it off. A ten-minute browser play test never finished.
- **Six new shops on DeKalb** to walk into, where you can try on and buy clothes.
- **Throop Avenue as it is today**, between Pulaski and DeKalb and at the crossing.
- **Painted loading pictures** (renders painted over): the first two, Pedro and Lana.

The single-file build keeps the older people and has no street life.

## Controls

These come from `src/core/ControlsHelp.ts`, `src/core/Input.ts`, `src/core/Gamepad.ts`, `src/ui/TouchControls.ts` and the
pause menu's Controls tab (`src/ui/Menu.ts`). The touch layout was reworked after this table was written (a stick under your
thumb on the left, GAS, BRAKE and HAND buttons in a car) and the touch column has not been re-checked line by line.

The layout follows GTA V on PC (keys and pad) with GTA IV where the two agree: if you know either, your hands are already
in the right place. Bindings are conventions only; nothing is taken from any game. Every keyboard key can be changed in the
pause menu, Controls tab (click a key, press the new one; Backspace clears; Reset to defaults). The pad column shows Xbox
names; a PlayStation pad shows Cross, Circle, Square, Triangle, L1, R1, L2, R2. The sources and how sure each row is are in
`docs/swarm/tasks/CONTROLS.md`.

| Action | Keyboard and mouse | Gamepad | Touch |
|---|---|---|---|
| Move, steer | W A S D | Left stick | Left stick |
| Look | Mouse | Right stick | Drag on the right side |
| Sprint on foot (the default is a jog) | Left Shift | A, hold | RUN |
| Walk slowly | Hold Alt, or toggle Caps Lock | L3 toggles; or half-tilt the left stick | Half-push the stick |
| Jump | Space | X | JUMP |
| Throttle, brake and reverse in a car | W, S | RT, LT | Left stick, BRAKE |
| Handbrake (car) | Space | RB | HAND |
| Punch, throw or shoot (on foot, by the item in hand) | Left click or G | RT | ACT |
| Aim, take cover (reserved, no function yet) | Right click, Q | LT, RB | |
| Next, previous item in hand | Tab or wheel down, wheel up | LB or d-pad right, d-pad left | Tap the item icon |
| Enter or exit a vehicle | F | Y | CAR |
| Camera view (tap twice to swap the last two; in a car: near, middle, far, bumper, cinematic) | V | View or Select | VIEW |
| First-person look on foot, look left, look right (Classic camera; keys not remappable yet) | Hold T, hold [ , hold ] | | |
| Swap over-the-shoulder side | B | RB on foot | |
| Look behind | Hold C | R3 | LOOK |
| Horn (car) | G, hold | L3, hold | HORN |
| Radio next, previous (car) | . and , or wheel | d-pad right, left | RADIO |
| Phone | Up arrow or middle click | D-pad up | PHONE |
| Map | M | Start, then the Map tab | MAP |
| Point at HOME or WAX DELI | N | | Tap the Offer or Nav chip |
| Full screen | Alt+Enter | | |
| Pause menu (opens on the map) | Esc | Start | II |

There is no action button in a car yet. Left Ctrl (stealth in GTA V) is bound to Walk only while the page is in full screen
with the browser's Keyboard Lock active, because Ctrl+W closes a browser tab otherwise. Mission prompts that say R retry
or X abandon use those keys too.

## What is in the game

- **Maps.** The main map is the real Bedford-Stuyvesant street map (hosted site and desktop apps): streets from the city's
  street centrelines, buildings from its tax lots, about 15 km2 with traffic, pedestrians, police, missions and saving.
  The older stylised grid of named streets (sixteen in `src/world/data/bedstuy.json`, centred on Throop Ave and Kosciuszko St)
  is still there: add `?map=grid` (or pick "Map" in Settings), and it is the only map in the single-file build, which carries
  no real-street code or data. Phones open the grid unless the address says `?map=real`, until the real map has been tried on a real
  iPhone (it is heavier in memory). Each map keeps its own save slots; a first visit to the real map with only grid saves starts
  fresh and brings the cash, records and look along.
- **People.** On computers (live since 26 Dec 11:02 UTC) the people are realistic open avatars (Microsoft Rocketbox): 39 bodies, each
  dealt with its own colours, build, hats and glasses, moving with our own walking and running motion. On phones, in the
  single-file build and in "Classic" they are the older ones, built from open MakeHuman data with their own clothes, hair,
  hats and bags.
- **Vehicles.** The source defines 37 vehicle types (`VEHICLE_SPECS` in `src/entities/Vehicle.ts`): sedans, SUVs, vans,
  pickups, a bus, box, garbage and ice-cream trucks, taxis, police cars, an ambulance, a limo, sports and electric cars.
- **Traffic, police and fighting.** Cars obey signals on the grid map. Crimes raise a wanted level of up to three stars
  and patrol cops chase you; a bust sends you to a station house. On foot the action button punches, or swings a bat or pipe,
  throws a bottle or brick, or fires a pistol or shotgun once you have picked one up. Anyone adult on the street can be hit;
  there is blood (it can be switched off in Settings) and people go down hurt or knocked out. Children and teenagers are
  never hurt: they run. There is no dismemberment and no gore beyond blood.
- **Missions and story.** Jobs are offered at gold markers on the street. There are three openers (Bodega Run,
  Laundromat Getaway, Block Party), a three-act story called "Air Rights" ([docs/reference/STORY.md](docs/reference/STORY.md)),
  a DJ chain, and optional side jobs. A phone with messages, contacts, goals, a map and settings sits in the game.
- **Radio.** A dial of 15 stations: SoundCloud sets played through SoundCloud's own player, live public radio streams,
  and a scripted talk show, WBSY Talk. Nothing is bundled. DJs and hosts speak with synthesized voices.
  The talk shows have their own themes and effects. If a station will not play, the dial moves on.
  See [docs/RADIO.md](docs/RADIO.md).
- **Places to go in.** HOME, the WAX DELI record shop, the AFTERSLOTH club (open at night, once a mission unlocks it) with
  DJ decks you can play, and on the real map the DeKalb shops and the other rooms listed above (six more clothes and goods
  shops are live since 26 Dec 11:02 UTC). An elevated train line you can ride.
- **Weather, day and night.** A day and night cycle. Eight weather kinds on a seeded forecast (clear, partly cloudy,
  overcast, light rain, heavy rain, thunderstorm, fog, windy).
- **Saves and settings.** Saves and settings are kept in your browser (or the app's profile folder).

## Quality settings and URL parameters

There are four tiers: `phone`, `low`, `medium` and `high` (`src/render/QualityTier.ts`). Each has a triangle and draw-call
budget: phone 300,000 and 150, low 500,000 and 220, medium 1,200,000 and 320, high 2,000,000 and 450. The phone tier draws
at a reduced size (the cap is being changed by the phone work in development, see `src/render/QualityTier.ts`), loads no
normal or roughness maps, and keeps a short view distance hidden by fog. The `low` tier does
not yet meet its draw-call budget. Without a parameter the game picks a tier from the graphics card and may step down
once if the frame rate stays low. The pause menu, Settings, has finer controls (resolution, shadows, draw distance,
crowd and traffic density, anti-aliasing, bloom and more).

| Parameter | Effect |
|---|---|
| `?q=phone`, `?q=low`, `?q=medium`, `?q=high` | Start on that tier and never step down on your own. |
| `?q=ultra` | Hosted builds only: `high` with 16x anisotropic filtering. |
| `?map=grid` (or `?map=classic`) | Hosted and desktop-app builds: the older stylised grid map instead of the real streets (the default there). The single-file build is always the grid. |
| `?debug=gfx` | A panel with the graphics card, tier and passes, switches to turn effects off, and a Copy report button. Used for bug reports ([docs/PLATFORM-CHECK.md](docs/PLATFORM-CHECK.md)). |
| `?debug=mem` | A memory overlay with a Copy button, for phone testing. |
| `?debug=perf` | The last stops and how long each took, with a Copy button. |
| `?rocket=1`, `?rocket=0` | Hosted builds: force realistic people on or off (live since 26 Dec 11:02 UTC). |
| `?npclife=0`, `?npclife=1` | Hosted builds: street life off or on (live since 26 Dec 11:02 UTC). |
| `?showmusic=0` | No talk show music. |
| `?perf=0` | Keep the chosen tier; no automatic step-down. |
| `?lod=0`, `?proxies=0` | Measurement switches: full-detail cars everywhere, full shadow scenes. |

## Run it yourself

You need Node 20.19 or newer (`engines` in `package.json`; the CI builds use Node 22).

```
npm install
npm run dev            # dev server, open the printed URL
npm run typecheck      # tsc --noEmit
npm test               # vitest, the whole suite (see below)
```

- **Single-file build:** `npm run build` writes one self-contained `dist/index.html` (budget 12 MB). `npm run artifact`
  also writes `dist/artifact.html`. It has no real-map code or data.
- **Hosted build** (what Vercel serves): `npm run build:hosted` writes `dist-hosted/` with hashed asset files.
  Vercel runs `VITE_HOSTED=1 npm run build`. `npm run build:all` builds both and checks their sizes, and
  `npm run smoke:hosted` loads the hosted build headless. To look at it: `npx vite preview --outDir dist-hosted --port 4307`.
- **Tests:** the whole suite at once is heavy. Run one folder at a time:
  `npx vitest run tests/unit/entities --maxWorkers=1`. `npm run test:e2e` is a browser smoke test and needs Playwright and
  Chromium, which are not in `package.json`.
- **Desktop apps:** `npm run native:install`, then `npm run native:dev`, `npm run native:build:mac` or
  `npm run native:build:win`. Details in [docs/NATIVE.md](docs/NATIVE.md).

More for contributors: [CONTRIBUTING.md](CONTRIBUTING.md).

## Map of the repository

| Path | What is there |
|---|---|
| `src/main.ts` | Assembly and the frame loop. Only the project lead edits it. |
| `src/core`, `src/physics` | Input, camera, events, math; the flat 2D physics world. |
| `src/world` | The grid map, building and street generators, and `roadnet/` for the real-street map. |
| `src/entities` | Player, pedestrians, vehicles, traffic and police agents; `models/` builds people and cars; `anim/` holds motion. |
| `src/textures`, `src/render` | Procedural texture painters and materials; the render pipeline, quality tiers, culling. |
| `src/game`, `src/audio`, `src/ui` | Missions, traffic, police, weather, combat; mixer, vehicles, voices, radio; HUD, menus, map, phone. |
| `public/` | Fonts, title pictures, voice banks, animation pack, real-map data tiles, the link-in-bio page. |
| `native/` | The Electron shell for the Mac and Windows apps. |
| `tests/`, `scripts/`, `playtests/` | Unit and browser tests; build, data-import and render scripts; playtest reports. |
| `docs/` | All documentation, indexed in [docs/README.md](docs/README.md). `MEMORY.md` at the root is the standing project memory. |

## How it is made

The world, people, cars, textures and sound are generated by code from small data files. Third-party material is limited to
open sources, each recorded with its licence in [docs/CREDITS.md](docs/CREDITS.md): CC0 texture sets (ambientCG, Poly
Haven), the CC0 MakeHuman base-mesh data, the Microsoft Rocketbox avatars (MIT), CC0 sound effects from Freesound, a few
CC BY music tracks and car models with their credits, captured motion from the CMU Graphics Lab database, Anton and Barlow fonts under
the SIL Open Font Licence, and neural voices (Kokoro, Apache-2.0) rendered ahead of time into the voice pack. Map data is
NYC Open Data (street centrelines, MapPLUTO tax lots, building footprints, signals, street furniture), plus wall colours
read from openly licensed street photos (Wikimedia Commons, KartaView). No Google Maps or Street View data is used. Real
places appear under invented names.

## Rules for contributors

The owner's standing rules are in [MEMORY.md](MEMORY.md). The short version:

- No assets, fonts, logos, sounds or traced art from any game. GTA is a style reference only.
- Open data and CC0, CC-BY or CC-BY-SA assets only, each recorded in `docs/CREDITS.md`. No Google Maps or Street View.
- Shops, brands and liveries are parodies with invented names. No lettering or logos on clothes.
- Blood and weapons are in (the owner's call of 22 Nov); no dismemberment and no gore beyond blood.
- Keep `src/` compiling (`npx tsc --noEmit`). Only the lead edits `src/main.ts`. Never `git stash`.
- A commit message containing "work in progress" is not deployed; a plain message deploys to production.
- Say what is verified and what is not. Never quote frame rates measured on a software renderer.

## Credits

Created and directed by Carlos Franzetti. The studio staff credited in the game and in
[docs/CREDITS.md](docs/CREDITS.md) are AI agents working under his direction.

## Privacy

The live site counts page views with Vercel Web Analytics. It sets no cookies and the game stores nothing about you on a
server: saves and settings stay in your browser. The single-file build and the desktop apps count nothing.

## Disclaimer

This is a fan tribute, not affiliated with, endorsed by, or connected to Rockstar Games or Take-Two Interactive.
"Grand Theft Auto" and "GTA" are their trademarks. This project uses none of their assets, code, music, characters or
logos. Every business name in the game is an invented parody of a type of business, not of any real shop or person.

## Licence

There is no licence file in the repository yet, so no reuse rights are granted for the project's own code and art. Third-party
assets keep the licences listed in [docs/CREDITS.md](docs/CREDITS.md).
