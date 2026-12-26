# LOADART3: realistic painted loading pictures (Mateo, 26 Dec 2026)

Owner, 26 Dec: "Loading screens more like gta4 less illustrator more realism". Style only: nothing copied or traced, no game's art opened.

## Results (1920x1080, in `docs/swarm/teams/sheets/`)

- `loadart3-a.jpg`: close portrait at late sun, brownstone street out of focus. Paint strength 0.7.
- `loadart3-b.jpg`: a man leaning on a parked red sedan at night, wet road, oncoming lamps. Strength 0.6.
- `loadart3-c.jpg`: a DJ at two turntables in a warm record room. Strength 0.6.
- `loadart3-strength.jpg`: picture (a) three ways: the untouched render, light paint (0.35), strong paint (1.0).
- Nothing is wired into the game.

## Method

1. Real 3D scene in Blender's Python wheel (`bpy` 5.3.1, Cycles on the CPU, 48 samples plus its denoiser).
2. People: Microsoft Rocketbox, posed by our own code (`lib.Person`: reach, stance, hands, face shapes). Short beard hairs, curls: grown by us.
3. A small hand retouch where the model fails (`retouch_a.py`: the cap's jagged edge, lamp discs; `retouch_b.py`: the hairline; `retouch_c.py`: a stray bulb, hair specks).
4. The paint pass (`paint.py`): bristle strokes large to small along the forms, darks grouped, edges kept on the face, then a grade.

## Run it (`scripts/dev/loadart3/`)

- Python 3.13 venv with `bpy numpy pillow opencv-python-headless`; people through `fetch-people.sh`, then `patch_tex.py` (removes a printed chest mark).
- The folders of people, surfaces, skies and cars were in this session's scratch folder: gone with the container. Paths are at the top of `lib.py`.
- `python preview.py scene.py out.png`: a point preview in seconds for poses and framing, no renderer.
- `python a_portrait.py out=Fa.png s=48 pct=100 mask=1` (also `b_night.py`, `c_decks.py`), then the retouch, then
  `python paint.py in.png out.jpg <0..1> sun|night|warm <mask prefix>`; `strength.py` makes the comparison sheet.
- `render()` refuses to start while the lead's release lock exists.
- Time on the loaded box: 5 to 18 minutes a final picture.

## Sources

People: Microsoft Rocketbox, MIT, "Copyright (c) 2020 Microsoft" (Male_Adult_17, Male_Adult_12, Female_Party_02). Cars: five by DanielZhabotinsky, CC BY 4.0,
badges and plates removed. Surfaces and one sky: Poly Haven and ambientCG, CC0. Rows with links: `docs/CREDITS.md`.

## Known weak spots

- Clothes and hands are game-model grade up close: keep hands small, in pockets, or low in the frame.
- The painted skin is grainy at 100 percent; at screen size it reads as paint.
- Phone crop: each subject stands so that an upright crop can hold the face, but the crop must follow the subject (a: x about 960, b: about 1240, c: about 840).
- Not checked: how they look on a phone or behind loading text; whether the owner likes them.
