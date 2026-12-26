# Native desktop apps (macOS Apple Silicon, Windows x64, Linux x64)

Status: current (checked 21 Nov 2026; release and audio notes added 29 Nov 2026; Linux, per-system downloads and signing costs 24 Dec 2026; licence table and what is in a build 26 Dec 2026)

GTA Bed-Stuy is a non-commercial fan tribute. The desktop apps are a thin Electron shell (`native/`) around the same hosted web build the browser version uses, so the browser and the app draw the same game with the same Chromium WebGL2 engine. The web build and the 12 MB single-file artifact are untouched.

## Where the apps are today (29 Nov 2026)

- **No public release exists.** To publish one, the owner runs the workflow by hand: GitHub, **Actions**, **native**, **Run workflow**, and
  type a release tag of your choice in the tag box (check the draft release first: its tag may already be taken). The installers are then attached to a public GitHub Release. The studio's machine cannot
  push a tag (HTTP 403), which is why the run is by hand.
- A **draft** release named "GTABS v0.2.0" exists on the repository. The studio did not make it and it is not published.
- An app contains the game as it was when it was built. The audio fixes of 22 and 27 Nov (the engine pitch glide, longer environment loops, the silent
  loading screen) and the car-entry work are in the web game; they reach an app only in a build made after them. A build downloaded earlier does not have
  them. Nobody has heard the fixes on a real Mac or PC, so whether the stutter is gone in the apps is still unconfirmed.
- Recorded talk-host voices (`public/voice/banks/talk-*.mp3`) are part of builds made from the current source.
- **Linux is new (24 Dec 2026)**: built on the studio's Linux machine (AppImage 175 MB, deb 158 MB) and the AppImage passed the boot test there with software graphics. The deb was not installed, nothing was tried on a desktop Linux with a real graphics card, and the workflow has not run its Linux build job yet.

- **26 Dec 2026**: an app built from the live source has the radio that moves on by itself and the talk show music. One built
  after the next releases also gets the realistic people (Settings, Game, "People: New / Classic"), street life, six more
  DeKalb shops and the painted loading pictures, all live since 26 Dec 11:02 UTC. No app has been run on real hardware by the studio.

## Download and open, per system (owner)

Where the files are: on GitHub open the repository, **Actions**, the workflow **native**, the newest run, then **Artifacts** at the bottom of the run
page (needs a GitHub login; kept 30 days). Builds start by themselves when game or app files change on `master`; **Run workflow** starts one by
hand. Each system is its own job, so one can be there even if another failed. Once a release has been published, the same files are under
**Releases** without a time limit. File names carry the commit, so you can tell which build you have. Unzip what you download.

### Mac (Apple Silicon: M1 or newer)
- **Download** `gta-bedstuy-mac-arm64-<commit>`. Open the `.dmg` and drag the game to Applications.
- **Open it the first time.** The app is not signed by Apple, so:
  1. Double-click it. macOS says it cannot check it. Click **Done**.
  2. **Apple menu, System Settings, Privacy & Security**, scroll to the line saying "GTA Bed-Stuy" was blocked, click **Open Anyway**, then **Open**, and give your password or Touch ID.
  3. macOS 14 and older also allow: right-click the app, **Open**, **Open**. macOS 15 removed that shortcut.
  - Or one line in Terminal: `xattr -dr com.apple.quarantine "/Applications/GTA Bed-Stuy.app"`
- You do this once for each downloaded build.
- **Intel Macs are not built.** See "Intel Macs" below.

### Windows (64-bit)
- **Download** `gta-bedstuy-win-x64-<commit>`. Run `GTA-Bed-Stuy-Setup-...exe` to install, or `GTA-Bed-Stuy-Portable-...exe` to play without installing.
- **Open it the first time.** Windows shows "Windows protected your PC". Click **More info**, then **Run anyway**.
- On Windows 11 with **Smart App Control** turned on, an unsigned app is blocked and there is no "Run anyway".

