# CLOTHESOPT: more clothes for the realistic bodies, options with pictures (seat Noor, 26 Dec)

Status: prototypes written; renders waiting for the release check to finish. Nothing shipped changes.

Code (study only, not in `src/`): `scripts/dev/clothesopt/mix.ts` (A `headOn`, B `split`, C `garment`, D `fitted`), `sheet.html`,
`necks.mjs` (measures the neck join of the 39 baked people: about 22 points, at 0.81 to 0.86 of height, 12 to 16 cm wide).
Render: `SHEET=clothesopt/sheet SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/grip-sheet.mjs <out> --views "A;Aw;B;Bw;C;Cw;D;builds"`.
D needs the two CC0 garments (MakeHuman `shirts01` pack, scratch only) copied into `scripts/dev/clothesopt/tmp/`.
