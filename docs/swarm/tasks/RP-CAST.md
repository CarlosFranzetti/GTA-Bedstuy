# RP-CAST (seat: Marisol Quint): the cast of real people, version 2 of the file format

26 Dec 2026. Own worktree. Charter `docs/swarm/teams/REALPEOPLE.md`. Status: 34 people baked in both sizes; what is open is in the last section.

## Format, version 2 (what RP-LOOKS and RP-MOVE code against)

`public/rocket/index.json`: array, one entry a person. Old fields stay (`name file bytes height tris`). New, all optional (absent = an old file):

| field | meaning |
|---|---|
| `v` | 2 |
| `sex` `age` `build` | `m`/`f`; `child` `young` `adult` `elder`; `slim` `average` `athletic` `stocky` `heavy` |
| `tags` | what they wear and do: casual office suit worker builder medic cook sport party smart modest hood hoodie cap beanie hardhat hijab kufi afro locs beard bald ... |
| `tone` | the skin as photographed: `deep` `brown` `tan` `light` |
| `mask` | file name of the garment mask |
| `skin` | mean skin colour, LINEAR r g b 0..1: the reference the skin tone curve divides by |
| `mean` | `{region: [r,g,b]}` mean LINEAR colour of each region present: divide by it to recolour |

`public/rocket/low/`: the same file names and the same index, pictures at half size and a lighter close level, for low and phone.

The glb:
- Nodes, bones, bind pose and level names (`close`, `mid`, `far`) exactly as in `ROCKET.md`.
- ONE mesh, ONE material (`person`), one draw a level. ONE picture, 1024 x 1792 WebP (low 512 x 896): body in the square x 0..1024 y 0..1024,
  head x 0..768 y 1024..1792, opacity (lashes, loose hair) x 768..1024 y 1024..1792. The material is `alphaMode: MASK`, cutoff 0.4; alpha is 255 outside opacity.
  Loose hair cards are real two-sided triangles with outward normals, so the material stays single sided. Mid drops lashes and the inside of the mouth.
- Meshopt compressed (`EXT_meshopt_compression`): the loader needs ONE line, `loader.setMeshoptDecoder(MeshoptDecoder)` from
  `three/addons/libs/meshopt_decoder.module.js`. Decoded: position and normal Float32; uv Uint16 normalized; joints Uint8; weights Uint8 normalized.
- Hands: the skeleton keeps its 14 bones. The resting hand is now gently curled. Closed hands are vertex sets, as in our own `pedHands.ts`:
  `mesh('close').extras.hands = { ids, n, fist: [pos, nor], grip: [...], gun: [...] }`, numbers are glTF accessor indices. `ids` = vertex numbers of the close
  level (left hand first, `n` of them), `pos`/`nor` = absolute positions and normals for those vertices. `readHands(gltf)` and `posedGeometry(geometry, hands, 'fist', side)`
  in `src/entities/models/rocketFormat.ts` do the reading; a file without them returns null.

The mask: `<name>.mask.png`, 8-bit grey, same layout as the picture at half its size (512 x 896), one region a pixel, value = region x 36.
Read it with NEAREST filtering, no colour space, no mipmaps (or read the pixels once on a canvas).

| 0 keep | 1 skin | 2 hair | 3 top | 4 layer | 5 bottom | 6 shoes | 7 hat |
|---|---|---|---|---|---|---|---|
| eyes, mouth, belts, tools, straps: never tint | face, neck, hands, bare arms and legs, lips | hair, beard, brows, loose hair | shirt, dress, tunic | jacket, vest, coat over a top | trousers, skirt | shoes, boots | cap, helmet, scarf, hood worn up |

Skin tone at run time (texel `c`, `m` = `skin` from the index, all linear): `r = c / m; l = luma(r); out = target * l^0.85 * (r / l)^0.6`. Judged below.

Targets for it are `SKIN_TONES` in `rocketFormat.ts`; `SKIN_GLSL` is the same curve for a shader. (RP-LOOKS has its own curve in `rocketLooks.ts` and reads
our masks through its `REGIONS`; one of the two should go once both are in.)