### Linux (64-bit Intel or AMD)
- **Download** `gta-bedstuy-linux-x64-<commit>`. Pick one of the two files.
- **AppImage** (any distribution, nothing to install): `chmod +x GTA-Bed-Stuy-*.AppImage` then `./GTA-Bed-Stuy-*.AppImage`. Or in the file manager: Properties, allow running as a program, double-click.
  - If your system does not allow the browser sandbox (some do not since Ubuntu 23.10), the AppImage starts itself without it.
  - If it will not mount (no FUSE), add `--appimage-extract-and-run`.
- **deb** (Debian, Ubuntu, Mint): `sudo apt install ./GTA-Bed-Stuy-*.deb`, then "GTA Bed-Stuy" is in the applications menu. Remove with `sudo apt remove gta-bedstuy`.
- There is no signing warning on Linux.
- Saves are in `~/.config/GTA Bed-Stuy/`.

The game starts in real full screen. `F11` (Windows, Linux) or `Ctrl+Cmd+F` (Mac) switches to a window and back; `Alt+Enter` also works on Windows.

If something looks wrong: menu **Game, Copy Graphics Report** (`Ctrl/Cmd+Shift+G`, the menu bar shows when you press Alt on Windows and Linux, or is at the top of the Mac screen), paste the text to us, and add what you saw. Steps for a proper check are in `docs/PLATFORM-CHECK.md`.

### What signing would cost, and what it needs
Signing is optional. Without it the apps work; the player just gets the warning above.

| System | Cost | What you need | Effect |
|---|---|---|---|
| Mac | 99 USD a year (Apple Developer Program; checked 24 Dec 2026, developer.apple.com/help/account/membership/program-enrollment/) | An Apple account enrolled in the programme, a "Developer ID Application" certificate, and the secrets listed under "Signing" below. The workflow is ready for it. | Signed and notarized: no "Open Anyway" step. |
| Windows | From 9.99 USD a month (Azure Artifact Signing, Basic; checked 24 Dec 2026, azure.microsoft.com/pricing/details/artifact-signing/) | A paid Azure subscription and identity checks. Microsoft's Q&A pages say individuals only in the USA or Canada, organisations in the USA, Canada, EU or UK: confirm that before paying. The workflow is **not** wired for it yet. | Shows your name as publisher. The warning still appears until the download builds a reputation, which Microsoft says can take weeks and hundreds of installs. |
| Windows, other way | Certificate from a certificate seller: price not checked | The same; the extra-cost "EV" kind no longer skips the warning (learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation). Publishing in the Microsoft Store avoids the warning altogether. | As above. |
| Linux | Nothing | Nothing | No warning to remove. |

### Intel Macs
Not built today. Two ways, both possible from the same Mac job (the shell has no native modules):
- **A second download for Intel** (`arch: ['arm64', 'x64']` in `native/electron-builder.config.cjs`): each file stays about the size of today's (Electron 45's own download is 125 MB for Intel against 121 MB for Apple Silicon). The run takes longer and the run artifact about doubles (about 350 MB today, about 700 MB with both).
- **One "universal" download** (`arch: ['universal']`): one file for every Mac, but it carries both copies of Electron, so roughly 100 MB more than today's (an estimate, not built).
The separate build is the recommendation. Neither would be tested: nobody here has any Mac.

## Why Electron (not Tauri)
- Same engine everywhere: bundled Chromium (the engine the game is tuned and tested on). Tauri would use WKWebView on Mac and WebView2 on Windows, so WebGL2, WebAudio, workers and the SoundCloud widget iframe would behave differently on Mac.
- Reliable WebGL2 via ANGLE (Metal on macOS, Direct3D 11 on Windows), the discrete GPU is requested, autoplay is allowed so radio and title music start without a click, background throttling is off.
- Cost: download about 100 MB instead of about 10 MB. Accepted for a 3D game.

## What the shell does
(Linux uses the same shell; `--angle` and the GPU notes below name the Mac and Windows backends.)

