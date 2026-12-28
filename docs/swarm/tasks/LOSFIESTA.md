# LOSFIESTA and BERSERKER (the lead), 27 Dec 2026: two cameos, bodies done, demos only

- Bake: `node scripts/rocketbox-bake.mjs <avatar folders> cameo/losfiesta LosFiesta_Male` and `... cameo/berserker Berserker_Male` (needs Male_Adult_10, 20 and 08 from microsoft/Microsoft-Rocketbox: Export/*.fbx, Textures/*_head_color, *_body_color, *_opacity_color).
- `headMesh` in the cast list sets another avatar's whole head on a body (the neck seam must sit inside a collar). Colours of each look: `LOOK` in `scripts/rocketbox-losfiesta.mjs` and `-berserker.mjs`; a new outfit is a new row there (or a second picture, as MCBIBBIMS5 did).
- The mark on the track suit is our own zigzag, not the maker's.
- Berserker's cart: `scripts/dev/berserker-cart.ts` (built in code, no maker's mark; screens to its right side) and `holdOn`, the arm that pulls it.
- Pictures: `scripts/swarm-render.sh node scripts/dev/losfiesta-shoot.mjs <out> --q medium [--only coyotto,cart,afterloft]`; sheets `SHEET=losfiesta-sheet ... grip-sheet.mjs <out> [--query who=berserker] --views all`.
- DONE 27 and 28 Dec (FRIENDS1 to 3; the owner: "put the two of us into the game", "He's in it"). Was: into `cameo/rocket` and `rocketNamed.ts` as McBibbims is; Los at the club decks, at Coyotto, in the record shop and walking; Berserker walking, some days with the cart (wheels must turn, cart must not cut corners or block doors); never hurt.
