# NAPE (24 Dec): torn collar at the back of the player's neck. Seat: Ines. Status: started, reading code.
## Cause (proven, 24 Dec)
- Two things hid it on the standing sheets: they renamed the player's spec (`-bs0`), and the build (`bodyBuildOf`) is seeded by the id, so the sheet showed another body; and they showed the bind pose.
- `pedCuts.addCollarStrip` gave each collar column the bone weights of ONE nearby body vertex, the same for all rows: some columns followed the head and their neighbours the chest. In the game's idle (head -0.35 rad, torso -0.15) the ring tore and sank into the neck.
- FIX: every collar vertex now takes the interpolated weights of the exact point of skin under it (`CollarPoint.on/share`, from the ray `collarRows` already casts). Same triangles.
- Harness: `scripts/dev/nape-sheet.html/.mjs` (own build kept, game controller; `pose=bind,idle,walk,run,left,right,aim`, `hs=1` for the player).
## Also fixed (seen on the harness)
- Skin slivers beside the collar: (a) the ring is smoothed and cuts the corner 4 to 6 cm out at the back: `clothPad` runs the cloth paint further there; (b) on strong builds the shoulder by the neck stands above the chin and was painted as FACE skin (`pedPaintShade.ts`, first test of `shade`).
- `chain`: ran round the back and came through the shoulders as gold dashes; now only over the chest, collar to collar (`pedGear.ts`).
- Track jacket: white stripe on the INSIDE of the sleeve and down the body removed (`pedPaintCloth.ts`, `tracksuit`): the pale flecks of PICFIX 1b. The track jacket is look 3; look wh-2 is the dark bomber.
## To do / open
- all 40 looks and 12+ pedestrians in every pose; tests; in-game pictures; sheet nape-1.jpg.
- ba-3: the sleeve stripe swirls on the forearm (as before; shape ba_m's forearm map).