- Serves the web build from a secure `app://bedstuy` protocol. Relative fetches (`anim/street.bin`, `voice/`, `data/*.json`, `fonts/`, `art/`, the lazy real-street map chunks) all resolve there; `/ra-api/*` is forwarded to `https://ra-nyc.vercel.app/api/*` in the main process (12 s timeout, no CORS).
- Strict content security policy and navigation rules. One list of remote hosts: `REMOTE_ALLOWLIST` in `native/src/policy.ts`. Radio streams may come from any https host (media elements cannot run code; stations redirect between CDNs). `contextIsolation` on, `nodeIntegration` off, `sandbox` on, no camera or microphone permission.
- **Launch**: true full screen by default (menu **Game, Start in Full Screen** turns it off; `--windowed` and `--fullscreen` override once). The window is black and hidden until the first frame is ready, so there is no white flash. Window size and place are remembered for the windowed mode. One instance only. The display is kept awake while the app runs (a gamepad does not count as activity to the OS).
- **Menu** (Game): Toggle Full Screen, Start in Full Screen, Reload (`Ctrl/Cmd+Shift+R`, not bare `R`, so it cannot fire mid-drive), Copy Graphics Report, Show Saves Folder, Quit. On Mac the usual app menu, Edit and Window menus are there too. The window title is always "GTA Bed-Stuy"; the icon is `public/icons/icon-512.png`.
- **Saves and settings** live in the app's own profile folder (the game keeps them in `localStorage`, nothing goes to the cloud): Mac `~/Library/Application Support/GTA Bed-Stuy/`, Windows `%APPDATA%\GTA Bed-Stuy\`. A plain copy of them is also written to `saves-backup.json` in that folder every 15 seconds and when the window closes; it is only read back if the browser storage is found empty (damaged or cleared profile). Pause menu, Export saves writes a file of your choice.
- **Gamepad**: the browser Gamepad API that `src/core/Gamepad.ts` already uses; it needs the window in focus. Not tested with real hardware yet.
- **GPU**: ANGLE Metal on the Mac, Direct3D 11 on Windows, the high-performance GPU requested (`force_high_performance_gpu`; the game also asks for `powerPreference: high-performance`), GPU rasterization on, Windows window-occlusion throttling off. To try another backend: `--angle=gl` (also `metal`, `d3d11`, `d3d9`, `vulkan`). `GTA_IGNORE_GPU_BLOCKLIST=1` forces WebGL on a blocklisted GPU.
- **Switches**: `--debug-gfx` opens the graphics overlay, `--q=phone|low|medium|high` forces a quality tier, `--windowed`, `--fullscreen`, `--angle=<name>`, `--log-console` (page console to the terminal), `--dev` (DevTools). Mac: `open -a "GTA Bed-Stuy" --args --debug-gfx --q=low`. Windows: `"GTA Bed-Stuy.exe" --debug-gfx`.
- `window.gtaNative = { isNative, platform, version, setFullscreen(b), quit(), saveFile(name, text) }`. Game code uses `src/native/NativeBridge.ts` (feature detection only).
- If the renderer process dies (driver reset, memory), the page reloads itself instead of leaving a black window.

## What the app downloads at run time, and from where
The installer carries the whole game: code, fonts, art, baked voice pack, animation packs, map data. Only the things below are fetched by the player's machine while playing. Everything else is blocked by the policy.

