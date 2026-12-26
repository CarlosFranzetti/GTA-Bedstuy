# CULL (seat Rosa Lindqvist), 26 Dec 2026: what could go

STATUS: finished, report only. Nothing deleted or changed except this file (and the start line in the transcript).
Base: `7b37ab87` (merge of `claude/laughing-volta-47hi3v`). No builds, renders or tests run; sizes are file bytes on disk.

Searches: import graph over `src tests scripts native` plus `vite.config.ts` and the html entries, with the `@/` alias,
dynamic `import()` and `new URL()`; a script of my own (not in the repository). Then `grep` for string paths and
`import.meta.glob`. A name search cannot see a name built at run time: items so marked are guesses.
Removing a file from the tree does NOT shrink the clone: `.git` packs are 428.57 MiB and keep history.
`docs/`, `tests/`, `scripts/` are not deployed (`.vercelignore`), so culling them helps the repository only.

## Ranked: what I would do first

| # | What | Bytes | Risk | Suggestion |
|---|---|---|---|---|
| 1 | Fix what players see (section 6) | n/a | low | do first: "gold" is there, not in bytes |
| 2 | Old sheets in `docs/swarm/teams/sheets/` | 142.3 MB total, 94.6 MB in closed topics | low | drop closed topics, keep newest sheet of each |
| 3 | Rocketbox people shipped but never loaded (`public/rocket/`) | 4,755,582 | none now | FINISH (owner's new bible): wire `maybeEnableRocket` |
| 4 | `src/assets/open/` used by nothing | 4,858,800 | low | drop, or finish if the new car hunt does not replace it |
| 5 | Unused cc0 texture sets | about 11.8 MB | low (brushed_chrome, car_paint_flake, tyre_rubber) | drop those three: 9,007,611 |
| 6 | Identical copies in docs (theme mp3, body5/6, radiolook) | 13.6 MB over 42 groups repo-wide | low | keep one of each |
| 7 | Mod loader: built, tested, not reachable | 93,263 + 15,790 src | n/a | FINISH (owner asked for it) or drop |
| 8 | `src/audio/titleThemeV2.ts` and its test and render script | 30,182 | low | drop |
| 9 | Opt-in glTF people and cars (`character*.glb`, `vehicle-*.glb`, `entities/models/gltf/`) | 1,828,983 + 56,935 | medium (tests, `main.ts`, CarLod use the module) | drop the glb files and opt-in path, Rocketbox replaces it |
| 10 | Old title shots `public/art/shot-*.webp` | 550,560 (5 files) | low | keep `shot-avenue` (Credits), drop 4 |

## 1. Dead code

Files nothing in `src` imports (proof: import graph; also `grep` for the name):

| File | Bytes | Who does import it | Suggestion |
|---|---|---|---|
| `src/entities/models/pedFit.ts` | 3,015 | nobody (its own header says `pedMesh.ts` keeps a copy) | delete; risk none seen |
| `src/audio/titleThemeV2.ts` | 30,182 | `tests/unit/audio/title-theme-v2.test.ts`, `scripts/dev/theme-render.mjs` | delete with both; the recorded track A replaced it |
| `src/audio/voice/PedVoice.ts` | 5,320 | `tests/unit/game/ped-social.test.ts` only | superseded by `voice/peds/BarkDirector`; edit that test, keep PedSocial's part |
| `src/audio/voice/voices.ts` | 541 | three content tests | low value, leave |
| `src/assets/open/manifest.ts` | 18,353 | `open-assets` test and build scripts | see section 3 |
| `src/world/roadnet/furnitureData.ts` | 3,147 | its own test | guess: superseded; check `propsReal` before deleting |
| `src/world/data/geo.ts`, `src/world/roadnet/build.ts` | 61,086 | import scripts and tests | KEEP (data tools that live in `src/`; could move to `scripts/`) |
| `src/game/story/cast/host.ts` | 1,822 | nobody | belongs to story, section 2 |
| `src/mods/boot.ts` | 2,115 | nobody | mods, section 2 |
| `src/entities/rocketSwitch.ts` | 1,025 | nobody YET | keep: waiting for the lead's two lines (`docs/swarm/tasks/ROCKET.md`) |

Exports whose name appears in no other file and only once in their own: 77. Examples: `Combat.ts`
`SHOUT_RADIUS`, `GUNSHOT_FLEE_RADIUS`, `GUNSHOT_SHOUT_RADIUS`; `LensFlare.ts` `makeHexTexture`, `makeRainbowTexture`;
`painters/vehicle.ts` `carPaintDirtPainter`, `carPaintRoughnessPainter`; `carBodies.ts` `STYLES_OLD_SIZES`;
`pedWardrobe.ts` `getWardrobeSeason`, `isWardrobeWet`, `seasonForWeather`. Full list at the end. Small value, low
risk, but `tsc` must be run after. Some may be kept on purpose as hooks.

## 2. Features switched off or not wired

| Feature | Switch | Size | What it still needs | Suggestion |
|---|---|---|---|---|
| Rocketbox people | `?rocket=1`, not called by `main.ts` | 4.75 MB public + 7 kB | two lines in `main.ts`, eyelash alpha, seen in game, more people | FINISH |
| Facade kit (real buildings) | `FACADE_KIT_ON = false` (`landmarks/facadeKit/runs.ts`) | 33.8 kB | real lot records, pictures, his yes | FINISH (matches his street list) |
| Street life | `VITE_NPCLIFE` | 73 kB | `main.ts` lines, owner sees pictures; he gave the go-ahead after samples | FINISH |
| Venues | `VITE_VENUES` | 45.8 kB `world/venues` | seen in the running game; rooms built since 25 Dec (`interiors/shops`) overlap (guess) | decide: move bars/club/gym onto the shop kit, then drop `world/venues` |
| Pedro Act 1 | `VITE_PEDRO` | 214.7 kB `game/story` + 35.9 kB `ui/story` | flyer key, rack UI, bridge lines, hosted-only gate (single file was 11,852 bytes over), rewrite after his notes | FINISH after the rewrite; do not delete |
| Story cast / switching | unreachable | about 50 kB `game/story/cast` | still has the five placeholder names | finish with Pedro or drop |
| Mod loader | nothing calls `startMods` | 93 kB `src/mods` + 15.8 kB panel + 50.6 kB tests | `main.ts` lines, texture parser check, a menu entry | ask him: FINISH or drop |
| Overheard barks | `OVERHEARD_ON = false` | small | recordings and his votes | keep |
| Open cars | `?opencars=1` | 236,696 `public/opencar` | his pick among CC BY cars | keep until CARS round decides |
| Grid-map era style | `GRID_ERA_STYLE = false` (`LotSubdivider.ts`) | a few lines | it gridlocks traffic-5min | DROP (grid is the fallback map now) |
| Shoulder aim view | setting, OFF | small | nothing | keep (his answer: keep as is) |
| `VITE_BODY_OLD`, `VITE_NO_FRAME`, `VITE_TEXVAR`, `VITE_PEOPLE=hi` | build flags for comparison sheets | code only | nothing | drop `VITE_BODY_OLD` with the old deformer stack in `pedMesh.ts`; leave the rest |

## 3. Assets in the tree but unused

- `public/rocket/` 4,755,582: copied into every hosted and native build, fetched by nobody (only with `?rocket=1`
  after the `main.ts` lines). Costs deploy size, not player bandwidth.
- `src/assets/open/` 4,858,800 (Kenney, Poly Haven, PSX cars and others, all CC0): `grep -rn "assets/open" src` finds
  only its own manifest; not bundled. Its cars are lower grade than what CARS wants now. If dropped, fix `CREDITS.md`
  and `tests/unit/assets/open-assets.test.ts`.
- `src/assets/textures/cc0/`, sets not in the `import.meta.glob` list of `src/textures/cc0.ts` or `pedBodyHi.ts`:
  `tyre_rubber` 4,250,821, `car_paint_flake` 2,776,264, `brushed_chrome` 1,980,526 (no mention in `src`, `scripts`,
  `tests`: safe), `bluestone_slate` 2,467,896 (only a comment in `cc0.ts` saying it is not used: safe, guess that no
  test lists it). KEEP `detail_*` (2.8 MB): `scripts/fetch-detail-atlas.mjs` builds the atlas from them and
  `tests/unit/textures/colourway.test.ts` counts their licence files. None of these ship.
- `src/assets/models/character*.glb` 1,689,648 and `vehicle-*.glb` 139,380: only with `VITE_GLTF_PEDS/CARS=1`. Not
  shipped. Tests `gltf*.test.ts` and `mods/registry.test.ts:242` read them.
- `src/assets/textures/concrete_*.jpg` 309,082: no file-name mention found, but textures load by key. GUESS only; check
  `packs.ts` in a build before touching.
- NOT unused (checked, do not cull): `public/records/` 32.7 MB (path built in `audio/crate.ts`), `public/data/real`,
  `public/voice`, `public/art/posters`, `src/assets/models/people/src/targets` 4.8 MB (input of `people-pipeline.mjs`).

## 4. Duplicate or superseded systems

- People, three or four paths: `pedBodyHi.ts` (fallback when a glb fails or `VITE_PEOPLE=hi`, ALSO the source of
  `PedLod`, `pedPhone` and distances used by others), `pedMesh.ts` (current), `rocketPeople.ts` (next), glTF
  `CharacterSource.ts` (opt-in). Drop glTF first. Move `PedLod`/`pedPhone` out before ever removing `pedBodyHi`.
- Loading pictures, three generations: story posters (hosted), graffiti panels `src/ui/loadart` 48,267 (single file
  and no-canvas fallback), in-engine shots `public/art/shot-*.webp` (fallback behind both; Credits uses the last one).
  He has now rejected flat vector styles (26 Dec), so the posters will be replaced too: cull after LOADART3 lands.
- Title music: `titleTrack` (current), `titleTheme.ts` 24,034 (synth, still imported by `TitleMusic.ts`; the fallback,
  and the single file has no `public/`: keep), `titleThemeV2.ts` (drop), `loadingTheme.ts` 38,044 (RadioUi row,
  keep).
- Radio: `?radio2=0` (hand-pool behaviour) kept only for comparison. Drop the flag branch, keep `mixes.json` (fallback
  and hip hop).
- Neural TTS (`voice/NeuralTts.ts`, `workerSource.ts`, fetched from a CDN): talk now plays recorded lines only.
  GUESS that it may be removable; `VoiceHub.ts` still imports it. Needs a reader before any cut.

## 5. Docs nobody needs

- `docs/swarm/teams/sheets/`: 264 files, 142,296,155 bytes (png alone 101.5 MB). 111 files (52.7 MB) are not named in
  any tracked text file. Closed topics (`body4 body5 body6 base legs tops fit wardrobe carsize carscale vaultcam
  radiolook radioclean radioux gfx carcabin credits2`): 94,588,814 bytes. Keep any a note or MEMORY.md cites by name
  (MEMORY cites `carfit-entry`, `camera-classic-vs-modern`, `ingame-street-1/2`, `brick-choice`, `carsize-*`,
  `carcabin-*`). Cheaper option: convert PNG to JPEG (guess: about 80 percent smaller).
- Exact copies: `body6-*-before.png` equal `body5-*.png` (4.0 MB); `radiolook-c-*` equal `radio-screen-*` (about
  1.2 MB); title mp3 a, b, c in both `docs/swarm/theme/2026-12-24/` and `voice-samples/2026-12-24-theme/` (5.3 MB;
  `scripts/theme/use.sh` reads the first, `scripts/dev/review/build.py` the second folder's `clips.json`).
- `docs/swarm/voice-samples/`: 23.1 MB. The 27 and 29 Nov folders (about 12 MB) led to picks already made; some picks
  are still open in MEMORY (retakes, 27 hosts, accents): ask him before deleting.
- `docs/launch/` 5.1 MB: Instagram kit. His; keep unless posted.
- `docs/swarm/transcript.md` and 199 task notes (1.3 MB): small, keep.
- Disk, not git: `/home/user/GTA-Bedstuy/.claude/worktrees` holds 8.8 GB; of the worktree branches 17 are already in
  the session branch and 9 are not. The lead can remove the merged ones (`git worktree remove`).

## 6. Weakest things a player sees

Judged by eye from sheets already in the folder, not from a fresh render. Ranked by how much screen they take.

1. Blank walls: whole sides of buildings are one flat brick colour with no windows, filling half the frame at corners
   (`heads-ingame.jpg`, top row).
2. Cars read as toys: smooth slab bodies, plain disc wheels, thin painted lines for doors (`heads-ingame.jpg`,
   `rows-1.jpg`, `damage-new.png`). In `opencar-street-1.jpg` a big white panel fills the lower left of
   the frame (guess: the player car's own open door or hood; needs a look).
3. Heads: hair and hats as hard caps with straight hairlines, ears showing as bumps through hoods and head scarves,
   faces near alike (`hair-1.jpg`). Rocketbox is the fix.
4. Cloth and pose: skirts and tops as smooth single-colour tubes; walkers look crouched and one seems off the ground
   (`heads-ingame.jpg`; a still frame, so GUESS it is mid-stride).
5. Windows on near walls as dark flat rectangles with white frames (`heads-ingame.jpg`, bottom row).
6. Shade crushes to near black on the shaded side of rows (`wear2-1.jpg`, `rows-1.jpg` rows 3 and 4).
7. Home: two large green HOME signs overlap the door and fill the view, in the opening scene's last two frames
   (`cutscene-1.jpg`). Cheap to fix.
8. Shop windows are flat painted pictures (produce, stools) (`dekalb-ingame-1.jpg`).
9. Rooms: flat saturated boxes, washing machine fronts as decals, church windows as plain colour blocks
   (`inside3-1.jpg`). Also: no contact shadow indoors (guess).
10. Crosswalk paint has large grey blots that read as stains (`heads-ingame.jpg`).

## Appendix: exports used nowhere

- `src/audio/announcer/Announcer.ts`: stationScript
- `src/audio/radio.ts`: GENRE_STATIONS
- `src/audio/sc/radio2.ts`: SC_AUTOFILL_MIN_MIN
- `src/audio/vehicle/engineModel.ts`: turboSpool
- `src/audio/voice/Scheduler.ts`: hostName
- `src/core/Input.ts`: MIDDLE_MOUSE
- `src/entities/anim/library.ts`: setClipLibrary
- `src/entities/models/carBodies.ts`: STYLES_OLD_SIZES
- `src/entities/models/carLook.ts`: PRIMER_ZONES
- `src/entities/models/carSkin.ts`: registerSkinPaintHook
- `src/entities/models/gltf/CharacterSource.ts`: largestMesh
- `src/entities/models/humanModel.ts`: ANKLE_HEIGHT
- `src/entities/models/pedBodyTypes.ts`: STATURE_Z
- `src/entities/models/pedHead.ts`: headScale
- `src/entities/models/pedPiecesKit.ts`: lerp3 onTorso
- `src/entities/models/pedProportions.ts`: legLength armLength
- `src/game/WeatherForecast.ts`: isWeatherKind
- `src/game/combat/Combat.ts`: SHOUT_RADIUS GUNSHOT_FLEE_RADIUS GUNSHOT_SHOUT_RADIUS
- `src/game/combat/blood.ts`: onBloodChange
- `src/game/missions/NavTargets.ts`: onNavTargetChange
- `src/game/police/heat.ts`: isSerious
- `src/game/story/cast/host.ts`: makePlacementHost
- `src/game/story/dateScripts.ts`: DATE_SCRIPTS
- `src/game/story/overheard.ts`: OVERHEARD_GROUPS
- `src/game/story/venueTable.ts`: STORY_VENUES venueName
- `src/mods/registry.ts`: checkManifestText
- `src/native/NativeBridge.ts`: nativeTierHint collectSavesJson
- `src/render/LensFlare.ts`: makeHexTexture makeRainbowTexture
- `src/render/NightBounce.ts`: bounceTier
- `src/render/lut.ts`: GRADE_PRESETS
- `src/textures/detailAtlas.ts`: DETAIL_INDEX disposeDetailTextures
- `src/textures/lotTone.ts`: TONE_ATTRIBUTES
- `src/textures/painters/pedMix.ts`: outerColour HAT_WAYS GEAR_WAYS
- `src/textures/painters/pedWardrobe.ts`: getWardrobeSeason isWardrobeWet seasonForWeather
- `src/textures/painters/storefront-art.ts`: cuisineOfName
- `src/textures/painters/vehicle.ts`: carPaintDirtPainter carPaintRoughnessPainter
- `src/transit/TrainAudio.ts`: CHIME_LENGTH
- `src/transit/TrainCar.ts`: CAR_HEIGHT
- `src/ui/GraphicsSettings.ts`: effectivePixelRatio
- `src/ui/map/streetSource.ts`: nearestInStreets
- `src/ui/overviewLayer.ts`: resetOverviewCache
- `src/ui/tutorial/steps.ts`: stepById
- `src/world/WorldBuilder.ts`: cullCellSize
- `src/world/buildings/facade.ts`: rearWallFrame airVent
- `src/world/data/geo.ts`: ringArea
- `src/world/data/schema.ts`: SCHEMA_VERSION
- `src/world/landmarks/facadeKit/record.ts`: lotHasShop
- `src/world/landmarks/koscArt.ts`: ATLAS_USED
- `src/world/landmarks/landmarks.ts`: LANDMARK_BY_ID
- `src/world/props/clutter.ts`: CLUTTER_RANK
- `src/world/props/treeCloud.ts`: CLOUD_TRIS
- `src/world/props/treeReal.ts`: REAL_KINDS
- `src/world/roadnet/RoadNet.ts`: networkLength
- `src/world/roadnet/build.ts`: streetSlug
- `src/world/roadnet/contract.ts`: crosswalkCentre
- `src/world/roadnet/extents.ts`: R2PLUS_NOTE R123_AREA_NOTE
- `src/world/roadnet/farFacade.ts`: FAR_ATTRIBUTES
- `src/world/roadnet/propsReal.ts`: TREE_JUNCTION_CLEARANCE
- `src/world/roadnet/trafficReal.ts`: loadRealTraffic
- `src/world/roadnet/treeData.ts`: resetTreeDataCache
- `src/world/venues/venues.ts`: venuesOfKind seenFlag
