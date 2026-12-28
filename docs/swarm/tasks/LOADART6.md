# LOADART6 (Ines): old loading art out, three new painted pictures (27 Dec 2026)

Owner, 27 Dec: "make sure the load screens are the new [ones], delete the old ones and generate 3 more".

## Status
- Part 1 done: flat story posters and the five in-engine shots removed (files, `posters.ts/.css`, `posterList.ts`, `backdrops.ts`, their tests). Loading,
  title and credits use `src/ui/painted.ts` (`PAINTED_ON`); links page and `share.jpg` use painted pictures. The single file keeps its drawn graffiti panels
  and dark backdrop. UI and render tests with all seven pictures: 906 passed; tsc clean.
- Part 2 done: `los`, `berserker`, `mcbibbims` in three crops, seen in the real loading screen and title screen (desktop, upright phone, wide phone,
  software rendering): `sheets/loadart6-three.jpg`, `-shapes.jpg`, `-loading.jpg`, `-title.jpg`. Single file 10,927,891 bytes (budget 12,000,000).
- Weak: the title lockup covers the records and the flyer; McBibbims's coat sleeves bulge stiffly and the far building behind him is a plain dark block;
  Berserker's trainers are out of frame and his screens are soft; Los's face is rather still (mouth a little open). Not seen on a real phone or
  screen. The owner has not seen them; the friend has not given his own yes (LOSFIESTA.md).

## How the three are made
    DUMP=<W>/dump node scripts/rocketbox-bake.mjs <W>/src <W>/thrown LosFiesta_Male Berserker_Male McBibbims_Male
    python p3_los.py | p4_berserker.py | p5_mcbibbims.py out=x.png [port=1] s=28 pct=100 mask=1 ; paint.py ; export.py
W is `scratchpad/loadart6` (`src/` links the avatar folders). `cameo.py` puts the bake's painted pictures and change of shape on the maker's facial FBX
(finger bones, eyelids), at source size; the McBibbims coat and hat are the bake's own pieces, posed. Nothing under `cameo/` was rebaked.
Strengths: los .45 night, berserker and mcbibbims .42 sun. The berserker screens show a crop of an earlier render of the same scene (`out/screen_shot.png`).

## Left over, for the lead
`scripts/dev/posters/` (made the deleted posters; `screen.html` and `ingame.mjs` no longer run), `scripts/title-art-shots.mjs`, `title-art-grade.py`,
`shots-plan.mjs` (made the deleted shots). Not deleted: the brief allowed the listed files only.

Lead, 28 Dec 00:20 UTC: McBibbims rendered again (coat and hat yellow, low far roofs). The three cameo pictures moved to `cameo/<folder>/painted/` with `src/ui/paintedCameos.ts`, so `VITE_FRIENDS=0` and `VITE_MCBIBBIMS=0` leave neither picture nor name; cameo-check clean on four builds.
