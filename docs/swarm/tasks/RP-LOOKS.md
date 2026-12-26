# RP-LOOKS (seat: Dana Whitlock): many looks, builds and pieces on the realistic bodies

STATUS 26 Dec 2026, started 00:26 UTC. Files: `src/entities/models/rocketLooks.ts` (colour, spec to look, picker), `rocketBuild.ts` (builds, pieces),
`scripts/rocket-masks.py` (stand-in masks for the first seven), `public/rocketlooks/` (their output). Lines for `rocketPeople.ts` at the end.

## Mask format this seat reads (RP-CAST may ship the same)
One RGB PNG a texture (512), same UV as the colour picture, LINEAR (no colour space), a class at each corner of the colour cube so neighbours blend cleanly:
000 keep (eyes, mouth, belts, background) / 100 skin / 110 hair / 101 top / 111 layer / 001 bottom / 011 shoes / 010 second accent.
With it, per person: the mean LINEAR colour of each class in the picture (`ref`), so folds and wear are "picture divided by mean".
