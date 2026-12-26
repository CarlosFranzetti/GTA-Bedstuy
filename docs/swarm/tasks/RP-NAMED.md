# RP-NAMED: our own people on the realistic bodies (seat Theo Baptiste, 26 Dec)

Behind `?rocket=1` only. Code: `src/entities/models/rocketNamed.ts`; hook `personSwap` in `pedMesh.buildPerson` (null while off);
`Player.setFirstPerson` scales the head bone on a realistic player. Tests `tests/unit/entities/rocket-named.test.ts` (9).
Sheets: `SHEET=rp-named-sheet SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/grip-sheet.mjs <out> --views "cast~set=cast~shot=front;..."`
(sets cast, cast2, more; shots front, 3q, faces). In game: `scripts/dev/rp-named-ingame.mjs`. Measure: `scripts/dev/rp-measure.ts`.

## Lines for src/main.ts (the lead's)

Delete the line `if (import.meta.env?.VITE_HOSTED === '1') await (await import('@/entities/rocketSwitch')).maybeEnableRocket(quality);` and put
this BEFORE `const player = new Player(`:

    if (import.meta.env?.VITE_HOSTED === '1' && await (await import('@/entities/rocketSwitch')).maybeEnableRocket(quality, scene)) await (await import('@/entities/models/rocketNamed')).enableRocketNamed();

## Rules used
- Named people: one fixed body each (table `NAMED`), same in every outfit, clothes in their spec's colours (toned a little). Strangers: RP-JOIN's
  colour rules. Player without a cast: one body per background (`PLAYER_BODY`), one build through every outfit.
- Skin: the spec's colour is asked and RP-JOIN's curve keeps each face within a few steps of its photograph. A spec darker than L* 50 only gets a
  face photographed brown or deep (dark elders: a grown face with grey hair).
- Hair tinted only where asked (tint bled onto chins and foreheads). Glasses and sunglasses pieces off (`BROKEN_PIECES`).
- Own body kept: teenagers, the Hasidic neighbours. Children: child bodies, plain, no hats or bags.
- Officers: three bodies, one dark navy, plain cap, no badge. They share faces with Remy (Male_Adult_12) and Clem (Business_Male_05).

## Checked (26 Dec)
- `tsc` clean; `rocket-named.test.ts` 9 of 9.
- Pictures `docs/swarm/teams/sheets/rp-named-{front,3q,faces,others,ingame}.jpg` (old row above new row on the sheets).
- In game (real map, software drawing, page at low with the people forced on): switch on, 33 of 35 pedestrians realistic, player realistic, no page
  errors. Draw calls off -> on: start 245 -> 246 / 254, front 304 -> 253..285, behind 247 -> 209..249; triangles 438k..482k -> 395k..525k
  (the crowd differs between runs, so these are not a like-for-like cost).

