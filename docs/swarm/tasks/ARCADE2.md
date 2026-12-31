# ARCADE2: more machines in LOST QUARTER (seat "Nadia Ferreira", 31 Dec 2026)

Status: DONE (31 Dec), not committed by this seat, not seen by the owner. No main.ts lines.

## What is in
- Seven machines, none dead. Left wall, north to south: LASERDISC TWO (z -3.2, new), TADPOLE DASH, GET TERRY, LASERDISC ONE (`layout.ts`).
- TADPOLE DASH: his app bundled into one classic script (`scripts/dev/arcade-ports/tadpole.sh`; game screen only; no router or toasts).
  357,101 B js + 64,685 B css. Its menus have no keys of their own, so Space, Enter and pad A press the showing button.
- GET TERRY: his one-file game split into css and script (`get-terry.py`), 33,928 + 891 B. In hosted and desktop builds only, as the whole arcade.
- Code besides: `laserdisc.ts`, `art-more.ts`, more of `screen.ts`; about 10 kB (estimate). Single file not rebuilt (it never had the arcade).
- Each sitting is a new frame: fresh game, its sounds closed on leaving (`trackAudio`). PHONYIX now starts fresh (`phonyix.fresh()`).
  Esc, Q (not while typing initials) or pad B leaves.
- Credits on each game machine: Los Fiesta, (Carlos Franzetti), Original ideas, mashed-up concepts.
- Found and fixed on the way: after leaving a laserdisc the next F was ignored (the player's key handler swallowed F's key-up).

## FOR THE OWNER (the lead asks)
1. GET TERRY's head is a REAL PHOTOGRAPH of a person, and in a blood round the heads burst. Not copied: the cabinet uses a pixel head drawn
   by us (grey cap, moustache), play otherwise unchanged. If the person agrees (and he accepts it in a public repository):
   `scripts/dev/arcade-ports/get-terry.py <his repo> --photo`, and drop the no-photo test. Bursting heads are also near rule 5's "no gore
   beyond blood"; it is his game, left as it is.
2. TADPOLE DASH's own title says "A FROGGER ADVENTURE" (another company's name on screen). Left unchanged.
3. Laserdisc uploaders are not the rights holders (below).

## Laserdiscs (`src/game/arcade/laserdisc.ts`)
- ONE: `vgEJREf8PZU`, "Dragon's Lair Full Playthrough", channel Hillside Games NC. TWO: `rlQrjjHW8Iw`, "Space Ace - Full Playthrough",
  DoctorBadvibes. Both "verified, embeddable" in LaserCade's `data/videos.json` (1 Dec); that list has no rights holder's own channel for
  either. Their right to upload is NOT confirmed. Title and channel are what YouTube's player shows.
- Free (no quarter): charging for an embed is best avoided. youtube-nocookie iframe, made on the press, destroyed on leaving. YouTube gets
  the page's address as referrer (it refuses a player without one). Errors (101, 150, others) show "Out of order" and remove the player;
  they are heard through the player's postMessage protocol, without loading YouTube's script.
- NOT SEEN PLAYING: YouTube is blocked on this box. Seen: the overlay with a stand-in page, the exact request, a faked error 150.
- Desktop app: `native/src/policy.ts` allows frames from SoundCloud only, so the embed cannot load; the cabinet says "Out of order" there.
  Allowing youtube-nocookie in `frame-src` would be needed, and whether YouTube accepts the app's own scheme is untested.

## The other games in his account (only what `ARCADE.md` says)
- phoPhoenix: "good next". The Admiral's Archive: would be a table machine. lama-lunar-blast (and glide-path-wizard): not arcade games.
  OutRun: holds Sega ROM files, NEVER. L.A.M.A., Battleship, GotsToGo, LoS.9x9, bill-buddies-quest: nothing said there. Left to the lead.

## Notmspacman: NOT ADDED (rule 1: it is Ms. Pac-Man)
It says so itself ("A love-letter to the arcade classic, Ms. Pac-Man"). The problem files:
- `frontend/src/game/store.ts`: `MAZE_LAYOUT` 28x31 ("Classic maze layout"; from memory it is the original Pac-Man first maze, not compared
  with an original file), the four ghosts (ids blinky, pinky, inky, sue; their colours and scatter corners), the fruit table and points.
- `frontend/src/game/GameScreen.tsx`: Ms. Pac-Man drawn in code (bow, beauty mark), the four ghosts, the death sweep "Classic Ms. Pac-Man death".
- `frontend/src/game/sounds.ts`: empty placeholder sounds (no sound files at all).
- `frontend/assets/images/*`: an app-builder template's logo and the React logos, not game art. `fonts/SpaceMono-Regular.ttf`: Expo template
  font (OFL). No ROMs, no sound files. The 360 MB is `node_modules`.
Code-drawn does not help: the character, the ghosts and the maze are the original's. Not redrawn (that would be a new game). Lead asks the owner.

## Checks
- `tsc` clean. `tests/unit/game/arcade`: 18 of 18 pass (last run, with ARCADE3's work in).
- `node arcade/build.mjs <dir>` builds (page unchanged but for `phonyix.fresh`, unused there). Hosted build from a copy of the deploy
  source builds. (`deploy-source.py` in a working tree also copies `.claude/`, 2 GB here; this seat copied by file list instead.)
- In the game (`scripts/dev/arcade2-shoot.mjs`, software, low): each new machine opened, played a moment, left; no page errors; no YouTube
  request before a disc's press. Ten sittings each at Tadpole, Terry and a disc: documents 2 -> 2, nodes 4955 -> 4956, listeners
  747 -> 749, frames 1 -> 1, audio contexts 4 -> 4 (2 running, the city's). Room 68 to 112 draws, 43k to 57k triangles.
- Pictures: `docs/swarm/teams/sheets/arcade2-cabinets.jpg`, `arcade2-games.jpg`.
- Not verified: nothing heard or played by hand, no phone, no gamepad, no real graphics card, no real YouTube.
