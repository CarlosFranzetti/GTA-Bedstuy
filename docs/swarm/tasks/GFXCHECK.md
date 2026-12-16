# GFXCHECK: screen artifacts, light and shadow faults (15 Dec 2026)

Status line: sweep done for real map low and phone (frames in scratchpad gfx/out); medium, high and grid running. See findings below once written.

Owner (27 Nov): "there are screen artifacts in some graphics modes and lighting and shadow issues." On 15 Dec, which setting?
"Not sure, check them all."

Plan: hosted build, per (map, tier) one boot; inside it 6 fixed viewpoints at late afternoon / dusk / night, rain on and off,
SMAA on and off; contact sheet per tier `docs/swarm/teams/sheets/gfx-<tier>.jpg`; flicker diff between two frames a step apart.
Rendered in software (swiftshader): looks only, never fps. Findings and fixes below.
