# FRIENDS3: "Golden Hour", Berserker Berkshire's side job (brief by the lead, 27 Dec 2026)

## Status (seat FRIENDS3, "Wren", 27 Dec ~23:30 UTC): built, tested, played through in the running game. Not committed by this seat, not heard, not played by hand. No `main.ts` line.
- Files: `src/game/npc/friendsShoot.ts` (the job), `friendsPhoto.ts` (the one frame, the print); small hooks in `friends.ts` (`pace`, `shoot`, `renderer`, `talk`, the Lafayette kerb, no turning while he stands with the cart); `NpcLife.connect` passes the bag. Goes with `FRIENDS_ON`; no job on phones.
- Flow: talk (pitch), talk again (taken). Battery at The Fresh New New York Deli's Throop door. Pull south past bags and a barrier (walk into them) and a person (talk) to the plain red brick north of COYOTTO (cross z 139.5, one crossing). Tape cross, hold still 3 s, flash, the screens show the frame, $120, `golden-print` item, "Mission passed".
- Second time (story flag `golden.shot`): no errand, bags only, the red brick past The Wax Museum (cross z 11.4), $80.
- The parked car was left out (reliable beats clever). Sunset 19:30 fails it, no retry. A load, Reset or New game drops it.
- Pictures: `docs/swarm/teams/sheets/shoot-{offer,pull,cross,screens}.jpg` (`scripts/dev/shoot-play.mjs <out> [--again] [--q medium]`, port 4641).
- Weak: the print has no viewer (a card for 8 s; a small copy in localStorage `gta-bedstuy.golden-print`); the sitting tape strips are simple boxes; with Los beside him a talk may go to Los; after 19:00 the turn is at the edge of COYOTTO's crowd (not seen).
- Look first if wrong: `WALLS` (way, cross, lens) in friendsShoot.ts is hand-placed against today's fronts.

Owner, 27 Dec: "He's in it make a side quest where he has to take the cart somewhere for a photo shoot". (So his friend has said yes.)
Needs FRIENDS1 (him, the cart, `goTo` for the pair) in the tree.

## The job (about four minutes)
1. OFFER: talk to him on a cart day, 13:00 to 17:00. The shoot is at the big brick wall by the church on Throop, the light goes at sunset, and the wheel has been squeaking since Atlantic. Take it or not.
2. BATTERY: the big screen dies. Fetch the spare battery he left at the counter of a deli on the way (a real errand point outside its door; pick one that is there on the map).
3. THE PULL: he pulls, you walk ahead. Two or three things stand in the way, each solved by the player in the game's own terms: a double-parked car to move (drive it off or talk its driver on), trash bags on the pavement (kick or carry them aside), somebody standing in the way who only moves once spoken to. He stops and says so in one line. Leave him more than 40 m behind and he waits.
4. THE SHOOT: at the wall he sets up. The model has not shown up. He looks at you. Stand on the tape cross.
5. THE PICTURE: a flash, and the screens on the cart show the picture: a real frame of the player at the wall, drawn once by the game at small size into the cart's screen texture. That frame is the payoff: get it right.
6. PAID in cash, and the print goes into the bag. Doing it again on another cart day: another wall, a shorter job.
FAIL, kindly: sunset passes ("Light's gone. We go again Thursday."). The cart cannot be destroyed; he cannot be hurt.

## Rules
Captions only. Dry and warm, jokes on the trade (cables, assistants, "we'll fix it in post"), never on who he is. No real names, no real brands. Off with `VITE_FRIENDS=0`. Phones: no cart, so no job.
Follow how "Doors at Four" (McBibbims) and the street jobs are built: offer, objectives, withdraw, save and load in the middle, New game resets.
Checks: unit tests for each step, fail, withdraw, reload in the middle; one play-through in the running game with the real keys; pictures of the offer, the pull, the flash and the screens.
