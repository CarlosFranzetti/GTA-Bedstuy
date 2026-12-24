# VIEWER (Ines Cabral): 3D viewer in the review deck

Status 24 Dec: (1) vehicles and (2) people being built. Not published (the lead publishes).

Plan: the game's own builders bundled by `scripts/dev/review/viewer/build.mjs` into `viewer.js` (loaded on first "Turn it around"),
people shapes packed into `viewer-people.bin`. UI in `viewer/viewer.ts`; card button and styles in `index.html`; `build.py` adds
`model` to cards. Voices: street people use the deck's own street voice clips picked by the game's `assignVoice` (sex and age);
story cast have no recorded voice (StoryVoices.ts maps them to null): "No voice yet".

To continue: (3) buildings (LandmarkLayer, one row per card, also on Locations cards), (4) props as "Objects" cards.
