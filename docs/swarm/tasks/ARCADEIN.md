# ARCADEIN: the arcade as a place in the game (seat "Theo Lark")

Status: in progress.

Plan
- Lot 3017910049 (mixed use, S2), Throop WEST side, front wall x = -10.7, door at z = 148, straight across from Coyotto. Real map only.
- Door 12:00 to 02:00, shutter outside those hours. Name LAST QUARTER (note: the arcade PAGE's neon says LOST QUARTER).
- Room reuses arcade/src (room.ts, cabinet.ts, art.ts, phonyix.ts, stab.ts); content and games load by dynamic import on first entry.
- Games run in a same-origin about:blank iframe over the room, so keys reach them and never the city.
- Money: the wallet holds whole dollars only, so a quarter is a `quarter` item; $1 changes into 4 (cash -$0.25 per play on average).
- `VITE_ARCADE=0` or a non-hosted build: nothing installed.
