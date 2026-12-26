# FACESIN (seat Ngozi Ferreira): the picked faces join the set

26 Dec 2026. Done in node; no picture yet. Owner's yes: Odette = Elder_Female_02, Clem = Elder_Male_02, Akira = East_Male_01, Adele = East_Female_02; Elder_Male_03 an elder in the crowd.

- The five are baked with the current bake, both sizes; rows in both `index.json` and entries in `rocketbox-cast.json`. No existing glb or mask changed. 34 -> 39 bodies.
- Bytes (full / low): elder_female_02 330,772 / 142,948; elder_male_02 218,808 / 111,380; east_male_01 227,712 / 118,388; east_female_02 256,996 / 125,252; elder_male_03 251,972 / 124,088.
- Sources: scratchpad `facesin/src` (Business_Male_02 and Business_Female_03 fetched again from the MIT repository).
- `rocketNamed.ts`: the four bodies; hand skin, hair and Clem's hat dropped (`hat: null`); in RESERVED. Odette's body is pinned by the stock as before (`pinnedBodies`).
- Tests: rocket-* 217 of 217, `tsc` clean. Numbers changed: 34 -> 39 (looks); rocket-move draws 400 crowd picks, not 200 (three old women now, and 200 drew only two).

## Open
- `rocketStock.ts` line 328 keeps only the player's and Pedro's bodies out of the street crowd, so strangers can still be dealt Odette's, Clem's, Akira's and Adele's bodies (RESERVED covers only `personFor`).
- Not seen dressed by the game's code. Adele's hair edges not looked at (the bake's card-normal fix applies to her; no `hem` or `lock` added).
