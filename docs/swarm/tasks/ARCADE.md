# ARCADE (the lead), 27 Dec 2026: Pedro in a dirty arcade, two of the owner's games on the machines

A page of its own, not the game: `node arcade/build.mjs <out>` writes one `index.html` (about 2 MB). Check: `SWARM_SMALL=1 scripts/swarm-render.sh node arcade/check.mjs <out> <pictures> [phone]`.
- `src/cabinet.ts` builds an upright from a width and four pictures; `live` puts a running canvas on the tube. A new game needs its pictures in `art.ts`, one `place(...)` in `main.ts` and a way to start and stop.
- PHONYIX (his engine, unchanged) runs at a fixed 60 steps a second: on its own site it runs as fast as the screen, so twice as fast at 120 Hz. A small bot plays it while nobody does.
- aasssMASTER (his five scripts, unchanged) shares the page: the gate in `index.html` hands it keys only while it is played.
- Good next: Tadpole Dash, phoPhoenix, Notmspacman (leans on a famous character). A table machine: The Admiral's Archive. Not arcade games: lama-lunar-blast, glide-path-wizard. NEVER: outrun holds Sega ROM files (rule 1).
- Not checked: a real phone, a real graphics card, anything heard.
- STAB by Berk Doan is a cabinet with a link (`src/stab.ts`): his 3D game stays on his site. Credits page: "Los Fiesta", "(Carlos Franzetti)" small beneath, "Original ideas, mashed-up concepts"; Berk Doan with his link (owner, 27 Dec).
- Owner, 27 Dec: "For the game credits it's just Berk not me": STAB names Berk Doan alone; Los Fiesta stands under "The arcade".
- Paying: `src/quarter.ts` (crouch, reach, pinch hand, coin); film it with `check.mjs <dir> <out> desktop coin <0|1|2>`, a clean still with `desktop still`.
