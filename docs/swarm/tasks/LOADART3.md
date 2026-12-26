# LOADART3 (seat: Mateo): realistic loading pictures, 3D renders painted over

26 Dec 2026, from 00:21 UTC. Own worktree. Not wired into the game. Owner's note answered: "Loading screens more like gta4, less
illustrator, more realism" (style only; no game picture was opened, downloaded or traced).

## Method
- `bpy` 5.3.1 (Blender as a Python wheel, Python 3.13, `uv pip install bpy`), Cycles on 4 cores, denoiser on.
- `scripts/dev/loadart3/`: `fetch-people.sh` (Rocketbox files), `patch_tex.py` (takes printed marks off clothes), `lib.py` (people:
  posing in world space, IK, fingers, the makers' own face shapes, skin with subsurface; cars; lights), `street.py` (an invented
  brownstone block), `a_portrait.py`, `b_night.py`, `c_decks.py` (one scene each; `s=` samples `pct=` size `mask=1`), `paint.py` (paint pass).
- Working folder outside the repository: `/tmp/claude-0/s/790617274491/scratchpad/loadart3` (set `LOADART3=` to move it). Lost with the container.
- `render()` refuses to run while the release check's lock file exists (`NOLOCK=1` overrides).