| What | From | When | Licence note |
|---|---|---|---|
| SoundCloud player (`api.js` and the widget iframe) and the tracks it streams | `w.soundcloud.com`, `api.soundcloud.com`, `api-v2.soundcloud.com`, `api-widget.soundcloud.com`, `*.sndcdn.com` | when a SoundCloud-based radio station is tuned | SoundCloud's own embed terms; we only use the official widget |
| Live radio streams (WFMU, KEXP, SomaFM, WNYC and fallbacks) | each station's own public stream host (any https host) | when such a station is tuned | public streams, credited in the Radio panel |
| Now-playing lines | `api.kexp.org`, `api.somafm.com` | while KEXP or SomaFM plays | public APIs |
| RA NYC event and podcast pool for the Resident Advisor station | `ra-nyc.vercel.app` through the app's own `/ra-api/` route | when that station is tuned | the studio's own proxy service |
| **"HD voices" (opt-in): the kokoro-js 1.2.1 library** (a single 2.1 MB file, `kokoro.web.js`, with transformers.js and the **eSpeak NG phonemizer (GPL-3.0)** inside it) and the onnxruntime-web WebAssembly files | `cdn.jsdelivr.net` | only if the player turns on HD voices | Apache-2.0 / MIT, and GPL-3.0 for eSpeak NG |
| "HD voices": Kokoro-82M model weights and voice styles (about 92 MB, cached by the browser) | `huggingface.co`, `*.huggingface.co`, `*.hf.co` | same | Apache-2.0 |

**eSpeak NG (GPL-3.0) is not in the installer.** It is not in `native/`, not in the web build, not in `package.json` or any lock file of the game, and the packaging step fails if a file or script that looks like it (`espeak`, `phonemizer`) ends up in the web build (`native/scripts/webcheck.mjs`, run before packaging and again inside the finished app). It reaches a player's machine only if that player opts in to HD voices, straight from jsDelivr, as part of kokoro-js, exactly as in a browser. The pre-baked voice clips inside the installer are audio that the Kokoro model rendered on the studio's machines; they contain no eSpeak code. If this project ever vendors that library, re-check the GPL implications first (`docs/CREDITS.md`, HD voices).

Nothing else is downloaded: no auto-update, no analytics, no crash upload.

## What the installer contains, with licences
Sources and long form: `docs/CREDITS.md`, section "Desktop apps (NATIVE2)".

| Component | Licence |
|---|---|
| Electron 45 (Node.js, V8) | MIT |
| Chromium and its libraries incl. FFmpeg (separate library file, LGPL-2.1 build) | BSD-3-Clause and others; full text in `LICENSES.chromium.html` inside the app |
| three.js | MIT |
| Game code, procedural audio (title theme, credits music) | original to this project |
| Fonts Anton, Barlow, Barlow Condensed | SIL OFL 1.1 |
| PBR textures; car and character models; MakeHuman base mesh | CC0 1.0 |
| Microsoft Rocketbox avatars, and our painted loading pictures made with them | MIT (notice ships in `rocket/LICENSE.txt`) |
| Radio crate tracks and dance records | CC0, CC BY, CC BY-SA, public domain, per track |
| Talk show themes and effects | ours; some effects CC0 (Freesound) |
| Open car (only with `?opencars=1`) | CC BY 4.0 (Daniel Zhabotinsky) |
| Captured walk and run motion (CMU) | free for all uses, acknowledgement kept in the credits |
| Baked DJ and talk voice clips (Kokoro-82M output) | Apache-2.0 model; clips are our own render |
| Brooklyn overview and street-furniture data | NYC Open Data public data (terms page not re-read, see CREDITS) |

Electron's FFmpeg can decode AAC and H.264 (patent-encumbered formats). That is not a copyright question for this free project, but it is why a commercial release would need a legal check.

## Build locally
Needs Node 20.19+ (22 recommended).

macOS (Apple Silicon Mac):
```
npm ci && npm --prefix native ci
VITE_HOSTED=1 npm run build
npm --prefix native run dist:mac      # -> native/release/*.dmg and *.zip
npm --prefix native run dev           # run from source with DevTools
```
Windows (PowerShell):
```
npm ci; npm --prefix native ci
$env:VITE_HOSTED='1'; npm run build; Remove-Item Env:VITE_HOSTED
npm --prefix native run dist:win      # -> native/release/*.exe (installer and portable)
```
Linux (x64):
```
npm ci && npm --prefix native ci
VITE_HOSTED=1 npm run build
npm --prefix native run dist:linux    # -> native/release/*.AppImage and *.deb (the deb step takes a few minutes)
```
`GTA_WEB_DIR=<folder>` makes the packaging step take the web build from another folder; `GTA_BUILD_ID=<text>` adds text to the installer file names (CI uses the short commit).

