# VIEWER (Ines Cabral): 3D viewer in the review deck

Status 24 Dec: (1) vehicles and (2) people work and are checked (below). (3) and (4) not started. Not published (the lead publishes).

Plan: the game's own builders bundled by `scripts/dev/review/viewer/build.mjs` into `viewer.js` (loaded on first "Turn it around"),
people shapes packed into `viewer-people.bin`. UI in `viewer/viewer.ts`; card button and styles in `index.html`; `build.py` adds
`model` to cards. Voices: street people use the deck's own street voice clips picked by the game's `assignVoice` (sex and age);
story cast have no recorded voice (StoryVoices.ts maps them to null): "No voice yet".

To continue: (3) buildings (LandmarkLayer, one row per card, also on Locations cards), (4) props as "Objects" cards.

## Done (24 Dec): (1) vehicles and (2) people

- 45 vehicle cards, 10 story cast cards, the "Sixty people" card (8 passers-by x 4 looks). Picture: `docs/swarm/teams/sheets/viewer-1.jpg`.
- Build and check: `plan.mjs`, then `build.py` (also builds the viewer), then
  `SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/review/check.mjs <deck dir> [viewer|cards]`.
- Measured: deck 41.6 MB, 18 files (viewer.js 5.35 MB, viewer-people.bin 2.41 MB). Check run: no page errors at 1280 and 390 wide.
- Needs WebAssembly on the published page (the people shapes are meshopt-packed). The check serves `wasm-unsafe-eval`; without it
  people fail to load (cars work). NOT verified on the published artifact: the lead should open one person after publishing.
- Not verified: a real phone or graphics card; touch pinch and one-finger turn (only mouse, wheel, keys and buttons were driven);
  anything heard.

## Next: (3) buildings, (4) props
- (3): a `place` kind in `models.ts` using `new LandmarkLayer({ materials, tier: 'high', rows: [row], ranges: { near: 1e5, far: 1e5 } }).settle()`;
  load the Anton and Barlow Condensed fonts first (signs); `build.py` sets `model` on `loc:<id>` and `place:`/`venue:` cards; add school-side
  cards from `sheets/kosc-south-1.jpg` (3 across, 4 down, 640x400). Wall picker: the facade sheet layer attribute.
- (4): "Objects" cards (new kind in `order`): trees (TREES3 builders), hydrant and street furniture (`src/world/props`).
