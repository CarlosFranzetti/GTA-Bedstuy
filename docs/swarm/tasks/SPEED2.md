# SPEED2 (seat Sol), 24 Dec 2026: the stops (work that landed in one frame)

Status, 15:50 UTC: code written, tsc clean, 3 small tests green; NOT yet seen in the running game (release check on the box).

## Built
- `src/render/GpuWarm.ts` (new): textures uploaded (1.2 Mpx a frame) and shader variants built ahead, one job per frame, stepped by
  `Pipeline.render`. Streamed building chunks, landmark sites and merged landmark cells stay on their far form until ready. `?warm=0` turns it off.
- The Kosciuszko and DeKalb atlases are painted on the loading screen (layer constructor), not at first build.
- Storefront sheets: a streamed block marks them and each goes up once when the block is finished (was: per lot, whole sheet).
- Fault found in code: with no `?map=real` in the URL (the default), the low and phone tiers emptied the storefront canvases after the first upload,
  so signs painted while streaming would be blank. The streamer now asks to keep them.
- Probe: `scripts/dev/speed-walk.mjs` (`--off` = old behaviour).
