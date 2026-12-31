# CLUB3 (seat Robin Castellano): darker club, crowded walls, sofas, tall tables, speakers that knock you out (31 Dec)

Status: IN PROGRESS. Baseline: the committed room (CLUB2: medium 57-62 draws, 94-121k triangles; low 49-54, 62-77k).

## Plan
- `world/interiors/speakerDaze.ts` (new): distance to the cones, clear/dizzy/wobbly/down, wake on a sofa, synth thump and ring.
- `core/playerDaze.ts` (new): neutral hook read by Player.ts (speed, weave, fall), Camera.ts (room sway), vitals.ts (health).
- clubDress.ts: less light, grime, one atlas for wall things (cut-outs by alphaTest), sofas, four tall tables, big stacks at x +-5.6 on the floor.
