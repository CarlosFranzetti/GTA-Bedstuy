# MCBIBBIMS5 (seat Teodora Vance): McBibbims, two outfits (26 Dec 2026)

STATUS: both outfits built and seen (sheet page and the running game, low tier, software drawing). Face, build and coat shape unchanged.

## What
- MORNING (04:00 to 10:00, the door): butter yellow coat and hat, painted for light cloth; plaid shirt, black trousers and shoes. It is the baked atlas.
- NIGHT (21:00 to 04:00, flyers): all black (cotton coat, mottled felt hat, ribbed band, sheen on the snaps); the plaid shirt stays.
- One mesh, one draw, no second model: `mcbibbims_male.night.webp` holds only the texels that differ (4,582 bytes; low 3,312). The game lays it over a copy
  of the atlas and swaps the material's picture (`src/entities/models/cameoOutfit.ts`). The copy is a second atlas-sized texture on the card at night.
- THE SHIRT: `SHIRT.morning` / `SHIRT.night` in `scripts/rocketbox-mcbibbims.mjs`. Change one, bake again; nothing else.
  `node scripts/rocketbox-bake.mjs <avatar folders> cameo/rocket McBibbims_Male` (the re-bake before any change was byte-identical to what shipped).
- No tattoos on the hands (owner); the neck keeps them. Hand shape and how things are held: seat HANDS2, not touched.
- Changing: only unseen. Seen at 04:00 or 21:00 he keeps the old clothes and walks a few steps off; out of the camera's view he is removed and put down
  again once the new spot is out of view too. "Seen" is the camera's view within 80 m; walls are not asked about, so behind a wall counts as seen.
- Trousers through the coat: the back of the trouser leg under the coat is drawn in. Counted over a stride by `?view=poke` of the sheet page:
  478 px before at the worst frame (971 in all), 1 px after (1 in all). None at the brisk pace, before or after the final bake.
- Simple body (phones, Classic): same two colour sets (`MCBIBBIMS_NIGHT_SPEC`).

Pictures `docs/swarm/teams/sheets/mcbibbims5-*`.

## Open
- "Mission passed" banner claim: not yet checked. `scripts/dev/cameo-check.mjs`: not yet run again.
- Weak: see the report; not seen on medium, high, a phone or a real card. Nobody watched the walk-off in a picture (a test drives it).
