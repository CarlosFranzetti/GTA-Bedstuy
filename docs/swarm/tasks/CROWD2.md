# CROWD2 (seat Imani Reyes): the Coyotto crowd dressed, Miss Verna, light, poses, pad (26-27 Dec 2026)

STATUS (27 Dec, about 02:05 UTC): done. Behind `VITE_CROWD`, OFF. Pictures `docs/swarm/teams/sheets/crowd2-*.jpg`, seen (low tier,
software drawing). Seat time note: two bakes and three short rocket test runs ran 00:57 to 01:03 while the release lock was up.

## Bar at 10 p.m. on a Friday, switch on against off (same two views; `--only measure`)
| | street view | close view |
|---|---|---|
| low, off | 232 draws, 498,643 tris | 219, 470,703 |
| low, on | 247, 519,593 (+15, +21k) | 224, 486,868 (+5, +16k) |
| medium, off | 401, 1,008,159 | 358, 917,708 |
| medium, on | 401, 1,017,459 (+0, +9k) | 348, 964,882 (-10, +47k) |
The low street view is 5 draws over the +10 asked. Everybody outside the bar no longer casts a sun shadow (before that: +23 and +13).
Strangers differ between runs, so treat a few draws either way as noise.

## Weak, seen
- The dancing reads as lively gesturing more than dancing, and whoever reaches the door first dances (often two in dark clothes).
- The rust suit needs Business_Male_05 to be loaded; outside the bar Rafa usually has Male_Adult_17 in orange and brown.
- Flowered shirt, waistcoat dots and sequins only show within a few metres. Painted scarf and buttons are flat.
- The mended elbow is on the back of one sleeve: not seen in a picture. Weekend hat, hoops: not seen close up from behind.
- Not looked at: high, a phone, a real graphics card, movement in motion (dance, hands), the pad line under the buttons.

## What
- Six new bodies, painted at the bake by `scripts/rocketbox-couture.mjs` (entries with `dress` at the END of `rocketbox-cast.json`; rows at
  the end of both `index.json`): Dressed_Satin (emerald blouse, black skirt, boots, belt, hoops), Dressed_Coat (camel long coat, blue scarf,
  burgundy bob, wide hat), Dressed_Cream (cream suit, flowered shirt), Dressed_Waist (wine satin shirt, dotted waistcoat, older, stocky),
  Dressed_Jumpsuit (sequinned blue, silver-violet hair, hoops; Thursday to Saturday only), Neighbor_Verna (her own, faded, a mended elbow).
  Sources: Microsoft Rocketbox (MIT) Female_Adult_15, _14, _13, _02, Business_Male_01, _04; faces Military_Female_02, Military_Male_01,
  Business_Female_04, and Pilot_Female_02 for Verna (head pictures only, no uniform).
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
