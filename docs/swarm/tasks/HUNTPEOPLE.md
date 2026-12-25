# HUNTPEOPLE (seat: Noor Halvorsen), open equivalents for people

25 to 26 Dec 2026. Research and intake only. Nothing added to src/. Sheet: `docs/swarm/teams/sheets/hunt-people.jpg`
(the makers' own thumbnails and preview renders, NOT seen on our bodies or in our game).
Files (outside the repo, about 1.4 GB, lost if the container is replaced):
`/tmp/claude-0/s/790617274491/scratchpad/hunt-people/` (`mh/*.zip`, `rocketbox/`, `fabric/`).

## Use these first

1. MakeHuman community CC0 clothes (shirts01, suits01, pants01, hats01). Made for base mesh hm08, which ours is.
2. MakeHuman CC0 hair (hair01), then CC BY hair02 (afro, braided rows: what the CC0 set lacks).
3. CC BY shoes (shoes02): real sneakers, about 1,500 to 5,000 triangles.
4. Fabric: Poly Haven and ambientCG (CC0) for denim, jersey, fleece, wool, corduroy, leather.
5. Microsoft Rocketbox (MIT) as the quality yardstick, and possibly a few whole characters. A different rig and mesh.

## Ranked list

"Near 2008 big-budget" is my judgement from thumbnails and previews (10 = it), not measured.

| # | What | Author, URL | Licence, where its text stands | Format, size | Rig / fit | Near |
|---|---|---|---|---|---|---|
| 1 | Rocketbox: 40 adults (also Children, Professions) | Microsoft, github.com/microsoft/Microsoft-Rocketbox | MIT, `LICENSE.md` in the repo root (read) | FBX; 4 measured: 6,460 to 8,732 tris; 2048 TGA colour, normal, specular for head and body, plus opacity | 81-bone 3ds Max Biped; own mesh and UVs. Needs a retarget to our 12 bones and a second character path; clothes are painted into one body texture, so no mixing of outfits | 7 |
| 2 | MakeHuman suits01 (8), shirts01 (10), pants01 (4), hats01 (6) | M. Toigo, Cortu, Elvaerwyn and others; static.makehumancommunity.org/assets/assetpacks/<pack>.html | CC0 per asset in `packs/<pack>.json` inside each zip | .mhclo + .obj + png; tris: shirts 1,352 to 8,232; suits 10,062 to 27,938; pants 392 to 10,912; hats 771 to 11,264 | .mhclo ties each vertex to hm08 vertices, so it follows our 25 shapes if fitted at bake time on the full mesh before decimation. NOT TRIED. Needs decimation (about 1,000 to 2,500 close) | 5 (suits 6; plain textures) |
| 3 | hair01 (25) | Toigo, culturalibre, punkduck, Elvaerwyn, Cortu, others; same site | CC0 per asset in `packs/hair01.json`; some file headers disagree (below) | 576 to 91,392 tris, median 4,432; alpha-card png | Fits hm08 head. Alpha cards need alpha test and sorting; our hair is solid caps | 6 |
| 4 | hair02 (21) | Elvaerwyn; same site | CC BY per asset in `packs/hair02.json` | 1,468 to 98,660 tris, median 5,041 | As above | 6 |
| 5 | shoes02 (24) | punkduck, Mindfront, culturalibre, Elvaerwyn and others | CC BY per asset in `packs/shoes02.json` | 1,384 to 153,938 tris; pick the low ones | hm08 feet | 6 |
| 6 | System assets + system clothes and hair materials | MakeHuman team and contributors | CC0 (pack json; static.makehumancommunity.org/about/license.html) | already on disk for FACES6 (`scratchpad/mhskin/sys.zip`); 16 clothing and 38 hair materials | hm08 | 5 |
| 7 | skins01 (female), skins02 (male) | community; same site | CC0 by the pack page (NOT downloaded, per-file not read) | 104 MB, 76 MB | Same UVs as the FACES6 bake: more face variety at once | 6 |
| 8 | eyebrows01 (14), bodyparts05 beards (5) | Mindfront; others | CC0 per json | brows 14,000 to 42,000 tris (far too heavy: use as a texture source only); beards 878 to 10,432 | hm08 | brows 2 as mesh, beards 5 |
| 9 | Poly Haven fabrics (43 in "fabric"), ambientCG fabrics (107 results) | polyhaven.com/license, docs.ambientcg.com/license | CC0 (ASSETS-INTAKE read both) | 1k taken: 6 Poly Haven colour maps, 5 ambientCG sets | Tile into our clothing painters (`pedBodyHi.ts` already uses some) | 8 as surface |
| 10 | Quaternius Universal Base Characters | quaternius.com/packs/universalbasecharacters.html | page names CC0 (full text not read) | about 13k tris, FBX/glTF, 20 hairstyles; NOT downloaded | own rig; stylised proportions (inferred from "Superhero/Regular/Teen") | 3 |
| 11 | Sketchfab head scans, CC BY (e.g. Jon Tojek headscan) | sketchfab.com | per listing; login needed; NOT verified on the page | 100k+ tris | one person's likeness: poor fit, and a real face | list only |

Animation: nothing better than what we have was found. CMU stays. 100STYLE (CC BY 4.0, already noted in CREDITS) is the
next source if styles are wanted. Rocketbox's 417 animations were not in the cloned `Assets` tree; not checked.

## Licence traps found

- Many MakeHuman `.mhclo` / `.mhmat` headers carry old exporter boilerplate "AGPL3" while the pack's json says CC0 or CC BY
  (system clothes materials' `.mhmat` headers say AGPL too). The json is the newer per-asset statement and MakeHuman's licence
  page says core assets are CC0. UNCERTAIN for single files: before shipping any one asset, open its repository page and
  record it in CREDITS; ship meshes and textures only, never the header text or code.
- Some community items are fan copies under a free licence label: by name `elvs_lara_hair`, `punkduck_kill_bill_shoes`,
  `elvs_zombie_killer_sneakers` (judged from the names only), and `toigo_maga_hat` (a real political mark). Do not use.
  Real brand shapes and logos on sneakers: check each texture first.

## Rejected

- Renderpeople, including its CC BY Sketchfab listing: its own terms bar any transfer or sublicensing (search summary of
  the terms, not the full text). CC BY-NC listings. CGTrader / TurboSquid scans (paid terms).
- Mixamo, LaFAN1, Bandai Namco (already ruled out). Anything taken from a game.
- Blender Studio characters: the site answered 403 here; licence NOT verified, not downloaded.
- Not looked at: Smithsonian and museum scans, OpenGameArt realistic humans (a search showed only low-poly ones).

## Not done

No asset fitted to our bodies or rendered in our engine. Triangle counts for MakeHuman items count obj faces split into
triangles. Rocketbox previews are Microsoft's renders.
