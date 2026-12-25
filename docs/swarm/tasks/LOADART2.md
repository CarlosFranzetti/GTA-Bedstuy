# LOADART2 (Ines Calloway, 25 Dec): four directions for the loading art

Status: DONE, waiting for the owner's choice. NOT wired into the game. Pictures: `docs/swarm/teams/sheets/loadart2-a.jpg` to `-d.jpg` (1920 x 1080, 349 to 482 kB) and
the contact sheet `loadart2.jpg`. No image generator, no outside picture, no filter: every shape is placed by hand in code over an underdrawing of our own models.

| | Direction | Shown | The seat's own view at full size |
|---|---|---|---|
| A | Portrait close-up, hard two-tone shadow, ink contour | Pedro, cap, sunset roofs | Strong. The ear and the plain left background are its weak parts |
| B | Street at dusk, car, wet road | Akira and a red coupe | Good place and car; the man stands stiffly and his hands are simple. Weakest of the four |
| C | Night, neon, club, two lamps | Adele with headphones | Strongest finish. The crowd is simple |
| D | Screen print: three inks on paper, off register, halftone | Pedro, a crate of records, the el, big lettering | Strong, very different. The name is part of the picture (Anton, OFL), so the title overlay needs moving |

## How it is made
1. Underdrawing: `scripts/dev/loadart2/figures.json` (cast member, pose, camera, light, props, car) rendered by
   `SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/loadart2/figures.mjs <outDir> --list scripts/dev/loadart2/figures.json --only a1 --scale 0.5`.
   At scale 0.5 one pixel is one unit of the picture. `<name>.beauty.png` is the lit render, `.lit.png` red channel the bare key light.
2. Put a 50 px grid over it, then write the shapes in a Python file (`a.py` to `d.py`) with `draw.py`: `shape` (curve through points, `!` = corner), `ink` (brush line, thin at
   the ends), `poly`, `disc`, `glow`, `tower` (water tower), `house` (row house). Order: ground colours, base shape of the head, middle tone, dark tone, highlights, features, contour.
3. `scripts/dev/loadart2/make.sh` redraws all four and the sheet in under 20 s. Needs numpy, Pillow, opencv-python-headless (pip).

## What made it work
- The three tone shapes of a face carry it. Join eye socket, brow and shadow into one shape: separate sockets look like make-up.
- Draw over the low-polygon outline with smooth curves; never trace its corners. Leave out small features (nostril, lid) unless they are ink.
- Four or five colours a picture; one hot light, one cool dark. Knock a cream or dark edge round a figure that shares colours with what is behind it (D's hand and crate).
- Glasses, caps and headphones hide what our models do worst.

## To make more in the chosen direction
Add an underdrawing, copy that direction's file, keep its palette and light, replace the figure and the place. A set of eight can follow the eight story posters in
`public/art/posters/`. For phones (portrait) keep the figure and the background as two drawings, as `posters.json` does now; these four are single flat pictures. For the game,
export WebP and load from `public/` on hosted and native builds only (the single file has its size budget).

## Not done
Not seen inside the loading screen, not cropped for phones, no text overlay tried.