## The cast (darker skin first; kB = the glb; the masks add 4 to 7 kB each)

| name | skin | who | build | m | wears | full kB | low kB |
|---|---|---|---|---|---|---|---|
| Male_Adult_04 | brown | m young | average | 1.79 | casual jacket afro beard | 301 | 128 |
| Male_Adult_12 | deep | m young | slim | 1.80 | casual denim jacket | 293 | 124 |
| Male_Adult_18 | deep | m young | average | 1.78 | casual hood | 205 | 112 |
| Male_Adult_17 | tan | m young | average | 1.75 | casual cap jacket beard | 249 | 117 |
| Male_Adult_15 | tan | m adult | average | 1.74 | modest kufi beard | 233 | 118 |
| Male_Adult_10 | light | m young | slim | 1.72 | sport casual | 241 | 120 |
| Male_Adult_03 | light | m elder | average | 1.76 | smart blazer | 403 | 147 |
| Male_Adult_05 | light | m elder | stocky | 1.72 | casual vest beard | 303 | 132 |
| Male_Adult_08 | light | m adult | average | 1.80 | casual smart | 263 | 123 |
| Male_Adult_14 | light | m elder | stocky | 1.70 | casual bald | 227 | 113 |
| Male_Adult_20 | light | m adult | average | 1.77 | casual hoodie | 216 | 107 |
| Business_Male_05 | brown | m adult | average | 1.81 | office suit | 217 | 113 |
| Business_Male_07 | light | m elder | heavy | 1.75 | office tie bald | 242 | 116 |
| Construction_Male_03 | deep | m adult | average | 1.79 | worker builder hardhat toolbelt | 250 | 125 |
| Construction_Male_08 | brown | m adult | average | 1.77 | worker builder hardhat vest | 265 | 125 |
| Wood_Male_01 | brown | m adult | average | 1.76 | worker casual cap beard | 269 | 119 |
| Sports_Male_03 | brown | m young | athletic | 1.80 | sport locs | 270 | 124 |
| Delivery_Male_01 | light | m adult | heavy | 1.83 | worker casual beanie beard | 328 | 134 |
| Business_Female_01 | brown | f adult | average | 1.68 | office suit | 262 | 127 |
| Female_Party_02 | brown | f young | slim | 1.66 | party afro skirt | 391 | 157 |
| Female_Adult_11 | tan | f young | slim | 1.67 | smart dress boots | 301 | 132 |
| Medical_Female_01 | tan | f adult | average | 1.65 | worker medic | 260 | 123 |
| Female_Adult_06 | tan | f adult | average | 1.64 | modest hijab | 253 | 130 |
| Chef_Female_01 | light | f adult | average | 1.62 | worker cook | 214 | 117 |
| Female_Adult_01 | light | f young | slim | 1.64 | casual | 329 | 139 |
| Female_Adult_03 | light | f young | slim | 1.61 | casual | 291 | 132 |
| Female_Adult_05 | light | f adult | average | 1.66 | smart blazer | 366 | 133 |
| Female_Adult_09 | light | f elder | average | 1.65 | casual cardigan | 322 | 130 |
| Business_Female_02 | light | f elder | stocky | 1.63 | office blazer glasses | 381 | 145 |
| Sports_Female_02 | light | f young | athletic | 1.66 | sport casual | 245 | 119 |
| Male_Child_02 | deep | m child | slim | 1.36 | casual | 204 | 108 |
| Male_Child_01 | light | m child | average | 1.42 | casual | 215 | 112 |
| Female_Child_01 | light | f child | slim | 1.38 | casual | 218 | 114 |
| Female_Child_02 | tan | f child | average | 1.36 | modest hijab | 201 | 113 |

