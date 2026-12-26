# LOADART4: the full loading set in the approved style (Ines, 26 Dec 2026)

Owner: "Yes, this style" (realistic renders, light paint). Brief: six pictures, three crops each, wired into the loading screen (hosted and native).

## Status
- Started. Branch merged to 54d4e3e4 / b30c2d77 base. Working folder: scratchpad/loadart3 (renders under loadart3/la4/).
- Order: 1 Pedro stoop, 2 Lana club door (commit and hand back), then 3 car, 4 decks, 5 el corner, 6 shop.
- Owner (26 Dec): keep this Pedro (Male_Adult_04, maker's afro and beard, mustard hooded jacket, white tee). Lana's body stands for now. Do not feature Adele, Akira, Odette or Clem.
- Scenes: `scripts/dev/loadart3/p1_pedro.py`, `p2_lana.py`; clothes dyes `patch_tex4.py`; shipped files `export.py`; renders in scratchpad `loadart3/la4/` (`fin.sh script name [port=1]`).
- Wiring: `src/ui/painted.ts|css`, `paintedList.ts`; the loading screen and the page's first-picture preload use it (hosted, native). Title screen still shows the flat posters.
- Lost about five hours to release locks, a usage limit and two container restarts.
- 08:36 UTC: pictures 1 (Pedro) and 2 (Lana) shipped in three crops and seen in the real loading screen (`sheets/loadart4-loading-*.jpg`, `shot-loading.mjs`). UI tests 42 passed; single file +3,941 bytes (11,329,939).
- Next: 3 man on the red car (keep picture b, or Pedro), 4 DJ (unnamed woman or Margo, `Female_Party_02`), 5 el corner, 6 Stavros. A render takes 6 to 16 min on the loaded box.

## Waiting for the owner (lead, 26 Dec 09:45 UTC)

The pictures are in the tree; the code that shows them is NOT: it waits for his yes as `docs/swarm/tasks/LOADART4-wiring.patch`. To switch on: `git apply docs/swarm/tasks/LOADART4-wiring.patch`, then ui and render tests.
