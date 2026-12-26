# HASIDIC: the Hasidic neighbours on the realistic bodies (seat Dalia Ferrante, 26 Dec)

STATUS: the MEN are built, baked (full and low), wired into the crowd and seen on a sheet page. THE WOMEN ARE NOT STARTED (they keep our old
generated bodies and dress). Children keep ours.

## Looked at (words only; no pictures kept, nothing traced)
- https://www.israel.com/jewish-life/why-do-hasidic-jews-wear-black (read): weekdays a black brimmed hat over a skullcap, a long black coat (rekel),
  white shirt and dark trousers, in many groups no tie; women covered arms, legs and neckline, married women cover their hair; groups differ.
- Search excerpts only, pages not opened: en.wikipedia.org/wiki/Hasidic_Judaism (rekel on weekdays, payot; women sheitel, tikhl, shpitzl, beret, hat),
  en.wikipedia.org/wiki/Head_covering_for_Jewish_women.
- Portrayed as ordinary neighbours: faces are the photographs as they are (no nose or feature is touched), no lettering of any kind, no jokes.
  Fur hats (shtreimel) and silk coats are Sabbath dress and are not used.

## How it is built
- `scripts/rocketbox-hasidic.mjs` (cast entry `"kit": "hasidic"`): paints white shirt, black trousers and shoes; adds coat (closed, V at the neck,
  to about the knee), collar, lapels, buttons, wide-brim round-crown hat, beard and moustache, sidelocks, glasses where asked. Its scaffolding is a
  copy of rocketbox-mcbibbims.mjs's coat and hat code (not shared, so the cameo cannot break).
- Cast: `Hasid_Male_01..05` = Male_Adult_10 (young, slim), 08 (average, glasses), Delivery_Male_01 (heavy, reddish beard), 05 (stocky, older, grey,
  glasses), 20 (average, near-black). Beard colour, length, glasses are entry fields.
- Game: index tag `hasidic` = own-dress body (`isDressed`). Never dealt to anyone else, no recolour, no hat put on. `rocketPick` returns the spec id
  for Hasidic women, children, and men before a body has arrived, so `Pedestrian` builds OUR body as that person. BEFORE this seat the crowd's
  Hasidic men and women were given ordinary realistic bodies and clothes in "New" mode (rocketPick did not leave them out).
- Stock: fetched when one is first dealt, one at a time; up to 5 held (2 on phone), never rotated (`STOCK[tier].dressed`, `wantDressed`).

## After a bake
    node scripts/rocketbox-bake.mjs <src> public/rocket Hasid_Male_01 ... 05
    WRITE_HAND_FIT=1 npx vitest run tests/unit/entities/rocket-hand-fit.test.ts     (a bake drops the stored hand places)

## Measured
- Full: close 7,679 to 8,493 triangles, mid about 2,500, far about 645, one mesh. Files 205 to 317 kB (the older man is over the 250 aim);
  low set 114 to 139 kB. Masks about 4 kB.
- Tests: rocket-*.test.ts (rocket-hasidic.test.ts new). Changed pins: rocket-looks "39 bodies" -> 44; rocket-move reads a string from rocketPick as
  "ours".
- Sheet: `SHEET=hasidic-sheet SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/grip-sheet.mjs <out> --views "all,side,back,faces,walk,profile"`.
  Street: `scripts/swarm-render.sh node scripts/dev/hasidic-ingame.mjs <out>`.

## Seen
- `docs/swarm/teams/sheets/hasidic-{front,side,back,faces,walk}.jpg` and `hasidic-street.jpg` (running game, real map, low, software drawing: the five
  dealt through the crowd's own hook and STOOD there for the lens; 230 draws, 428,556 triangles, no page errors).
- In play with the hj-man weight raised in the page to 0.5, two 220 m moves gave only 3 Hasidic pedestrians of 35 and none yet in the new dress:
  people already standing keep our old bodies until they are recycled, and at the normal 7 percent share (half men) expect about one man at a time.

## Weak (seen)
- Sidelocks read as flat ribbons close up; the beard is a shell with a hard outline, the moustache sits on it as a separate piece.
- In a stride the coat's front stretches into a flap over the leading leg.
- Young man (01): his photographed skin reads yellow under the sheet light even with a slight cool tint.
- No pram in the props, so none; pairs are whatever the crowd already does.

## Next
- Women (at least four): one shared cut, patterns and colours, tights, flat shoes, wig/scarf/hat; a skirt that swings, weights made at the bake.
