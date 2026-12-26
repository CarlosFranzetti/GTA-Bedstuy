# FACEHUNT (seat: Imani Okafor): faces the cast is missing

26 Dec 2026. Own worktree. Status: candidates baked and shown on one sheet; nothing in the game changed. The owner picks.

- Sheet: `docs/swarm/teams/sheets/facehunt-candidates.jpg` (today beside A and B; head at 1.2 m and body at 6 m, front and three-quarter).
- Candidates: `docs/swarm/teams/candidates/facehunt/` (and `low/`), same format as `public/rocket`. Not deployed (docs are left out).
- List: `scripts/rocketbox-facehunt.json`. Bake: `CAST=$PWD/scripts/rocketbox-facehunt.json node scripts/rocketbox-bake.mjs <avatar folders> <out> <Name>`.
  New entry words: `src` (body from that avatar), `headFrom` (face picture from another), `tint`, `older` (`scripts/rocketbox-age.mjs`).
- Sheet page `scripts/dev/facehunt-sheet.html`: its "today" column needs `rocketNamed.ts`, so it was run from a copy of commit a0c8fdb4.

## Rocketbox again
All 115 preview pictures looked at. RP-CAST did not list: East Asian men `Business_Male_02`, `Male_Adult_09`; East Asian woman
`Business_Female_03`; older light-skinned man `Gardener_Male_01` (same face picture as `Male_Adult_05`, already in).
No Black elder, no heavy woman and no teenager was seen. Head pictures share one layout, so lines and grey can be worked in place.

## Candidates (glb bytes, close triangles)
| file | for | made from | bytes | tris |
|---|---|---|---|---|
| Elder_Female_01 / 02 | Odette | Business_Female_01, lines, grey hair, shape; 02 stronger and whiter | 311,736 / 331,984 | 8,498 |
| Elder_Male_01 | Clem | Business_Male_05, aged | 223,868 | 7,164 |
| Elder_Male_02 | Clem | the same body with Male_Adult_12's deep face, aged | 218,252 | 7,164 |
| East_Male_01 / 02 | Akira | Business_Male_02 as is / Male_Adult_09, tee print flattened | 227,108 / 291,444 | 7,448 / 7,428 |
| East_Female_01 | Adele | Business_Female_03, skin a little warmer | 267,056 | 8,444 |
| East_Female_02 | Adele | Medical_Female_01 (nurse whites) with Business_Female_03's face | 256,484 | 8,328 |
| Elder_Male_03 | a neighbour | Business_Male_02, aged | 251,592 | 7,448 |

## If he picks (lead)
1. Copy the chosen `.glb` and `.mask.png` (both sizes) to `public/rocket`, add their rows to both `index.json`, and their entries to
   `scripts/rocketbox-cast.json` (else the next bake drops the rows).
2. In `rocketNamed.ts`: change `body:`; delete `skin:` (Adele, Akira), `hair:` and `hat:` (Odette, Clem: the grey is in the picture).
3. Add the new names to `RESERVED`, or strangers will wear them too. Elder_Male_01 has the face of an officer body (Business_Male_05).

## Not verified
Candidates were not seen dressed by the run-time colour rules, in the game, on a phone, or walking. Far level not looked at.
East_Male_02 keeps a tattoo of characters in the source picture. Ragged hair-card edges on East_Female_01 and 02.
Male_Adult_09, Elder_Male and hands were judged from the sheet only.

## Other sources (none used)
| source | licence as stated | what | verdict |
|---|---|---|---|
| Microsoft Rocketbox, github.com/microsoft/Microsoft-Rocketbox | MIT, "Copyright (c) 2020 Microsoft" | whole figures | used |
| MakeHuman skin packs, static.makehumancommunity.org/assets/assetpacks/skins01.html and skins02.html | listed "CC0" | skin pictures only (old: OnlyTheGhosts female and male, jartur69 male; African middle age: Mindfront male; no older African woman listed) | possible donor of detail; other picture layout; not tried |
| Poly Haven | CC0 | 522 models through its API, none tagged human | nothing |
| OpenGameArt "old lady" by CDmir, opengameart.org/content/old-lady | CC0 | rigged fantasy figure, sitting animation only; size not stated; not downloaded | not fit |
| Ten24 and 3D Scan Store free heads; Lee Perry-Smith head (CC BY 3.0) | restricted / CC BY | scans of real people | out |
| Renderpeople free models | own terms, no redistribution | scans of real people | out |
Sketchfab was searched by web search only (nothing realistic and fitting seen, not exhaustive); Smithsonian not checked.
