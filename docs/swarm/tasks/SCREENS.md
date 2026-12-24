# SCREENS: story posters, loading screen, title screen (24 Dec 2026, seat: Tobias Lind)

## Where it is
- `src/ui/posterList.ts`: the eight posters as data (id, story line, where the figure stands). `src/ui/posters.ts` + `posters.css`: `PosterStage`.
- Loading screen (`src/render/Loading.ts`, `loading.css`): framed picture on black, figure over the frame, drift, cross-fade, thin bar.
  Under each picture a small lead and a large line; in order the eight tell the opening of the story (ARC section 1). No tips while pictures are up.
- Title screen (`src/ui/Hud.ts`): the same posters, filling the screen (`bleed`). Pictures are built when the title opens and dropped when it closes.
- First picture at once: `vite.config.ts` (`bootPosterTags`) writes poster 1 into the hosted page with preloads; the loading screen takes it over.
- Colours for every screen: `src/ui/tokens.css` (lane MENUS: restyle from here).
- Hosted and native only (`POSTERS_ON`). The single-file build keeps the graffiti panels and asks for no poster file.
- No line in `src/main.ts` is needed.

## How a poster is made (`scripts/dev/posters/`)
1. `figures.mjs` renders a posed cast member as passes (`figures.json`); `ink.py` inks it.
2. `places.sh` photographs our real map as frame, face normal and depth (`places.json`), one browser per picture (the page dies for memory
   otherwise); `figures.mjs --list sets.json` renders the three built sets; `place.py` paints either (`posters.json` holds the palettes).
3. `export.py <figures dir> <places dir> <id>` writes the three webp files. `screens.mjs` photographs the loading or title screen alone.
Four backgrounds (el, crate, corner, church) are painted from the game's own title pictures (`photo` in `posters.json`: `public/art/shot-*.webp`)
because the street job waited too long in the queue; `places.json` still holds the wanted camera spots for a later pass.
`ingame.mjs` photographs the built game: the page before the script runs, loading, title.
Python needs numpy and opencv (install to a scratch folder, set PYTHONPATH).

## Picture service: closed
The connector answers "invoke operation is disabled because gradio=none is set". Not worked around, nothing generated. To open it the owner
removes `gradio=none` from that connector's settings or names one space there.

## Scenes against docs/story/POSTERS.md
horn = scene 1; crate = scene 2 (outdoors, not in the shop); corner = scene 3 (standing with his bass, not seated); church = scene 4;
pipe = scene 5's line (outside the pipe shop, not in the gym). laundromat, el and booth are not in the ten: their lines come from ARC (A2-8),
ACT1-03 and ACT1-08. Scenes 6, 8, 9 and 10 are not made. Nothing shown gives away a later act.

## Checked in the running build (24 Dec, 12:30)
`docs/swarm/teams/sheets/posters-ingame.jpg`: page before the script, loading, title, desktop and phone size; no page errors, no missing pictures.
Sheet of all eight: `posters-1.jpg`; one desktop picture each: `posters/<id>.jpg`. Open: on the desktop title the small "Controls" label crosses Pedro's hair.
