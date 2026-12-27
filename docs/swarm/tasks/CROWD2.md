# CROWD2 (seat Imani Reyes): the Coyotto crowd dressed, Miss Verna, light, poses, pad (26-27 Dec 2026)

STATUS (01:05 UTC, 27 Dec): code and bodies done and committed, `tsc` clean, rocket tests green. Pictures and draw counts NOT taken yet:
the release lock was up from 00:57. Still behind `VITE_CROWD`, OFF. To finish: `scripts/swarm-render.sh node scripts/dev/crowd-shoot.mjs
<out> --only lineup | bar,regulars,day | measure [--off] [--q medium]`.

## What
- Six new bodies, painted at the bake by `scripts/rocketbox-couture.mjs` (entries with `dress` at the END of `rocketbox-cast.json`; rows at
  the end of both `index.json`): Dressed_Satin (emerald blouse, black skirt, boots, belt, hoops), Dressed_Coat (camel long coat, blue scarf,
  burgundy bob, wide hat), Dressed_Cream (cream suit, flowered shirt), Dressed_Waist (wine satin shirt, dotted waistcoat, older, stocky),
  Dressed_Jumpsuit (sequinned blue, silver-violet hair, hoops; Thursday to Saturday only), Neighbor_Verna (her own, faded, a mended elbow).
  Sources: Microsoft Rocketbox (MIT) Female_Adult_15, _14, _13, _02, Business_Male_01, _04; faces Military_Female_02, Military_Male_01,
  Pilot_Female_02 (head pictures only, no uniform).
- Tag `dressed`: fetched and worn by name only, never dealt to a stranger, let go when the bar is far (`rocketStock.unwant`). Never on phones.
- Other looks are colour changes on bodies the set already had (rust suit, cream dress, jewel colours). Jo, Lou, Marco, Femi, doorman casual.
- Regulars: `wear` 0.95 (faded, rubbed) and jacket and trousers that do not match.
- `NightLights.frontLamps`: one low pooled lamp (0.2 of a street lamp) before the front; no light added to the scene; not on phones.
- Pad: B (unused on foot) tap $1, hold $5, hold longer $20, on letting go.
- A pair dances in front of the door on busy nights; couples' hands are set from the two shoulder heights.
- NOT built: an arm round a shoulder (one shoulder pose cannot place a hand on a shoulder without clipping).

## Sizes (bytes of glb; masks add 2 to 5 kB)
full 232,908 to 259,000; low 123,000 to 139,000.

## Known red, not ours
`tests/unit/game/npc/mcbibbims.test.ts` "only the loader reaches his files": `interiors/shops/deli.ts` and `waxFront.ts` import the flyer (WAXSHOP).
