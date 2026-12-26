# CLOTHESOPT: more clothes for the realistic bodies, options with pictures (seat Noor, 26 Dec)

Status: DONE as a study. Nothing shipped changes (`src/` untouched). The owner has not seen the sheets. Close level only; not seen in the running game.

## Sheets (`docs/swarm/teams/sheets/`, game's renderer in a studio light: front, side, back, walking, close)
`clothesopt-A.jpg`, `-A-woman.jpg`, `-B.jpg`, `-B-woman.jpg`, `-C.jpg`, `-C-woman.jpg`, `-D.jpg`, `-builds.jpg` (slim 20.5 and heavy 33.5).

## Result
| | what | looks | triangles, draws | extra download per outfit | picture memory (today 9.3 MB) | time to dress (software box, one block) |
|---|---|---|---|---|---|---|
| A | his head and hair on another man's clothed body | real; neck join not visible in the pictures | 7,200 to 8,500, 1 | 210 to 300 kB (about half on low) + 5 kB mask | 9.3 MB | 65 to 115 ms |
| B | top of one, trousers or boots of another | mixed: clean with work trousers, his own jeans, women's skirt and sport bottoms; other donors' jacket or shirt hem shows as a band; ragged sawtooth edge on her shirt | 7,800 to 9,200, 1 | 210 to 530 kB | 18.7 MB (28 with shoes) as built | 80 to 310 ms (470 with shoes) |
| C | jacket, hoodie, coat, shirt, tee made by code from his own body | weak: mostly his own jacket recoloured; collar shards; hood is a flap; coat skirt is a flat tube; shirt and tee pass at street distance only | 8,600 to 9,300, 1 | none | 18.7 MB as built | 230 to 300 ms |
| D | CC0 garments from MakeHuman, pushed onto the body | broken on him (holes, his jacket through it, puffed shoulders); sweater on her is half way there | 15,400 to 16,200, 1 (over budget) | 1 to 2 MB as downloaded, far less baked (not measured) | 18.7 MB | 35 to 50 ms |

- One mesh and one draw in every case. Builds: all go through the game's own build shaping and hold. Damage: blood is only drops and pools on the
  ground (`game/combat/blood.ts`), so clothes change nothing.
- Count for a shop with A: adult bodies in the cast, other than the wearer's own: men 18 (two are builders' vests), women 11 (two are uniforms, one a
  hijab). Six tried for him, four for her. The game's recolouring could give each several colours (not tried on composed bodies). The library has a few
  more men and women not baked; most of its 115 are barred by badges or lettering (RP-CAST).
- B count: (tops with a short hem) x (clean trousers); perhaps 3 or 4 extra trousers a sex. Estimate, not measured.
- A sells whole OUTFITS. The shops' catalogue (tops, layers, bottoms, shoes) was made for the old bodies and has no match under A; only hats, hair ideas
  and colours carry over.
- A faults seen: a deep-skinned donor's hands stay a shade darker than Pedro's (measured match too weak). A body with a hood up or a hijab (large neck
  ring: Male_Adult_18, Female_Adult_06) was not tried and may not take another head.
- D sources: MakeHuman asset packs, per pack CC0 (shirts01, pants01, shoes01, suits01, hats01) or CC BY (shirts02, shoes02, shoes03 and others), listed at
  static.makehumancommunity.org/assets/assetpacks.html. Fisherman sweater (MargaretToigo, CC0) and polo (namuhekam, CC0) used for the test only, kept out of
  the repository. Quaternius (CC0) is stylised low poly: wrong look, not tried. Sketchfab not checked file by file.

## Work left to ship A (estimate: 2 to 3 seats)
1. Into `src/` as its own file behind the shop switch: compose picture and mesh, spread over frames or cache; mid and far levels; hand shapes (vertex
   numbers change, so fist, grip and gun need remapping); hand skin match; recolour mask.
2. Catalogue and shops: outfits with prices, try-on, save; `styleSpec`/`Player.restyle` for the realistic player.
3. Check in the running game, in cars, on a phone. B later: 1 to 2 more seats, clean pairs only.
C to look good: 3 or more seats with no certainty. D: a proper fitter from the MakeHuman base mesh and hand cleaning per garment, 3 to 5 seats.

## Code (study only): `scripts/dev/clothesopt/`
`mix.ts` (`headOn`, `split`, `garment`, `fitted`), `sheet.html`, `necks.mjs` (neck join of the 39 baked people: about 22 points at 0.81 to 0.86 of height).
`SHEET=clothesopt/sheet SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/grip-sheet.mjs <out> --views "A;Aw;B;Bw;C;Cw;D;builds"`.
View D needs `tmp/{sweater,polo}.{obj,png}` beside the page (MakeHuman `shirts01_cc0.zip`).

## Recommendation for the owner
1. Take option A: Pedro keeps his own head, hair and face and puts on another person's whole outfit, and in the pictures it looks as real as the rest of the game.
2. That gives a shop about eighteen outfits for him and about eleven for a woman, without downloading anything from outside.
3. The catch is that the shops would sell complete looks (the suit, the denim, the hoodie) rather than a top here and trousers there.
4. Mixing tops and trousers can come later for a few pairs that join cleanly, but I would not make jackets by code or borrow free garments, because both look fake today.
5. It is about two or three work sessions to make it playable, and it has not yet been seen in the game or on a phone.
