# cameo/: the cameo's baked body, kept outside public/ so it ships only in a build that has him

He is in hosted and native builds (`VITE_HOSTED=1`); `VITE_MCBIBBIMS=0` leaves him out, and the single-file build never has him
(`src/entities/models/cameoOn.ts`). `vite.config.ts` (`cameoPeople`) copies these files into `<outDir>/rocket/` and adds the rows to
`index.json` there; the dev server serves the same. Bake: `node scripts/rocketbox-bake.mjs <avatar folders> cameo/rocket McBibbims_Male`
(Microsoft Rocketbox, MIT: see public/rocket/LICENSE.txt and docs/CREDITS.md). Check: `node scripts/dev/cameo-check.mjs`.