Totals: full 34 glb 9,227,064 bytes and masks 141,928; low 4,229,020 and 61,577. Median 262 kB. Over the 350 kB aim: Male_Adult_03 (403), Female_Party_02 (391), Business_Female_02 (381), Female_Adult_05 (366): fine cloth patterns, kept rather than blurred. The body picture is 1024, not the 512 of the
brief: at 1024 the body already has only about 5 texels a cm; 512 is what the low set carries.
Shared heads: Female_Adult_11 and Medical_Female_01; Female_Adult_03 and Chef_Female_01. Do not stand them side by side untinted.

Painted out: tee print (Male_Adult_04), chest logo (Male_Adult_17), three sleeve stripes (Male_Adult_10), the whole football kit with sponsor, name and number
(Sports_Male_03, now a plain red shirt and dark shorts), the "38" (Male_Child_02), the printed creature (Male_Child_01), a hem print (Female_Child_01).
Uniforms kept (cook, nurse whites, builders) copy no real service.

## Everyone looked at (115 avatars) and left out

- Darker skin, left out: Male_Adult_19, 21 (Gulf dress); Male_Child: none; Construction and trades all used; Fire_Male_06, 02, 03; Military_Male_01, 04, 06; Police_Male_01;
  Pilot_Female_02; Military_Female_02 (uniforms with badges and lettering); Medical_Male_01 (usable, tan, next to add); Female_Adult_10 (black cloak: tears between two leg bones).
- Police, military, fire, pilots, security: badges and lettering of a service. Sports_Female_01, Sports_Male_01: swimwear. Female_Adult_16: long cloak, same tear.
  Male_Adult_09, 16, Female_Adult_08, 12: prints that cannot be painted out cleanly.
- Thin in this library: older Black men and women, and heavy women. No avatar covers them. The tone curve on Male_Adult_03, 14 and Business_Female_02 plus RP-LOOKS' body shapes is the way.

## Rebuilding

`node scripts/rocketbox-bake.mjs <dir with a folder per avatar: Export/, Textures/> public/rocket [Name ...]`. `PREVIEW=<dir>` writes a software picture of colour and
mask, front and back, for each person: no browser needed. Per-person settings: `scripts/rocketbox-cast.json`. Sheet: `SHEET=rp-cast-sheet SWARM_SMALL=1
scripts/swarm-render.sh node scripts/dev/grip-sheet.mjs <out> --views "all,backs,hands,skin"`.

## Pictures, seen (`docs/swarm/teams/sheets/`)

- `rp-cast-1.jpg` (front), `rp-cast-2.jpg` (back): all 34, our light, our rig and standing clip, close level. Whole bodies, no tears, clothes and hair cards read right.
- `rp-cast-skin.jpg`: first column as photographed, then four tones. Tan and brown are convincing on all three. The dark face made lighter (row 3) holds: pores, lips and shade
  stay. A light face made very dark (row 1, last two) does NOT: short-cropped sides stay pale beside the skin, lips go flat, pale blue eyes stay. The woman (row 2) holds to `umber`; at
  `deep` her lips and eyes give her away. So: light faces no darker than `brown` (men with cropped hair) or `umber`; for deeper skin use the deep and brown avatars. Real features do not come from a tone.
- `rp-cast-hands.jpg`: open, fist, grip, gun on a man, a woman, a child. Fist and gun read. In the grip the first finger stands a little off the others; the fist's first finger leaves a small gap.
- `rp-cast-far.jpg`: the far level (600 triangles, from 40 m) close up: rough hands and faces, small dark patches on a few coats, bodies whole. The middle level and the low set's close level were
  looked at for twelve people: right. The low set's far level is only tested.

## Lesson

`MeshoptEncoder.reorderMesh` rewrites the index array IN PLACE as well as returning the map. The first bake (589364ac) applied it twice: indices past the last vertex, shredded bodies, and
every test green. The tests now check each index against the vertex count on every level and the total surface of the close level (broken files fail both).

## Open

- Not seen in the running game. Medium budget in a crowd not measured.
- Traces: a faint ghost of the number on Sports_Male_03's back and of the print on Male_Child_01's chest; thin white stripes remain on Male_Adult_10's shoulder and trouser seam (shoes too).
- `rocketLooks.ts` (RP-LOOKS) still keys Male_Adult_01, which is not in the cast.