## The CI workflow (`.github/workflows/native.yml`)
- Starts on a push to `master` that touches `native/**`, the workflow, or anything the hosted web build is made from (`src/**`, `public/**`, `index.html`, `vite.config.ts`, `package*.json`, `tsconfig*.json`), on a `v*` tag, and by hand. A newer push cancels a build still running for the same branch.
- Job **smoke** (Linux, virtual display): builds the web bundle, runs the shell's unit tests, boots the real Electron app and checks the title screen, start, one frame, fonts, street animation pack, voice pack, map data, the radio and voice hosts in the policy, and the graphics report (`native/scripts/smoke.mjs`). Software rendering only: it proves the app boots, not how it looks or runs on a GPU.
- Job **build** (macOS arm64, Windows x64, Linux x64): hosted web build, shell tests, packaging, then `verify-package.mjs` looks inside the finished app and fails if the web build is missing, is the single-file artifact, lacks fonts, voice pack, `street.bin` or map data, or contains the phonemizer. Artifacts are named with the commit: `gta-bedstuy-mac-arm64-<commit>`, `gta-bedstuy-win-x64-<commit>` and `gta-bedstuy-linux-x64-<commit>`; the installers inside carry it too. A missing installer fails the upload step.
- An outside server that is down (a radio stream answering 502, say) is listed in the smoke report under `outside` and does not fail the run; errors in our own files, uncaught errors of our code and blocks by our own security policy do (`native/scripts/smokeFilter.mjs`).
- A tag such as `v0.1.0` also attaches the installers to a GitHub Release.
- What the runners have shown (GitHub Actions run list read on 21 Nov 2026): the workflow has run 56 times, 35 cancelled by a newer push, 20 failed, 1 fully green (11 Nov). In the latest runs the macOS and Windows **build** jobs succeed and upload the installers; the Linux **smoke** job fails at the step "Boot smoke test (title screen, start, one frame)", and its cause has not been investigated here. No GitHub Release exists yet (no `v*` tag has been pushed), so the installers are only available as run artifacts, which expire after 30 days.
- Nobody on the studio side has run the built apps on a real Mac or Windows machine.

## Signing (optional, secrets are not set up yet)
Add repository secrets; the workflow already reads them and signs only when present.
- macOS: Apple Developer Program membership ($99/year) and a "Developer ID Application" certificate exported as .p12. Secrets: `CSC_LINK` (base64 of the .p12 or a URL), `CSC_KEY_PASSWORD`; for notarization also `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`. Hardened runtime and `native/build/entitlements.mac.plist` are ready. Signed and notarized builds remove the "Open Anyway" step.
- Windows: a code-signing certificate (OV, or EV for instant SmartScreen reputation). Secrets: `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`.
No auto-update is included.

## Develop and test the shell
```
npm --prefix native run typecheck && npm --prefix native test
npm --prefix native run compile
GTA_WEB_DIR=<hosted build folder> npm --prefix native run prep
scripts/swarm-render.sh xvfb-run -a node native/scripts/smoke.mjs --json out.json --shot out.png   # Linux boot smoke
```
The smoke script hides the game canvas before the page runs (swarm rules), uses `--debug-gfx --q=low`, adds `perf=0`, and takes `--query "map=grid&perf=0"` for the classic-grid path (the real streets are the default map). It starts the game with Space, the documented key, and ignores two expected 404s: the optional loading posters (`art/loading/poster-*.webp`) and its own `art/` directory probe. Env switches: `GTA_SMOKE=1` (set by the script: software GL, no saved state), `GTA_IGNORE_GPU_BLOCKLIST=1`.
