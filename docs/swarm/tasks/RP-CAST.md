# RP-CAST (seat: Marisol Quint): the cast of real people, version 2 of the file format

26 Dec 2026. Own worktree. Charter `docs/swarm/teams/REALPEOPLE.md`. Status: format fixed below; baking under way (see the last section).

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