## Not done, not verified
- Car entry, vault, held things and changing clothes in the running game: poses tested in node only.
- Mohammed's scene in `Cutscenes.ts` borrows a street pedestrian, so his fixed look is not shown there (cutscene actors are not changed).
- Shopkeepers and room people were not photographed in their rooms. The dressing time of one person was not measured in a browser.
- The old body is still built, then thrown away, for each swapped person.
- The player's glasses, bags and canes are not on the new bodies. The DJ's purple cannot show (RP-JOIN: a hood body's top cannot be recoloured).

## The set's gaps (for RP-CAST)
- Women photographed brown or deep: 2 (Business_Female_01, Female_Party_02). No brown or deep elder, man or woman. No East Asian man.
  No Filipino face. No girl photographed brown or deep. These are why Odette, Clem, Hollis and Akira are weak.
- Male_Child_01's jumper has a faint chest print. Afro edges are ragged.

## For the owner of rocketDress / rocketBuild / rocketHats
- Glasses draw as one bar across the face. Please export the template-to-BodySource and bent-hands helpers (`sourceOf`, `BentHands`).
- `installRocketLooks` / `stepRocketLooks` are not called by anything in this branch: the crowd's looks need wiring by their owner and the lead.

## Old body against the realistic one (rest pose, close level; scripts/dev/rp-measure.ts)
**Men** (mean of 10 old, adults of average build, against the set's adults in trousers)

| measure | ours (old) | realistic | old / realistic | old clothes over skin |
|---|---|---|---|---|
| stature m | 1.81 | 1.78 | 1.01 |  |
| head (chin to crown) / stature | 0.141 | 0.141 | 1.00 |  |
| shoulder breadth / stature | 0.278 | 0.277 | 1.00 |  |
| shoulder joints apart / stature | 0.208 | 0.231 | 0.90 |  |
| hip breadth / stature | 0.234 | 0.201 | 1.16 |  |
| neck width / stature | 0.111 | 0.104 | 1.07 |  |
| hand length / stature | 0.114 | 0.110 | 1.04 |  |
| foot length / stature | 0.174 | 0.164 | 1.06 |  |
| leg (hip joint height) / stature | 0.530 | 0.493 | 1.08 |  |
| chest width clothed cm | 39.4 | 34.7 | 1.14 | +3.9 cm |
| chest depth clothed cm | 29.4 | 27.4 | 1.07 | +3.2 cm |
| waist width clothed cm | 40.5 | 34.9 | 1.16 | +7.1 cm |
| waist depth clothed cm | 29.2 | 27.9 | 1.04 | +4.3 cm |
| thigh width clothed cm (one leg) | 16.4 | 17.1 | 0.96 | +0.4 cm |
| thigh depth clothed cm | 21.4 | 20.9 | 1.03 | +1.8 cm |
| trouser hem width cm (one leg) | 10.2 | 12.4 | 0.83 | +0.0 cm |
| trouser hem depth cm | 14.1 | 14.0 | 1.01 | +0.2 cm |

**Women** (mean of 10 old, adults of average build, against the set's adults in trousers)

| measure | ours (old) | realistic | old / realistic | old clothes over skin |
|---|---|---|---|---|
| stature m | 1.68 | 1.65 | 1.02 |  |
| head (chin to crown) / stature | 0.144 | 0.132 | 1.09 |  |
| shoulder breadth / stature | 0.256 | 0.243 | 1.05 |  |
| shoulder joints apart / stature | 0.181 | 0.198 | 0.91 |  |
| hip breadth / stature | 0.256 | 0.198 | 1.29 |  |
| neck width / stature | 0.109 | 0.075 | 1.45 |  |
| hand length / stature | 0.112 | 0.113 | 1.00 |  |
| foot length / stature | 0.172 | 0.146 | 1.18 |  |
| leg (hip joint height) / stature | 0.505 | 0.532 | 0.95 |  |
| chest width clothed cm | 34.2 | 26.3 | 1.30 | +4.0 cm |
| chest depth clothed cm | 28.0 | 21.9 | 1.28 | +5.2 cm |
| waist width clothed cm | 36.5 | 26.5 | 1.38 | +6.0 cm |
| waist depth clothed cm | 27.9 | 20.4 | 1.37 | +5.6 cm |
| thigh width clothed cm (one leg) | 16.0 | 15.4 | 1.04 | +0.3 cm |
| thigh depth clothed cm | 20.7 | 18.2 | 1.14 | +1.2 cm |
| trouser hem width cm (one leg) | 11.0 | 10.6 | 1.03 | +0.0 cm |
| trouser hem depth cm | 13.5 | 13.1 | 1.03 | +0.0 cm |

What it says for any old body still shown: hips too wide (men 1.16, women 1.29 of the real), women's neck much too thick (1.45) and feet too long
(1.18), waists and chests 14 to 38 percent wider clothed, shoulder joints too close together (0.90), men's legs long (1.08). Heads, hands,
thighs and trouser hems are about right. (Clothing adds 3 to 7 cm at chest and waist on the old body.)

`tests/unit/entities`: 1,446 passed, 14 skipped; one file fails to load (`rocket-move.test.ts`: no meshopt decoder set; RP-MOVE's test).
