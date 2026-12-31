# ARCADE2: more machines in LOST QUARTER (seat "Nadia Ferreira", 31 Dec 2026)

Status: IN PROGRESS. Plan and findings below; the rest is filled in as it lands.

## Plan
- TADPOLE DASH (his React app, bundled into one classic script) and GET TERRY (his one-file game, script copied) in `arcade/games/`.
- Two laserdisc cabinets: YouTube's own embedded player (youtube-nocookie), nothing downloaded; no request before the key press.
- PHONYIX starts a fresh game each time.

## Notmspacman: NOT ADDED (rule 1: it is Ms. Pac-Man)
It says so itself ("A love-letter to the arcade classic, Ms. Pac-Man"). The problem files:
- `frontend/src/game/store.ts`: `MAZE_LAYOUT` 28x31 ("Classic maze layout"; from memory it is the original Pac-Man first maze, not compared
  with an original file), the four ghosts (ids blinky, pinky, inky, sue; their colours and scatter corners), the fruit table and points.
- `frontend/src/game/GameScreen.tsx`: Ms. Pac-Man drawn in code (bow, beauty mark), the four ghosts, the death sweep "Classic Ms. Pac-Man death".
- `frontend/src/game/sounds.ts`: empty placeholder sounds (no sound files at all).
- `frontend/assets/images/*`: an app-builder template's logo and the React logos, not game art. `fonts/SpaceMono-Regular.ttf`: Expo template
  font (OFL). No ROMs, no sound files. The 360 MB is `node_modules`.
Code-drawn does not help: the character, the ghosts and the maze are the original's. Not redrawn (that would be a new game). Lead asks the owner.
